// Exercise the production picker, registry and provider configuration without fetching multi-GB weights in CI.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'playwright/test'
import type { RpcEnvelope, RpcMethod, RpcResult } from '../../src/shared/ipc'
import { go, launch } from './helpers'

test('selects an installed Qwen4 variant from the local model picker', async () => {
  const { app, page, home } = await launch({ env: { AULA_FAKE_AI: '0' } })
  try {
    const call = <M extends RpcMethod>(method: M): Promise<RpcResult<M>> => page.evaluate(async (name) => {
      const { aula } = globalThis as unknown as { aula: { invoke(m: string): Promise<RpcEnvelope<RpcResult<M>>> } }
      const result = await aula.invoke(name)
      if (!result.ok) throw new Error(result.error.message)
      return result.value
    }, method)
    const catalog = await call('local.catalog')
    const variants = catalog.entries.filter((entry) => entry.card.family === 'qwen4-35b-a3b')
    expect(variants).toHaveLength(4)
    const { card } = variants.find((e) => e.card.gguf?.quantization === 'Q4_K_M')!
    const alias = card.id
    const modelDir = join(home, 'Models', alias)
    mkdirSync(modelDir, { recursive: true })
    const file = card.gguf!.path.split('/').at(-1)!
    const projector = card.gguf!.visionProjector!.path.split('/').at(-1)!
    writeFileSync(join(modelDir, file), 'GGUF')
    writeFileSync(join(modelDir, projector), 'GGUF')
    writeFileSync(join(home, 'Models', 'installed.json'), JSON.stringify([{
      id: card.id, alias, card, installedAt: new Date().toISOString(), contextTokens: 16_384,
      file: alias + '/' + file, projector: alias + '/' + projector
    }]))
    await go(page, { name: 'settings', section: 'ai' })
    await page.getByRole('button', { name: /Manage Aula local models|Gestionar modelos locales de Aula/i }).click()
    const row = page.getByText(card.name, { exact: true }).locator('../..').last()
    await expect(row.getByText(/Balanced|Equilibrad/i)).toBeVisible()
    await row.getByRole('button', { name: /^(Use|Usar)$/i }).click()
    await expect.poll(async () => {
      const { ai } = await call('settings.get')
      return [ai.activeProvider, ai.providers.find((p) => p.id === ai.activeProvider)?.model]
    }).toEqual(['aula-local', alias])
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
  }
})
