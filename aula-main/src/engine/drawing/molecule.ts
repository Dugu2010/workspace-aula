// An embedded molecule is a view of the same ChemKit depiction used by the structure block.
import { parseStructure, SMILES_MAX_LENGTH } from '../chem/smiles'
import { selectStructureDepiction, type Depiction, type Segment } from '../chem/structure-depict'
import { wedgePath } from '../chem/tetrahedral'
import type { Block } from '@shared/schema/blocks'
import type { DrawItem } from '@shared/schema/common'
import { circlePath, fmt } from './geometry'
import type { DrawShape } from './shapes'

type Result = { depiction: Depiction; error?: undefined } | { depiction?: undefined; error: string }
const recent = new Map<string, Result>()

export function drawingMolecule(input?: string): Result {
  const source = input?.trim()
  if (!source || source.length > SMILES_MAX_LENGTH) return { error: `Use one SMILES string or library name (1–${SMILES_MAX_LENGTH} characters).` }
  const hit = recent.get(source)
  if (hit) return hit
  let result: Result
  try {
    const { molecule, species } = parseStructure(source)
    if (species || molecule.source.includes('.')) result = { error: 'Use a single connected molecule. Use a structure block for a reaction or mixture.' }
    else {
      const selected = selectStructureDepiction(molecule, 'skeletal')
      result = selected ? { depiction: selected.depiction } : { error: 'The marked stereochemistry has no verified projection. Use a verified figure or a structure block to show the original notation.' }
    }
  } catch (error) {
    result = { error: error instanceof Error ? error.message : 'Invalid molecule.' }
  }
  if (recent.size >= 64) recent.delete(recent.keys().next().value!)
  recent.set(source, result)
  return result
}

/** Discard descriptive metadata for a question whose chemical clue cannot be drawn. */
export function hasUnavailableMolecule(items: readonly DrawItem[]): boolean {
  return items.some(it => it.kind === 'molecule' && !drawingMolecule(it.smiles).depiction)
}

export function unavailableMoleculeFigure(block: Block): boolean {
  if (block.type === 'drawing') return hasUnavailableMolecule(block.items)
  if (block.type !== 'labeled') return false
  // Vector layers can also sit on a photograph or a page, independently of the base drawing.
  return (!!block.drawing && !block.asset && hasUnavailableMolecule(block.drawing.items))
    || block.layers.some(layer => hasUnavailableMolecule(layer.items))
}

export function moleculeShape(item: DrawItem): DrawShape {
  const shape: DrawShape = { paths: [], heads: [], labels: [], outline: [], closed: false }
  const { x, y, w, h } = item
  if (x === undefined || y === undefined || w === undefined || h === undefined ||
    ![x, y, w, h].every(n => Number.isFinite(n) && Math.abs(n) <= 1e5) || w <= 0 || h <= 0) return shape
  const { depiction } = drawingMolecule(item.smiles)
  if (!depiction) {
    // A shared course may bypass author validation; do not substitute a flat structure or expose a card answer.
    shape.labels.push({ x: x + w / 2, y: y + h / 2, text: '?', size: Math.min(w, h) / 3, canvasSize: true, anchor: 'center' })
    return shape
  }
  const b = depiction.bounds
  const scale = Math.min(w / b.w, h / b.h)
  const cx = x + w / 2, cy = y + h / 2
  const tx = (n: number) => cx + (n - b.x - b.w / 2) * scale
  const ty = (n: number) => cy + (n - b.y - b.h / 2) * scale
  const pen = { stroke: item.stroke, width: 1.6 * scale, dashed: false, crisp: true }
  for (const bond of depiction.bonds) {
    const segments: Segment[] = bond.segments.map(([x1, y1, x2, y2]) => [tx(x1), ty(y1), tx(x2), ty(y2)])
    if (bond.wedge) {
      const d = wedgePath({ ...bond, segments }, depiction.bondPx * scale)
      if (bond.wedge.kind === 'solid') shape.heads.push({ d, color: item.stroke })
      else shape.paths.push({ ...pen, width: 1.2 * scale, d })
    } else for (const [x1, y1, x2, y2] of segments) {
      shape.paths.push({ ...pen, d: `M${fmt(x1)} ${fmt(y1)}L${fmt(x2)} ${fmt(y2)}` })
    }
  }
  for (const circle of depiction.circles) shape.paths.push({ ...pen, d: circlePath(tx(circle.cx), ty(circle.cy), circle.r * scale) })
  for (const label of depiction.labels) for (const part of label.parts) {
    // Drawing labels are vertically centred; ChemKit positions glyphs on the alphabetic baseline.
    shape.labels.push({ x: tx(part.x), y: ty(part.y - 0.34 * part.size), text: part.text, size: part.size * scale, canvasSize: true, anchor: 'left', color: item.stroke })
  }
  shape.center = [cx, cy]
  shape.around = { x: tx(b.x), y: ty(b.y), w: b.w * scale, h: b.h * scale }
  if (item.label) shape.auto = { text: item.label.slice(0, 500), size: Math.min(64, Math.max(6, item.size ?? 13)) }
  return shape
}
