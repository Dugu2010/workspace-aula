import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { decodeBlock, type BlockOf } from '@shared/schema/blocks'
import { decodeCardFigure } from '@shared/schema/cards'
import { blockInfo } from '../../ask/AskLayer'
import { composeMarkRequest } from '../../ask/marks'
import { makeBlockContext } from '../../types'
import DrawingBlock from '../DrawingBlock'
import LabeledBlock from '../LabeledBlock'
import { CardFigureView } from './CardFigureView'

const hidden = 'LEFT-HANDED-ANSWER'
const invalid = 'F[C@](F)(Cl)Br'
const drawing = { width: 220, height: 120, title: hidden, caption: hidden, steps: [{ title: hidden, md: hidden }], items: [{ kind: 'text', x: 1, y: 2, text: hidden }, { kind: 'molecule', x: 10, y: 10, w: 200, h: 100, smiles: invalid, name: hidden, label: hidden }] }
const figure = { alt: hidden, title: hidden, caption: hidden, drawing, target: 'p', parts: [{ id: 'p', x: 0.6, y: 0.5, name: hidden }] }
const ctx = makeBlockContext(null, 'en', { mode: 'print', inPrompt: true })

describe('unverified stereochemistry in embedded exam prompts', () => {
  it('omits the original notation, identities, metadata and marked tutor names', () => {
    const regular = decodeBlock({ id: 'd', type: 'drawing', ...drawing }) as BlockOf<'drawing'>
    const labeled = decodeBlock({ id: 'l', type: 'labeled', ...figure }) as BlockOf<'labeled'>
    for (const block of [regular, labeled]) {
      const request = composeMarkRequest({ question: 'Help?', block: blockInfo(block, true), summary: { marked: [], loose: [], notes: [] }, t: (key, vars) => [key, ...Object.values(vars ?? {})].join(' '), lang: 'en' })
      expect(request.message).not.toContain(hidden)
      expect(JSON.stringify(request.markedFigure)).not.toContain(hidden)
      expect(blockInfo(block).title).toBe(hidden)
    }
    const views = [
      <DrawingBlock block={regular} ctx={ctx} />,
      <LabeledBlock block={labeled} ctx={ctx} />,
      <CardFigureView figure={decodeCardFigure(figure)!} assetUrl={() => ''} print />
    ]
    for (const view of views) {
      const html = renderToStaticMarkup(view)
      expect(html).not.toContain(hidden)
      expect(html).not.toContain(invalid)
      expect(html).not.toContain('data-ask-label')
    }
  })
})
