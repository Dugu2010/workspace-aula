/** A saved SSH tunnel uses its own provider so a loopback socket retains its remote recipient and hourly billing. */
export const VRAMFARM_TUNNEL_ID = 'custom-vramfarm-tunnel'

export function tunnelBaseURL(port: number): string {
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid tunnel port')
  return `http://127.0.0.1:${port}/v1`
}

export function isVRAMfarmTunnel(p: { id: string; baseURL?: string }): boolean {
  return p.id === VRAMFARM_TUNNEL_ID && /^http:\/\/127\.0\.0\.1(?::\d+)?\/v1$/.test(p.baseURL ?? '')
}

export interface RentalOffer {
  gpu: string
  cards: number
  vramPerCard: number
  hourlyEUR: number
  available: number
}

export interface RentalModelPlan {
  id: string
  label: string
  weightsBytes: number
  contexts: { tokens: number; kvBytes: number; minimumVRAMBytes: number }[]
}

export interface RentalCatalog {
  /** Los hosts anteriores al filtro de modelos solo devuelven las ofertas. */
  models?: RentalModelPlan[]
  live: boolean
  updated: number
  offers: RentalOffer[]
}

/** El proveedor declara GB por tarjeta y el precio por el servidor completo. No se suman las tarjetas. */
export function matchingRentalOffers(offers: RentalOffer[], minimumVRAMBytes: number, hourlyLimit: number | null): RentalOffer[] {
  return offers.filter((offer) => offer.available > 0 && offer.vramPerCard * 1e9 >= minimumVRAMBytes &&
    (hourlyLimit === null || offer.hourlyEUR <= hourlyLimit)).sort((a, b) => a.hourlyEUR - b.hourlyEUR)
}
