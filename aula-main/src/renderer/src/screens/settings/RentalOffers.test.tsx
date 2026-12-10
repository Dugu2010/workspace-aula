import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { RentalOffers } from './RentalOffers'

it('conserva las ofertas básicas cuando el host aún no proporciona modelos', () => {
  const html = renderToStaticMarkup(<RentalOffers catalog={{ live: true, updated: 1700000000000, offers: [
    { gpu: 'GPU anterior', cards: 2, vramPerCard: 24, hourlyEUR: 0.45, available: 3 }
  ] }} />)
  expect(html).toContain('2 × GPU anterior')
  expect(html).toContain('24 GB')
  expect(html).not.toContain('aria-haspopup="listbox"')
})
