import { expect, it } from 'vitest'
import { decodeBlock } from '@shared/schema'
import type { DocumentPlan } from '@shared/documents'
import { block } from './markdown'

it('expresa en texto cada índice, extremo y enlace sin perder los nodos aislados ni el tipo del literal', () => {
  const context = { plan: {} as DocumentPlan, folder: '', lang: 'es' as const, asset: () => undefined }
  const asText = (raw: Record<string, unknown>): string => block(decodeBlock({ type: 'datastructure', ...raw })!, context)[0]
  expect(asText({ kind: 'queue', values: ['0', 0] })).toContain('frente — ` "0" `')
  expect(asText({ kind: 'queue', values: ['0', 0] })).toContain('final — ` 0 `')
  expect(asText({ kind: 'array', startIndex: 1, values: [false] })).toContain('[1] — ` false `')
  const graph = asText({ kind: 'graph', title: 'Rutas', directed: false,
    nodes: [{ id: 'n', value: 'N' }, { id: 's', value: 'S' }, { id: 'x', value: 'Aislado' }], edges: [{ from: 'n', to: 's' }] })
  expect(graph).toContain('Rutas')
  expect(graph).toContain('` "Aislado" `')
  expect(graph).toContain('` n ` — ` s `')
})
