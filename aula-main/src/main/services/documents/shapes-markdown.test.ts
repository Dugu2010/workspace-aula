// Formas de diagrama y comparaciones en Markdown.
import { describe, expect, it } from 'vitest'
import { decodeBlock, type BlockOf } from '@shared/schema'
import type { DocumentPlan } from '@shared/documents'
import { block } from './markdown'
import { compareCells, diagramFormMarkdown } from './shapes-markdown'

const diagram = (raw: Record<string, unknown>): BlockOf<'diagram'> => {
  const b = decodeBlock({ type: 'diagram', ...raw })
  if (b?.type !== 'diagram') throw new Error('no es un diagrama')
  return b
}

describe('formas en Markdown', () => {
  it('exporta las etiquetas y sus miembros además de las flechas entre grupos', () => {
    const d = diagram({ nodes: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }], edges: [{ from: 'a', to: 'b' }], nodeGroups: [{ label: 'Entrada', nodes: ['a'] }, { label: 'Salida', nodes: ['b'] }] })
    const text = block(d, { plan: {} as DocumentPlan, folder: '', lang: 'es', asset: () => undefined })[0]
    expect(text).toContain('**Entrada** — A')
    expect(text).toContain('**Salida** — B')
    expect(text).toContain('A → B')
  })
  it('Venn región por región', () => {
    const d = diagram({
      form: 'venn',
      nodes: [{ id: 'mi', label: 'Mitosis', shape: 'circle' }, { id: 'me', label: 'Meiosis', shape: 'circle' }, { id: 'x', label: '2 células' }, { id: 'z', label: 'Replica el ADN' }, { id: 'w', label: 'Nada' }],
      edges: [{ from: 'x', to: 'mi' }, { from: 'z', to: 'mi' }, { from: 'z', to: 'me' }]
    })
    expect(diagramFormMarkdown(d, 'es')).toBe('- **Solo Mitosis:** 2 células\n- **Mitosis y Meiosis:** Replica el ADN\n- **Fuera de los conjuntos:** Nada')
    expect(diagramFormMarkdown(d, 'en')).toContain('- **Only Mitosis:** 2 células')
  })
  it('mapa mental como lista anidada; pirámide numerada de arriba abajo', () => {
    const m = diagram({ form: 'mindmap', nodes: [{ id: 'r', label: 'Célula' }, { id: 'a', label: 'Núcleo', detail: 'ADN' }, { id: 'b', label: 'Nucléolo' }], edges: [{ from: 'r', to: 'a' }, { from: 'a', to: 'b' }] })
    expect(diagramFormMarkdown(m, 'es')).toBe('**Célula**\n\n- Núcleo — ADN\n  - Nucléolo')
    const p = diagram({ form: 'pyramid', nodes: [{ id: 'c', label: 'Constitución' }, { id: 'l', label: 'Leyes' }] })
    expect(diagramFormMarkdown(p, 'es')).toBe('1. **Constitución**\n2. **Leyes**')
    expect(diagramFormMarkdown(diagram({ nodes: [{ id: 'a', label: 'A' }] }), 'es')).toBeUndefined()
  })
  it('la matriz conserva las filas y la cronología conserva los hitos y sus enlaces', () => {
    const ctx = { plan: {} as DocumentPlan, folder: '', lang: 'en' as const, asset: () => undefined }
    const nodes = ['A', 'B', 'C', 'D'].map(id => ({ id, label: id, detail: 'detail ' + id }))
    const matrix = diagram({ form: 'matrix2x2', nodes })
    expect(block(matrix, ctx)[0]).toContain('| A — detail A | B — detail B |\n| C — detail C | D — detail D |')
    const timeline = diagram({ form: 'timeline', nodes, edges: [{ from: 'A', to: 'B' }, { from: 'B', to: 'C', label: 'next' }, { from: 'C', to: 'D' }] })
    expect(block(timeline, ctx)[0]).toContain('2. B — detail B → next\n3. C — detail C')
  })
  it('la fila clave de una comparación va en negrita', () => {
    expect(compareCells({ label: 'Hijas', left: '2', right: '4', tone: 'key' })).toEqual(['**Hijas**', '**2**', '**4**'])
    expect(compareCells({ left: '2', right: '4' })).toEqual(['', '2', '4'])
    // la negrita que ya trae la celda no se anida (**a **b**** no se lee)
    expect(compareCells({ label: 'ADN', left: 'a **b** c', right: '**4**', tone: 'key' })).toEqual(['**ADN**', '**a b c**', '**4**'])
  })
})
