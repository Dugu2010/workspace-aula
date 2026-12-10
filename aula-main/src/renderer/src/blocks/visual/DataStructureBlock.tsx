// El diagrama conserva la misma selección para el tutor, zoom, impresión y exportación PNG que el resto de figuras.
import { useCallback, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { BlockOf, DiagramBlock as DiagramData } from '@shared/schema/blocks'
import { readDataStructure } from '@engine/content/data-structure'
import { RichText } from '@renderer/lib/RichText'
import type { BlockProps } from '../types'
import { layoutDiagram, nodeSize, type DiagramLayout, type Measure } from './lib/diagramLayout'
import DiagramBlock from './DiagramBlock'
import { BlockHeader, Caption } from './shared/ui'

/** La posición de un array o cola viene dada por el orden, sin flechas ficticias entre casillas. */
export function layoutDataRow(b: DiagramData, measure: Measure): DiagramLayout {
  const sizes = b.nodes.map(n => nodeSize(n, measure))
  const height = Math.max(0, ...sizes.map(s => s.h))
  let left = 16
  const nodes = b.nodes.map((node, i) => {
    const { w } = sizes[i]
    const box = { id: node.id, node, x: left + w / 2, y: 16 + height / 2, w, h: height, order: i }
    left += w + 6
    return box
  })
  return { nodes, edges: [], width: left + 10, height: height + 32 }
}

export default function DataStructureBlock({ block, ctx }: BlockProps<BlockOf<'datastructure'>>) {
  const { t, i18n } = useTranslation('visual')
  const lang = ctx.language || i18n.language
  const { name, diagram, partNames, lines, invalid } = useMemo(() => readDataStructure(block, lang), [block, lang])
  const row = block.kind === 'array' || block.kind === 'queue'
  const arrange = useCallback((data: DiagramData, measure: Measure): DiagramLayout => {
    const layout = row ? layoutDataRow(data, measure) : layoutDiagram(data, measure)
    return { ...layout, nodes: layout.nodes.map(n => ({ ...n, askLabel: partNames.get(n.id) })) }
  }, [row, partNames])
  const print = ctx.mode === 'print'
  return <div className="flex flex-col gap-2">
    {diagram.nodes.length
      ? <DiagramBlock block={diagram} ctx={ctx} kindLabel={name} arrange={arrange} />
      : <><BlockHeader icon="layers" eyebrow={name} title={block.title} /><p className="t-ui text-text2">{invalid ? t('dataStructure.invalid') : lines[0]}</p><Caption text={block.caption} /></>}
    {diagram.nodes.length > 0 && <details open={print || undefined} className="t-footnote text-text2">
      <summary className="cursor-pointer font-medium">{t('dataStructure.text')}</summary>
      <ol className="mt-2 space-y-1 list-none">{lines.map((line, i) => <li key={i}><RichText text={line} inline /></li>)}</ol>
    </details>}
  </div>
}
