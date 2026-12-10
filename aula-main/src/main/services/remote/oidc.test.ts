// Protocol tests use real signed ID tokens, the production client, HTTP requests and the same handler as the TLS listener.
import { createHash, generateKeyPairSync, sign } from 'node:crypto'
import { createServer, request, type IncomingMessage, type ServerResponse } from 'node:http'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { OidcBrowser, readBrowserConfig } from './oidc'

const dir = mkdtempSync(join(tmpdir(), 'aula-oidc-'))
const realm = 'https://login.example'
const pair = generateKeyPairSync('rsa', { modulusLength: 2048 })
const jwk = { ...pair.publicKey.export({ format: 'jwk' }), kid: 'test-key', use: 'sig', alg: 'RS256' }
type TokenOptions = { ttl?: number; invalid?: boolean; issuer?: string; audience?: string; wrongNonce?: boolean }
const callbacks = new Map<string, { nonce: string; subject: string; challenge: string } & TokenOptions>()
const origin = 'https://ana.example'
const configPath = join(dir, 'test.json')
const config = { origin, issuer: realm, port: 8443, subject: 'alice-id', clientId: 'test-client', clientSecret: 'test-secret',
  certFile: join(dir, 'tls-test'), keyFile: join(dir, 'tls-test') }
writeFileSync(config.certFile, 'Transport fixture; TLS is covered by the deployment smoke.')
writeFileSync(configPath, JSON.stringify(config))
const configDir = join(dir, 'Remote')
const realConfig = readBrowserConfig(configPath, configDir)
const served: string[] = []
const browser = new OidcBrowser(realConfig, async (req: IncomingMessage, res: ServerResponse) => {
  served.push(req.url!)
  if (req.url === '/events') { res.writeHead(200); res.write('event\n'); return }
  res.writeHead(200).end('Alice library')
})
const app = createServer((req, res) => { void browser.handle(req, res).catch(() => res.writeHead(500).end()) })
let port: number

async function identityFetch(input: string | URL | Request, options?: RequestInit): Promise<Response> {
  const url = new URL(String(input))
  if (url.href === realm + '/.well-known/openid-configuration') return Response.json({
    issuer: realm, authorization_endpoint: realm + '/authorize', token_endpoint: realm + '/tokens', jwks_uri: realm + '/keys',
    response_types_supported: ['code'], subject_types_supported: ['public'], id_token_signing_alg_values_supported: ['RS256']
  })
  if (url.pathname === '/keys') return Response.json({ keys: [jwk] })
  if (url.pathname !== '/tokens') throw Error('Unexpected issuer request')
  const args = new URLSearchParams(String(options?.body))
  const code = args.get('code')!
  const flow = callbacks.get(code)
  callbacks.delete(code)
  if (!flow || createHash('sha256').update(args.get('code_verifier')!).digest('base64url') !== flow.challenge) return Response.json({ error: 'invalid_grant' }, { status: 400 })
  const now = Math.floor(Date.now() / 1000)
  const encode = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const payload = encode({ alg: 'RS256', kid: jwk.kid }) + '.' + encode({ iss: flow.issuer ?? realm, sub: flow.subject, aud: flow.audience ?? config.clientId, iat: now, exp: now + (flow.ttl ?? 45), nonce: flow.wrongNonce ? 'another-login' : flow.nonce })
  const signature = sign('RSA-SHA256', Buffer.from(payload), pair.privateKey).toString('base64url')
  return Response.json({ token_type: 'Bearer', access_token: 'server-only', id_token: payload + '.' + (flow.invalid ? 'bad' : signature) })
}

beforeAll(async () => {
  vi.stubGlobal('fetch', identityFetch)
  await new Promise<void>((resolve) => app.listen(0, '127.0.0.1', resolve))
  port = (app.address() as { port: number }).port
})
afterAll(async () => {
  vi.unstubAllGlobals()
  await browser.stop()
  await new Promise<void>((resolve) => app.close(() => resolve()))
  rmSync(dir, { recursive: true, force: true })
})

function get(path: string, headers: Record<string, string> = {}, method = 'GET', target = port): Promise<IncomingMessage> {
  return new Promise((resolve, reject) => {
    request({ hostname: '127.0.0.1', port: target, path, method, headers: { host: 'ana.example', ...headers } }, resolve).on('error', reject).end()
  })
}
async function textOf(res: IncomingMessage): Promise<string> {
  const chunks = []
  for await (const chunk of res) chunks.push(chunk as Buffer)
  return Buffer.concat(chunks).toString()
}
async function begin(subject: string, extras?: TokenOptions) {
  const start = await get('/auth/login')
  const url = new URL(start.headers.location!)
  await textOf(start)
  expect(url.origin).toBe(realm)
  expect(url.searchParams.get('redirect_uri')).toBe(origin + '/auth/callback')
  expect(url.searchParams.get('code_challenge_method')).toBe('S256')
  const state = url.searchParams.get('state')!
  callbacks.set(state, { ...extras, subject, nonce: url.searchParams.get('nonce')!, challenge: url.searchParams.get('code_challenge')! })
  return { path: '/auth/callback?code=' + state + '&state=' + state, flow: start.headers['set-cookie']![0].split(';')[0] }
}
async function login(subject: string, extras?: TokenOptions) {
  const { path, flow } = await begin(subject, extras)
  const cb = await get(path, { cookie: flow })
  const body = await textOf(cb)
  return { cb, body, session: cb.headers['set-cookie']?.find((s) => s.startsWith('__Host-aula_oidc_session='))?.split(';')[0] }
}

