import { describe, expect, it } from 'vitest'
import { matchingRentalOffers, type RentalOffer } from './rentedGPU'

const offer = (gpu: string, vramPerCard: number, hourlyEUR: number, cards = 1, available = 1): RentalOffer =>
  ({ gpu, cards, vramPerCard, hourlyEUR, available })

describe('selección de ofertas por VRAM individual', () => {
  const rows = [offer('80GB', 80, 2), offer('2x24GB', 24, 0.1, 2), offer('48GB', 48, 0.8), offer('agotada', 96, 0, 1, 0)]
  it('ordena por precio total, respeta inclusividad del límite y disponibilidad sin sumar tarjetas', () => {
    expect(matchingRentalOffers(rows, 48e9, null).map((o) => o.gpu)).toEqual(['48GB', '80GB'])
    expect(matchingRentalOffers(rows, 48e9, 0.8).map((o) => o.gpu)).toEqual(['48GB'])
    expect(matchingRentalOffers(rows, 48e9 + 1, 0.8)).toEqual([])
    expect(matchingRentalOffers(rows, 48e9, 0)).toEqual([])
    expect(rows[0].gpu).toBe('80GB')
  })
  it('acepta una oferta de varias GPU cuando una sola tarjeta ya basta', () => {
    expect(matchingRentalOffers(rows, 24e9, 0.1).map((o) => o.gpu)).toEqual(['2x24GB'])
  })
})
