import type { DrawItem } from '@shared/schema/common'
import { pointMarkerItem, type PointMarkers } from '@shared/schema/drawingPoints'
import { placeAutoLabels } from './labels'
import { applyFrame, type ItemFrame } from './motion'
import { drawItemShape, type DrawShape, type ShapeContext } from './shapes'

/** The rigid transforms already move the dots. Rebuild just the marks whose endpoints moved. */
export function updatePointMarkers(items: readonly DrawItem[], markers: PointMarkers, rest: DrawShape[],
  frame: ReadonlyArray<ItemFrame | undefined> | undefined, W: number, H: number, ctx: ShapeContext): DrawShape[] {
  if (!frame || !markers.size) return rest
  const changed = new Set<number>()
  let shapes = rest
  for (const [i, targets] of markers) {
    if (!targets.some(p => frame[p.index])) continue
    if (!changed.size) shapes = rest.slice()
    const points = targets.map(p => applyFrame(p.position, frame[p.index]))
    shapes[i] = drawItemShape(pointMarkerItem(items[i], points), ctx)
    changed.add(i)
  }
  return changed.size ? placeAutoLabels(shapes, W, H, ctx, changed) : rest
}
