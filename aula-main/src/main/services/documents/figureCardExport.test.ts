import JSZip from 'jszip'
import { describe, expect, it } from 'vitest'
import { defaultDocumentStyle, type DocumentPlan } from '@shared/documents'
import { decodeExercise } from '@shared/schema/exercises'
import { decodeBlock } from '@shared/schema/blocks'
import { decodeFlashcard } from '@shared/schema/cards'
import { renderDocx } from './docx'
import { block, renderMarkdown } from './markdown'
import { printWords } from './words'

describe('figure card documents', () => {
  it('keeps discarded stereochemical clues out of the exam in both Markdown and DOCX, including photo layers', async () => {
    const hidden = 'private chemical answer', smiles = 'F[C@](F)(Cl)Br'
    const drawing = { width: 240, height: 120, title: hidden, caption: hidden, steps: [{ title: hidden, md: hidden }], items: [{ kind: 'molecule', smiles, x: 0, y: 0, w: 220, h: 100 }] }
    const ctx = { plan: {} as DocumentPlan, folder: 'f', lang: 'en' as const, asset: () => undefined, inPrompt: true }
    const parts = [{ id: 'p', name: hidden, x: 0.5, y: 0.5 }]
    const blocks = [{ type: 'drawing', ...drawing }, { type: 'labeled', title: hidden, alt: hidden, drawing, parts },
      { type: 'labeled', title: hidden, asset: 'paper.png', parts, layers: [{ id: 'chemical', name: hidden, items: drawing.items }] }]
    for (const raw of blocks) {
      const [front] = block(decodeBlock(raw)!, ctx)
      expect(front).not.toContain(hidden)
      expect(front).not.toContain(smiles)
    }
    const exercise = decodeExercise({ id: 'q', prompt: blocks, answer: { type: 'choice', options: ['a', 'b'], correct: 0 } })!
    const plan: DocumentPlan = {
      request: { kind: 'exam', scope: { skillIDs: [], unitIDs: [], onlyDone: false }, style: defaultDocumentStyle(), format: 'docx', lang: 'en' },
      title: 'Exam', hue: 20, contentLanguage: 'en', lang: 'en', created: '2026-11-13T00:00:00Z', notice: '', words: printWords('en'),
      sections: [{ id: 'q', role: 'questions', title: 'Exam', toc: false, newPage: false, priority: 0,
        items: [{ type: 'question', question: { number: 1, exercise, points: 1, optionOrder: [], skillTitle: 'Chemistry' } }] }]
    }
    const word = await JSZip.loadAsync(await renderDocx(plan))
    for (const text of [renderMarkdown(plan, 'images').text, await word.file('word/document.xml')!.async('string')]) {
      expect(text).toMatch(/drawing/i)
      expect(text).not.toContain(hidden)
      expect(text).not.toContain(smiles)
    }
  })
  it.each([undefined, 'hydroxyl.png'])('keeps the answer on the back and the target location on the front (%s)', async (asset) => {
    const card = decodeFlashcard({ front: 'Identify the functional group.', figure: {
      asset, alt: 'This is HYDROXYL.', target: 'end', parts: [{ id: 'end', name: 'Hydroxyl', x: 0.8, y: 0.6 }],
      drawing: asset ? undefined : { width: 200, height: 120, items: [{ kind: 'molecule', smiles: 'CCO', x: 0, y: 0, w: 180, h: 80 }] }
    } })!
    const plan: DocumentPlan = {
      request: { kind: 'flashcards', scope: { skillIDs: [], unitIDs: [], onlyDone: false }, style: defaultDocumentStyle(), format: 'docx', lang: 'en' },
      title: 'Study', hue: 20, contentLanguage: 'en', lang: 'en', created: '2026-11-13T00:00:00Z', notice: '', words: printWords('en'),
      sections: [{ id: 's', role: 'cards', title: 'Review', toc: false, newPage: false, priority: 0, items: [{ type: 'card', card: { number: 1, topic: 'Biochemistry', front: card.front, back: card.back, figure: card.figure } }] }]
    }
    const md = renderMarkdown(plan, 'images', () => ({ name: 'hydroxyl.png', data: Uint8Array.of(1, 2) }))
    const [front, back] = md.text.split('> ')
    expect(front).toContain('80%, 60%')
    expect(front).not.toMatch(/hydroxyl|CCO/i)
    expect(back).toContain('Hydroxyl')
    if (asset) {
      expect(md.images).toHaveLength(1)
      expect(md.images[0].name).toMatch(/^card-figure-[a-f0-9]{24}\.png$/)
      expect(front).toContain(`images/${md.images[0].name}`)
      expect(md.images[0].data).toEqual(Uint8Array.of(1, 2))
    } else expect(md.images).toEqual([])
    const zip = await JSZip.loadAsync(await renderDocx(plan))
    const xml = await zip.file('word/document.xml')!.async('string')
    const firstCell = xml.slice(xml.indexOf('Identify the functional group.'), xml.indexOf('</w:tc>', xml.indexOf('Identify the functional group.')))
    expect(firstCell).toContain('80%, 60%')
    expect(firstCell).not.toMatch(/hydroxyl|CCO/i)
    expect(xml).toContain('Hydroxyl')
  })
})