it('requires the configured origin, verified issuer subject and a browser-bound, single-use authorization flow', async () => {
  for (const path of ['/rpc', '/events', '/asset/pack/a/file', '/upload/a']) {
    expect((await get(path, { 'x-forwarded-user': 'alice-id', authorization: 'Bearer test' })).statusCode).toBe(401)
  }
  expect((await get('/auth/session', { host: 'sam.example' })).statusCode).toBe(421)
  expect((await login('bob-id')).cb.statusCode).toBe(403)
  for (const claims of [{ invalid: true }, { issuer: 'https://other-issuer.example' }, { audience: 'another-client' }, { wrongNonce: true }, { ttl: -300 }]) {
    expect((await login('alice-id', claims)).cb.statusCode).toBe(403)
  }
  const attempt = await begin('alice-id')
  expect((await get(attempt.path)).statusCode).toBe(403)
  expect((await get(attempt.path.replace(/state=[^&]+/, 'state=unrelated'), { cookie: attempt.flow })).statusCode).toBe(403)
  expect((await get(attempt.path, { cookie: attempt.flow })).statusCode).toBe(403)
  expect(served).toHaveLength(0)
})

it('admits only the configured account, blocks the console, and cancels live streams on logout', async () => {
  const { cb, body, session } = await login('alice-id')
  expect(cb.statusCode).toBe(303)
  expect(body).not.toContain('server-only')
  expect(cb.headers['set-cookie']?.at(-1)).toMatch(/Secure; HttpOnly; SameSite=Strict/)
  const headers = { cookie: session! }
  const account = await get('/auth/session', headers)
  expect(account.headers['referrer-policy']).toBe('same-origin')
  await textOf(account)
  expect(await textOf(await get('/', headers))).toBe('Alice library')
  expect((await get('/admin/status', headers)).statusCode).toBe(404)
  expect((await get('/rpc', { ...headers, origin: 'https://elsewhere.example' }, 'POST')).statusCode).toBe(403)
  const events = await get('/events', headers)
  const ended = new Promise<void>((resolve) => events.once('close', resolve))
  events.resume()
  expect((await get('/auth/logout', { ...headers, origin }, 'POST')).statusCode).toBe(303)
  await ended
  expect((await get('/rpc', headers)).statusCode).toBe(401)
})

it('rejects even a different textual issuer at discovery, before sending a client authorization request', async () => {
  const mismatch = new OidcBrowser({ ...realConfig, issuer: realm + '/' }, async () => { throw Error('unreachable') })
  const transport = createServer((req, res) => { void mismatch.handle(req, res).catch(() => res.writeHead(503).end()) })
  await new Promise<void>((resolve) => transport.listen(0, '127.0.0.1', resolve))
  try {
    const response = await get('/auth/login', {}, 'GET', (transport.address() as { port: number }).port)
    expect(response.statusCode).toBe(503)
    expect(response.headers.location).toBeUndefined()
    await textOf(response)
  } finally {
    await mismatch.stop()
    await new Promise<void>((resolve) => transport.close(() => resolve()))
  }
})

it('expires the browser session and the open event stream by the ID-token deadline', async () => {
  const { session } = await login('alice-id', { ttl: 2 })
  expect(session).toBeTruthy()
  const events = await get('/events', { cookie: session! })
  const ended = new Promise<void>((resolve) => events.once('close', resolve))
  events.resume()
  await ended
  expect((await get('/events', { cookie: session! })).statusCode).toBe(401)
})

it('retains the library identity on restart and refuses swapping its issuer or subject', () => {
  expect(readBrowserConfig(configPath, configDir).issuer).toBe(realm)
  const discoveryFile = join(dir, 'discovery.json')
  writeFileSync(discoveryFile, JSON.stringify({ ...config, issuer: realm + '/.well-known/openid-configuration' }))
  expect(() => readBrowserConfig(discoveryFile, join(dir, 'other-library'))).toThrow('issuer identifier')
  for (const change of [{ subject: 'bob-id' }, { issuer: 'https://other-id.example' }]) {
    const other = join(dir, 'other.json')
    writeFileSync(other, JSON.stringify({ ...config, ...change }))
    expect(() => readBrowserConfig(other, configDir)).toThrow('another OIDC identity')
  }
  expect(readFileSync(join(configDir, 'oidc-owner.json'), 'utf8')).not.toContain(config.clientSecret)
})
