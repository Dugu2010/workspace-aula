// One headless instance, one HTTPS browser origin, one issuer/subject and one library volume.
import { randomBytes } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { isIP } from 'node:net'
import { createServer, type Server } from 'node:https'
import type { IncomingMessage, ServerResponse } from 'node:http'
import * as oidc from 'openid-client'
import { tr } from '@shared/ai/i18n'

interface BrowserConfig {
  origin: URL
  issuer: string
  clientId: string
  clientSecret: string
  subject: string
  address: string
  port: number
  cert: Buffer
  key: Buffer
}

function httpsUrl(raw: string): URL {
  const u = new URL(raw)
  if (u.protocol !== 'https:' || u.username || u.password || u.hash || u.search) throw new Error('Invalid OIDC HTTPS URL')
  return u
}

export function readBrowserConfig(file: string, directory: string): BrowserConfig {
  const text = readFileSync(file, 'utf8')
  let raw: Record<string, unknown>
  try { raw = JSON.parse(text) } catch { throw new Error('Invalid JSON in OIDC configuration') }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid OIDC configuration')
  function required(name: string): string {
    const val = raw[name]
    if (typeof val !== 'string' || !val.trim() || val !== val.trim()) throw new Error(`Missing or invalid OIDC field: ${name}`)
    return val
  }
  const origin = httpsUrl(required('origin'))
  const issuer = required('issuer')
  if (httpsUrl(issuer).pathname.includes('/.well-known/')) throw new Error('Use the OIDC issuer identifier, not a discovery document URL')
  if (origin.pathname !== '/') throw new Error('OIDC origin must have no path')
  const subject = required('subject')
  const address = raw.address === undefined ? '127.0.0.1' : required('address')
  const port = raw.port ?? 8443
  if (!isIP(address) || typeof port !== 'number' || !Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid OIDC listen address or port')
  const config = { origin, issuer, subject, address, port, clientId: required('clientId'), clientSecret: required('clientSecret'),
    cert: readFileSync(required('certFile')), key: readFileSync(required('keyFile')) }
  // A typo while reusing a populated volume must not give another account its library.
  mkdirSync(directory, { recursive: true })
  const fileName = join(directory, 'oidc-owner.json')
  const identity = JSON.stringify({ issuer, subject })
  try { writeFileSync(fileName, identity, { flag: 'wx', mode: 0o600 }) }
  catch (err) {
    if ((err as NodeJS.ErrnoException).code !== 'EEXIST') throw err
    if (readFileSync(fileName, 'utf8') !== identity) throw new Error('This Aula volume already belongs to another OIDC identity. Use its original issuer/subject or a separate volume.')
  }
  return config
}

const FLOW = '__Host-aula_oidc_flow'
const SESSION = '__Host-aula_oidc_session'
const FLOW_MS = 5 * 60_000
const SESSION_MS = 8 * 3_600_000
const id = () => randomBytes(32).toString('base64url')
const cookie = (name: string, value: string, seconds: number, sameSite: 'Strict' | 'Lax') =>
  `${name}=${value}; Path=/; Secure; HttpOnly; SameSite=${sameSite}; Max-Age=${seconds}`
function readCookie(req: IncomingMessage, name: string): string {
  const matches = (req.headers.cookie ?? '').split(';').map((c) => c.trim()).filter((c) => c.startsWith(name + '='))
  return matches.length === 1 ? matches[0].slice(name.length + 1) : ''
}
interface Flow { state: string; nonce: string; verifier: string; until: number }
type Serve = (req: IncomingMessage, res: ServerResponse) => Promise<void>

export class OidcBrowser {
  private server?: Server
  private provider?: Promise<oidc.Configuration>
  private readonly flows = new Map<string, Flow>()
  private readonly sessions = new Map<string, { expires: number; timer: NodeJS.Timeout; responses: Set<ServerResponse> }>()

  constructor(private readonly config: BrowserConfig, private readonly serve: Serve) {}

  async start(): Promise<void> {
    const server = createServer({ cert: this.config.cert, key: this.config.key }, (req, res) => {
      // The callback query can contain authorization codes: do not log the URL, headers or upstream error.
      void this.handle(req, res).catch(() => this.fail(res, 503, tr('No se pudo contactar con el proveedor de identidad.', 'Could not complete sign-in with the identity provider.')))
    })
    server.headersTimeout = 30_000
    server.requestTimeout = 0 // streamed materials can take longer; a session always has its own deadline
    server.on('upgrade', (_req, socket) => socket.end('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n'))
    await new Promise<void>((resolve, reject) => {
      server.once('error', reject)
      server.listen(this.config.port, this.config.address, () => { server.off('error', reject); resolve() })
    })
    this.server = server
  }

  async stop(): Promise<void> {
    this.flows.clear()
    for (const key of this.sessions.keys()) this.endSession(key)
    const server = this.server
    this.server = undefined
    if (server) await new Promise<void>((resolve) => { server.close(() => resolve()); server.closeAllConnections() })
  }

  private client(): Promise<oidc.Configuration> {
    return this.provider ??= oidc.discovery(new URL(this.config.issuer), this.config.clientId, this.config.clientSecret,
      oidc.ClientSecretBasic(this.config.clientSecret), { execute: [oidc.enableNonRepudiationChecks], timeout: 10 })
      .then((client) => {
        if (client.serverMetadata().issuer !== this.config.issuer) throw new Error('OIDC discovery returned a different issuer')
        return client
      })
      .catch((err: unknown) => { this.provider = undefined; throw err })
  }

  private endSession(key: string): void {
    const session = this.sessions.get(key)
    if (!session) return
    this.sessions.delete(key)
    clearTimeout(session.timer)
    for (const res of session.responses) res.destroy() // includes active event streams, downloads and uploads
  }

  private redirect(res: ServerResponse, location: string): void {
    res.writeHead(303, { location }).end()
  }

  private fail(res: ServerResponse, status: number, message: string): void {
    if (res.headersSent) { res.destroy(); return }
    res.writeHead(status, { 'content-type': 'text/plain; charset=utf-8' }).end(message)
  }

  private account(res: ServerResponse, view: 'signin' | 'session' | 'continue'): void {
    const lang = tr('es', 'en')
    const back = '<a href="/">' + tr('Abrir Aula', 'Open Aula') + '</a>'
    let title: string, body: string
    if (view === 'signin') {
      title = tr('Accede a tu biblioteca', 'Sign in to your library')
      body = '<a href="/auth/login">' + tr('Continuar con mi proveedor de identidad', 'Continue with my identity provider') + '</a>'
    } else if (view === 'session') {
      title = tr('Tu sesión de Aula', 'Your Aula session')
      body = '<form action="/auth/logout" method="post"><button>' + tr('Cerrar sesión', 'Sign out') + '</button></form><p>' + back + '</p>'
    } else {
      title = tr('Sesión iniciada', 'Signed in')
      body = back
    }
    // Chromium sends Origin: null on a form POST if the page suppresses even same-origin referrers.
    const nonce = id()
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'referrer-policy': 'same-origin',
      'content-security-policy': `default-src 'none'; style-src 'nonce-${nonce}'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'` })
      .end(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · Aula</title>
<style nonce="${nonce}">:root{color-scheme:light dark}body{margin:0;min-height:100dvh;display:grid;place-items:center;font:1.1rem/1.5 system-ui,sans-serif}main{max-width:26rem;padding:2rem}h1{font:500 2rem/1.2 Georgia,serif}button{padding:.5rem 1rem;font:inherit}</style>
</head><body><main><h1>${title}</h1>${body}</main></body></html>`)
  }

  async handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    res.setHeader('cache-control', 'no-store')
    res.setHeader('referrer-policy', 'no-referrer')
    res.setHeader('x-content-type-options', 'nosniff')
    const { origin } = this.config
    // Use the configured origin for every redirect. Neither Host nor any forwarding header supplies identity.
    if (req.headers.host?.toLowerCase() !== origin.host) return this.fail(res, 421, 'Unknown host')
    const url = new URL(req.url ?? '/', origin)
    if (url.origin !== origin.origin) return this.fail(res, 400, 'Invalid request target')
    const path = url.pathname
    const method = req.method
    if (path.startsWith('/admin/') || path === '/health') return this.fail(res, 404, 'Not found')
    if (method !== 'GET' && method !== 'HEAD' && req.headers.origin !== origin.origin) return this.fail(res, 403, 'Origin required')
    const key = readCookie(req, SESSION)
    const session = this.sessions.get(key)
    if (session && session.expires <= Date.now()) this.endSession(key)
    const active = this.sessions.get(key)
    if (path === '/auth/login' && method === 'GET') {
      this.endSession(key)
      for (const [k, v] of this.flows) if (v.until <= Date.now()) this.flows.delete(k)
      if (this.flows.size >= 256) return this.fail(res, 429, 'Try again later')
      const client = await this.client()
      const flow = { state: oidc.randomState(), nonce: oidc.randomNonce(), verifier: oidc.randomPKCECodeVerifier(), until: Date.now() + FLOW_MS }
      const challenge = await oidc.calculatePKCECodeChallenge(flow.verifier)
      const target = oidc.buildAuthorizationUrl(client, { scope: 'openid', redirect_uri: origin.origin + '/auth/callback', response_type: 'code',
        state: flow.state, nonce: flow.nonce, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'login' })
      this.flows.delete(readCookie(req, FLOW))
      if (this.flows.size >= 256) return this.fail(res, 429, 'Try again later')
      const flowKey = id()
      this.flows.set(flowKey, flow)
      res.setHeader('set-cookie', cookie(FLOW, flowKey, FLOW_MS / 1000, 'Lax'))
      return this.redirect(res, target.href)
    }
    if (path === '/auth/callback' && method === 'GET') {
      const flowKey = readCookie(req, FLOW)
      const flow = this.flows.get(flowKey)
      this.flows.delete(flowKey)
      const clearFlow = cookie(FLOW, '', 0, 'Lax')
      res.setHeader('set-cookie', clearFlow)
      if (!flow || flow.until <= Date.now()) return this.fail(res, 403, 'Sign-in expired. Open /auth/session to try again.')
      const client = await this.client()
      let claims
      try {
        const result = await oidc.authorizationCodeGrant(client, url, { pkceCodeVerifier: flow.verifier, expectedState: flow.state, expectedNonce: flow.nonce })
        claims = result.claims()
      } catch { return this.fail(res, 403, 'Sign-in was not accepted. Open /auth/session to try again.') }
      if (!claims || claims.iss !== this.config.issuer || claims.sub !== this.config.subject) return this.fail(res, 403, 'This account does not own this library.')
      this.endSession(key)
      if (this.sessions.size >= 256) return this.fail(res, 429, 'Too many browser sessions')
      const sid = id()
      const ttl = Math.min(SESSION_MS, claims.exp * 1000 - Date.now())
      if (ttl < 1000) return this.fail(res, 403, 'Sign-in expired')
      const timer = setTimeout(() => this.endSession(sid), ttl)
      timer.unref()
      this.sessions.set(sid, { expires: Date.now() + ttl, timer, responses: new Set() })
      res.setHeader('set-cookie', [clearFlow, cookie(SESSION, sid, Math.floor(ttl / 1000), 'Strict')])
      // A same-site document completes the cross-site redirect chain before the browser sends Strict cookies to Aula.
      return this.redirect(res, '/auth/complete')
    }
    if (path === '/auth/complete' && method === 'GET') return this.account(res, 'continue')
    if (path === '/auth/logout' && method === 'POST') {
      this.endSession(key)
      this.flows.delete(readCookie(req, FLOW))
      res.setHeader('set-cookie', [cookie(SESSION, '', 0, 'Strict'), cookie(FLOW, '', 0, 'Lax')])
      res.setHeader('clear-site-data', '"cache", "storage"')
      return this.redirect(res, '/auth/session')
    }
    if (path === '/auth/session' && method === 'GET') return this.account(res, active ? 'session' : 'signin')
    if (path.startsWith('/auth/')) return this.fail(res, 404, 'Not found')
    if (!active) {
      if (method === 'GET' && (path === '/' || path === '/pair' || req.headers['sec-fetch-mode'] === 'navigate')) return this.redirect(res, '/auth/session')
      return this.fail(res, 401, 'Sign in to this library')
    }
    active.responses.add(res)
    res.once('close', () => active.responses.delete(res))
    await this.serve(req, res)
  }
}
