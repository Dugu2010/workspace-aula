import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Select, TextField } from '@renderer/design'
import { matchingRentalOffers, type RentalCatalog } from '@shared/ai/rentedGPU'

export function RentalOffers({ catalog }: { catalog?: RentalCatalog }) {
  const { t, i18n } = useTranslation('settings')
  const [modelId, setModelId] = useState('')
  const [tokens, setTokens] = useState(32_768)
  const [price, setPrice] = useState('')
  if (!catalog) return null

  const models = catalog.models ?? []
  const selected = models.find((model) => model.id === modelId)
  const plan = selected?.contexts.filter((ctx) => ctx.tokens <= tokens).at(-1) ?? selected?.contexts[0]
  const input = price.trim().replace(',', '.')
  const limit = input ? Number(input) : null
  const invalidPrice = limit !== null && (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(input) || !Number.isFinite(limit))
  const offers = plan ? (invalidPrice ? [] : matchingRentalOffers(catalog.offers, plan.minimumVRAMBytes, limit)) : catalog.offers
  const num = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 })
  const eur = new Intl.NumberFormat(i18n.language, { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 4 })

  return <div className="w-full space-y-2.5">
    <p className="t-footnote text-text3" role="status">{t('ai.rental.updated', { date: new Date(catalog.updated).toLocaleString(i18n.language) })}</p>
    {catalog.offers.length > 0 && models.length > 0 && <>
      <Select label={t('ai.rental.fitModel')} value={modelId} onChange={setModelId}
        options={[{ value: '', label: t('ai.rental.allOffers') }, ...models.map((m) => ({ value: m.id, label: m.label }))]} />
      {selected && plan && <>
        <div className="grid gap-2 sm:grid-cols-2">
          <Select label={t('ai.rental.fitContext')} value={String(plan.tokens)} onChange={(value) => setTokens(Number(value))}
            options={selected.contexts.map((ctx) => ({ value: String(ctx.tokens), label: num.format(ctx.tokens) }))} />
          <TextField label={t('ai.rental.fitLimit')} inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)}
            placeholder={t('ai.rental.noLimit')} aria-invalid={invalidPrice} />
        </div>
        {invalidPrice && <p role="alert" className="t-footnote text-danger">{t('ai.rental.fitInvalidPrice')}</p>}
        <p className="t-ui text-text2">{t('ai.rental.fitEstimate', {
          minimum: num.format(Math.ceil(plan.minimumVRAMBytes / 1e8) / 10),
          weights: num.format(selected.weightsBytes / 1e9), cache: num.format(plan.kvBytes / 1e9)
        })}</p>
        <p className="t-footnote text-text3">{t('ai.rental.fitScope')}</p>
      </>}
    </>}
    {offers.length > 0 ? <ul className="max-h-52 overflow-auto divide-y divide-fill1" aria-label={t('ai.rental.offers')}>
      {offers.map((offer, index) => <li key={index} className="py-1.5 t-footnote">
        <strong>{offer.cards} × {offer.gpu}</strong> · {t('ai.rental.offer', { vram: offer.vramPerCard, rate: eur.format(offer.hourlyEUR), available: offer.available })}
        {plan && index === 0 && <span className="block text-accent-text">{t('ai.rental.fitCheapest')}</span>}
      </li>)}
    </ul> : (!invalidPrice || catalog.offers.length === 0) && <p role="status" className="t-footnote text-text2">
      {t(!catalog.live ? 'ai.rental.offline' : catalog.offers.length === 0 ? 'ai.rental.empty' : 'ai.rental.fitNoMatches')}
    </p>}
  </div>
}
