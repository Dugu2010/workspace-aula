import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Icon, Select, TextField } from '@renderer/design'
import { api } from '@renderer/lib/api'
import { canFrom } from '@renderer/lib/device'
import { RentalOffers } from './RentalOffers'
import { tunnelBaseURL, VRAMFARM_TUNNEL_ID, type RentalCatalog } from '@shared/ai/rentedGPU'
import type { AIProviderView } from '@shared/ai/views'

export function RentedGPU({ current, onConfigured }: { current?: AIProviderView; onConfigured: () => void }) {
  const { t } = useTranslation('settings')
  const [open, setOpen] = useState(false)
  const [catalog, setCatalog] = useState<RentalCatalog>()
  const [catalogStatus, setCatalogStatus] = useState<'idle' | 'loading' | 'error'>('idle')
  const [port, setPort] = useState(() => current?.baseURL?.match(/:(\d+)\/v1$/)?.[1] ?? '19434')
  const [models, setModels] = useState<string[]>()
  const [model, setModel] = useState('')
  const [tunnelStatus, setTunnelStatus] = useState<'idle' | 'testing' | 'error' | 'saving' | 'saveError'>('idle')
  const busy = tunnelStatus === 'testing' || tunnelStatus === 'saving'
  const validPort = /^\d{1,5}$/.test(port) && Number(port) >= 1 && Number(port) <= 65535

  async function loadCatalog() {
    setCatalogStatus('loading')
    setCatalog(undefined)
    try {
      setCatalog(await api.invoke('ai.rentalCatalog'))
      setCatalogStatus('idle')
    } catch {
      setCatalogStatus('error')
    }
  }
  async function checkTunnel() {
    setTunnelStatus('testing')
    setModels(undefined)
    try {
      const list = await api.invoke('ai.tunnelModels', { port: Number(port) })
      setModels(list)
      setModel(current?.model && list.includes(current.model) ? current.model : list[0] ?? '')
      setTunnelStatus('idle')
    } catch {
      setTunnelStatus('error')
    }
  }
  async function connect() {
    setTunnelStatus('saving')
    try {
      await api.invoke('ai.configure', { providerId: VRAMFARM_TUNNEL_ID, baseURL: tunnelBaseURL(Number(port)), label: 'VRAMfarm', model })
      setTunnelStatus('idle')
      onConfigured()
    } catch {
      setTunnelStatus('saveError')
    }
  }

  if (!canFrom(api.role, 'ai.tunnelModels')) return null
  return (
    <div>
      <button type="button" className="flex w-full items-center gap-2 py-1 t-headline text-text hover:text-accent-text" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon name="globe" size={16} /><span className="flex-1 text-left">{t('ai.rental.title')}</span><Icon name={open ? 'chevron-up' : 'chevron-down'} size={13} />
      </button>
      {open && <div className="flex flex-col items-start gap-2.5 py-2">
        <p className="t-footnote text-text2">{t('ai.rental.catalogHint')}</p>
        <Button size="sm" variant="ghost" loading={catalogStatus === 'loading'} onClick={() => void loadCatalog()}>
          {t(catalog || catalogStatus === 'error' ? 'ai.rental.refresh' : 'ai.rental.browse')}
        </Button>
        {catalogStatus === 'error' && <p role="alert" className="t-footnote text-danger">{t('ai.rental.catalogError')}</p>}
        <RentalOffers catalog={catalog} />
        <a className="t-footnote text-accent-text underline" href="https://vramfarm.com/en/docs/api/" target="_blank" rel="noreferrer">{t('ai.rental.providerGuide')}</a>
        <h4 className="t-ui font-semibold mt-2">{t('ai.rental.tunnel')}</h4>
        <p className="t-footnote text-text2">{t('ai.rental.instructions')}</p>
        <code dir="ltr" className="block w-full whitespace-normal break-words p-2 rounded bg-fill1 t-footnote select-all">ssh -o ExitOnForwardFailure=yes -N -L 127.0.0.1:19434:127.0.0.1:11434 -p PORT USER@HOST</code>
        <p className="t-footnote text-text2">{t('ai.rental.vllm')}</p>
        <TextField type="number" min={1} max={65535} value={port} label={t('ai.rental.port')} disabled={busy} onChange={(e) => {
          setPort(e.target.value)
          setModels(undefined)
          setTunnelStatus('idle')
        }} />
        <Button size="sm" variant="ghost" disabled={!validPort || busy} loading={tunnelStatus === 'testing'} onClick={() => void checkTunnel()}>{t('ai.rental.listModels')}</Button>
        {tunnelStatus === 'error' && <p role="alert" className="t-footnote text-danger">{t('ai.rental.tunnelError')}</p>}
        {models?.length === 0 && <p role="status" className="t-footnote text-text2">{t('ai.rental.noModels')}</p>}
        {!!models?.length && <>
          <Select label={t('ai.custom.model')} value={model} options={models.map((id) => ({ value: id, label: id }))} onChange={setModel} />
          <p className="t-footnote text-text2">{t('ai.rental.consent')}</p>
          <Button size="sm" variant="primary" disabled={busy || !model} loading={tunnelStatus === 'saving'} onClick={() => void connect()}>{t('ai.rental.connect')}</Button>
          {tunnelStatus === 'saveError' && <p role="alert" className="t-footnote text-danger">{t('ai.rental.saveError')}</p>}
        </>}
      </div>}
      {current?.active && <p role="status" className="t-footnote text-text2">{t('ai.rental.active', { model: current.model })}</p>}
    </div>
  )
}
