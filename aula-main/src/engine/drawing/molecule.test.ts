import { cardFigurePromptAlt } from '@engine/content/cardFigurePrompt'
import { describe, expect, it } from 'vitest'
import { decodeBlock, decodeDrawItem, decodeFlashcard, encodeBlock, encodeFlashcard, type DrawItem } from '@shared/schema'
import { ContentValidator } from '../content/validator'
import { parseStructure } from '../chem/smiles'
import { depictStructure } from '../chem/structure-depict'
import { layoutStructure } from '../chem/structure-layout'
import { drawItemShape } from './shapes'
import { drawingMolecule } from './molecule'

const item: DrawItem = { kind: 'molecule', smiles: 'CCO', x: 5, y: 12, w: 200, h: 90 }
const drawing = { width: 240, height: 140, items: [item] }
const part = { id: 'end', name: 'Hydroxyl', aliases: ['alcohol group'], x: 0.8, y: 0.6 }
const figure = { alt: 'Two carbon atoms leading to O–H.', parts: [part], target: 'end', drawing }

describe('molecules inside course figures', () => {
  it.each(['CCO', 'benzene', 'C#N', '[13CH3][NH3+]', 'F/C=C/F', 'F/C=C\\F'])('uses the same clipped bonds, aromatic circles and atom glyphs for %s', (smiles) => {
    const { molecule } = parseStructure(smiles)
    const reference = depictStructure(molecule, layoutStructure(molecule), { style: 'skeletal' })
    const shape = drawItemShape({ ...item, smiles })
    expect(shape.paths).toHaveLength(reference.bonds.flatMap(b => b.segments).length + reference.circles.length)
    expect(shape.labels.map(l => l.text)).toEqual(reference.labels.flatMap(l => l.parts.map(p => p.text)))
    expect(shape.paths.every(p => p.crisp && !/NaN|Infinity/.test(p.d))).toBe(true)
    expect(shape.around!.w / shape.around!.h).toBeCloseTo(reference.bounds.w / reference.bounds.h)
    expect(shape.around!.x).toBeGreaterThanOrEqual(item.x! - 1e-8)
    expect(shape.around!.w).toBeLessThanOrEqual(item.w! + 1e-8)
    expect(shape.around!.h).toBeLessThanOrEqual(item.h! + 1e-8)
  })
  it('draws opposite wedges for opposite tetrahedral configurations and leaves the SMILES intact in a course', () => {
    const pair = ['N[C@@H](C)C(=O)O', 'N[C@H](C)C(=O)O']
    const shapes = pair.map(smiles => drawItemShape({ ...item, smiles }))
    const solids = shapes.map(s => s.heads.filter(p => /^M.+L.+L.+Z$/.test(p.d)).length)
    const hashes = shapes.map(s => s.paths.filter(p => (p.d.match(/M/g) ?? []).length === 6).length)
    expect(solids.sort()).toEqual([0, 1])
    expect(hashes.sort()).toEqual([0, 1])
    for (const smiles of pair) {
      expect(drawingMolecule(smiles).depiction?.unresolvedStereo).toEqual([])
      expect(decodeDrawItem({ ...item, smiles })?.smiles).toBe(smiles)
    }
    expect(drawItemShape({ ...item, smiles: 'F[C@](F)(Cl)Br' }).labels.map(label => label.text)).toEqual(['?'])
  })
  it('preserves the input in drawings, labeled figures and cards without changing old lines', () => {
    for (const raw of [{ id: 'd', type: 'drawing', ...drawing }, { id: 'l', type: 'labeled', ...figure }]) {
      const block = decodeBlock(raw)!
      expect(decodeBlock(encodeBlock(block))).toEqual(block)
      expect(JSON.stringify(encodeBlock(block))).toContain('"smiles":"CCO"')
    }
    const card = decodeFlashcard({ id: 'c', figure, front: 'Identify.' })!
    expect(decodeFlashcard(encodeFlashcard(card))).toEqual(card)
    expect(card.back).toContain('Hydroxyl')
    expect(decodeDrawItem({ kind: 'molecule', x1: 0, y1: 3, x2: 4, y2: 2 })?.kind).toBe('line')
    expect(decodeDrawItem({ kind: 'line', smiles: 'CCO' })?.smiles).toBeUndefined()
  })
  it.each(['', 'C1CC', 'Not a library entry', 'F[C@](F)(Cl)Br', 'C.C', 'CCO>>CO', 'C'.repeat(501)])('reports an unsupported source on the card without inventing geometry: %s', (smiles) => {
    expect(drawingMolecule(smiles).error).toBeTruthy()
    const invalid = { ...item, smiles }
    expect(drawItemShape(invalid).paths).toEqual([])
    const card = decodeFlashcard({ id: 'c', figure: { ...figure, drawing: { ...drawing, items: [invalid] } }, front: 'Identify.' })!
    expect(new ContentValidator().checkCard(card, 'card')).toContainEqual(expect.objectContaining({ path: 'card.figure.drawing.items[0].smiles', severity: 'error' }))
  })
  it('keeps authored descriptions unless they name the answer, its alias or structure source', () => {
    expect(cardFigurePromptAlt(figure)).toBe(figure.alt)
    expect(cardFigurePromptAlt({ ...figure, alt: 'The S enantiomer', drawing: { ...drawing, items: [{ ...item, smiles: 'F[C@](F)(Cl)Br' }] } })).toBe('')
    for (const alt of ['Highlighted hydroxyl.', 'Alcohol group', 'A molécula CCO']) expect(cardFigurePromptAlt({ ...figure, alt })).toBe('')
  })
})
