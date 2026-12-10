import { afterEach, describe, expect, it, vi } from 'vitest'
import { ggufDownloadBytes } from '@shared/agents'
import { catalogCard } from '../local-ai/catalog'
import { rentalCatalog, tunnelModels } from './rentedGPU'
import { checkCustomBaseURL } from '@shared/ai/customProvider'
import { aiRecipientOf } from '@shared/ai/recipient'
import { tunnelBaseURL, VRAMFARM_TUNNEL_ID } from '@shared/ai/rentedGPU'

afterEach(() => vi.useRealTimers())
const row = { gpu_name: 'RTX 3090', num_gpus: 2, vram: 24, price: 0.95, available: 13 }
const catalog = (data: unknown) => rentalCatalog({ fetch: async () => Response.json(data) })

describe('public GPU offers and existing inference tunnels', () => {
  it('opts in to one public GET and keeps only comparable offer fields', async () => {
    const fetch = vi.fn(async () => Response.json({ live: true, updated: 1000, types: [row, { ...row, num_gpus: 1, price: 0.5, available: 0 }] }))
    const result = await rentalCatalog({ fetch })
    expect(fetch).toHaveBeenCalledOnce()
    expect(fetch).toHaveBeenCalledWith('https://vramfarm.com/api/offer-types', expect.objectContaining({
      method: 'GET', credentials: 'omit', redirect: 'error', headers: { Accept: 'application/json' }
    }))
    expect(result.offers).toEqual([{ gpu: 'RTX 3090', cards: 1, vramPerCard: 24, hourlyEUR: 0.5, available: 0 },
      { gpu: 'RTX 3090', cards: 2, vramPerCard: 24, hourlyEUR: 0.95, available: 13 }])
  })
  it('distinguishes offline and empty catalogs from changed or invalid prices', async () => {
    for (const live of [true, false]) expect(await catalog({ live, updated: 1000, types: [] })).toMatchObject({ live, updated: 1000, offers: [] })
    await expect(catalog({ live: true, updated: 1000, types: [{ ...row, price: 'unknown' }] })).rejects.toThrow()
    await expect(catalog({})).rejects.toThrow()
  })
  it('presupuesta los fragmentos y el proyector, una caché FP16 por petición y margen por GPU', async () => {
    const result = await catalog({ live: true, updated: 1000, types: [row] })
    const models = result.models ?? []
    for (const id of ['qwen4-35b-a3b-q2-k', 'qwen4-35b-a3b-q4-k-m', 'qwen4-35b-a3b-q6-k', 'qwen4-35b-a3b-q8-0']) {
      const card = catalogCard(id)!
      const model = models.find((m) => m.id === id)!
      expect(model.weightsBytes).toBe(ggufDownloadBytes(card.gguf!))
      const short = model.contexts.find((c) => c.tokens === 32_768)!
      const long = model.contexts.find((c) => c.tokens === 131_072)!
      expect(short.kvBytes).toBe(2 * 2 * 10 * 2 * 256 * 32_768)
      expect(long.kvBytes).toBe(short.kvBytes * 4)
      expect(short.minimumVRAMBytes).toBeGreaterThan(model.weightsBytes + short.kvBytes)
      expect(long.minimumVRAMBytes).toBeGreaterThan(short.minimumVRAMBytes)
    }
    for (const m of models) expect(m.contexts.at(-1)!.tokens).toBeLessThanOrEqual(catalogCard(m.id)!.contextLength)
  })
  it('aborts a catalog request that never answers', async () => {
    vi.useFakeTimers()
    const pending = rentalCatalog({ fetch: async (_, init) => new Promise((_, reject) => init?.signal?.addEventListener('abort', () => reject(init.signal?.reason))) })
    const done = expect(pending).rejects.toThrow()
    await vi.advanceTimersByTimeAsync(9000)
    await done
  })
  it('reads model names only from the local socket without following redirects or sending credentials', async () => {
    const fetch = vi.fn(async () => Response.json({ data: [{ id: 'qwen/A' }, { id: 'qwen/A' }, { id: 'bad\u0000id' }] }))
    expect(await tunnelModels(19434, { fetch })).toEqual(['qwen/A'])
    expect(fetch).toHaveBeenCalledWith('http://127.0.0.1:19434/v1/models', expect.objectContaining({ method: 'GET', credentials: 'omit', redirect: 'error' }))
    for (const port of [0, 65536, 1.2, NaN]) await expect(tunnelModels(port, { fetch })).rejects.toThrow()
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('names the remote recipient even though its transport uses loopback', () => {
    const provider = { id: VRAMFARM_TUNNEL_ID, kind: 'openai-compatible' as const, label: 'VRAMfarm', baseURL: tunnelBaseURL(19434) }
    expect(aiRecipientOf(provider, 'answers')).toMatchObject({ name: 'VRAMfarm', uses: ['answers'] })
    expect(aiRecipientOf({ ...provider, id: 'custom' }, 'answers')).toBeNull()
    expect(aiRecipientOf({ ...provider, baseURL: 'https://different.example/v1' }, 'answers')).toMatchObject({ name: 'different.example' })
  })
  it('rejects newly entered private VRAMfarm URLs while preserving other custom endpoints', () => {
    for (const host of ['u.vramfarm.com', 'U.VRAMFARM.COM.']) {
      expect(checkCustomBaseURL('https://' + host + '/api/a/sample-private-value/v1')).toEqual({ ok: false, problem: 'secretLink' })
    }
    for (const url of ['https://example.com/api/a/tenant/v1', 'https://u.vramfarm.com/v1', 'https://api.example.com/v1?api-version=3']) expect(checkCustomBaseURL(url).ok).toBe(true)
  })
})
