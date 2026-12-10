import { F16_FIT_POLICY, fitMemory, kvBytes, minimumGPUBytes } from '../local-ai/fit'
import { BUILTIN_CATALOG, downloadBytes } from '../local-ai/catalog'
import { tunnelBaseURL, type RentalCatalog, type RentalModelPlan, type RentalOffer } from '@shared/ai/rentedGPU'
import { arr, obj, str } from './core/json'
import { defaultHTTPOptions, type HTTPOptions } from './http/options'
import { requestData } from './http/requester'

const CATALOG = 'https://vramfarm.com/api/offer-types'

// Las estimaciones para una petición y una GPU se calculan con el catálogo integrado.
const modelPlans: RentalModelPlan[] = BUILTIN_CATALOG.flatMap((card) => {
  const weightsBytes = downloadBytes(card)
  if (!card.gguf || !card.kv || !weightsBytes) return []
  const contexts = [8192, 16_384, 32_768, 65_536, 131_072]
    .filter((tokens) => tokens <= card.contextLength)
    .map((tokens) => ({
      tokens,
      kvBytes: kvBytes(card, tokens, F16_FIT_POLICY),
      minimumVRAMBytes: minimumGPUBytes(fitMemory(card, tokens, F16_FIT_POLICY))
    }))
  const label = card.name.includes(card.gguf.quantization) ? card.name : card.name + ' · ' + card.gguf.quantization
  return contexts.length ? [{ id: card.id, label, weightsBytes, contexts }] : []
})

async function getJSON(url: string, overrides: Partial<HTTPOptions>): Promise<unknown> {
  const response = await requestData(url, { method: 'GET', credentials: 'omit', headers: { Accept: 'application/json' } },
    defaultHTTPOptions({ maxRetries: 0, ...overrides }), { provider: 'VRAMfarm', model: '' }, 8)
  return JSON.parse(new TextDecoder().decode(response.body))
}

function natural(n: unknown, min: number): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= min
}

export async function rentalCatalog(overrides: Partial<HTTPOptions> = {}): Promise<RentalCatalog> {
  const data = obj(await getJSON(CATALOG, overrides))
  if (!data || typeof data.live !== 'boolean' || !natural(data.updated, 1) || Number.isNaN(new Date(data.updated).getTime()) || !Array.isArray(data.types)) throw new Error('Invalid GPU catalog')
  const offers: RentalOffer[] = []
  if (data.live) {
    for (const item of data.types) {
      const v = obj(item)
      if (!v || typeof v.gpu_name !== 'string' || !v.gpu_name.trim() || v.gpu_name.length > 120 ||
        !natural(v.num_gpus, 1) || !natural(v.vram, 1) || !natural(v.available, 0) ||
        typeof v.price !== 'number' || !Number.isFinite(v.price) || v.price < 0) throw new Error('Invalid GPU offer')
      offers.push({ gpu: v.gpu_name, cards: v.num_gpus, vramPerCard: v.vram, hourlyEUR: v.price, available: v.available })
    }
  }
  return { live: data.live, updated: data.updated, models: modelPlans, offers: offers.sort((a, b) => a.hourlyEUR - b.hourlyEUR) }
}

/** Read only advertised model IDs over an already-open tunnel. No completions, uploads or billing actions. */
export async function tunnelModels(port: number, overrides: Partial<HTTPOptions> = {}): Promise<string[]> {
  const payload = obj(await getJSON(tunnelBaseURL(port) + '/models', overrides))
  const models = arr(payload?.data)
  if (!models) throw new Error('Invalid model catalog')
  const ids = models.map((m) => str(obj(m)?.id)?.trim()).filter((id): id is string => !!id && id.length <= 500 && !/\p{Cc}/u.test(id))
  return [...new Set(ids)].sort()
}
