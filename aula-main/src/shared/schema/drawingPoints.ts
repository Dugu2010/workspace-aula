// Point references only target dots. A mark can appear before its points in the file.
import type { DrawItem } from './common'
import { angleSweep } from './drawing'

type Point = [number, number]
export type DrawingPoint = { index: number; position: Point }
export type PointMarkers = Map<number, DrawingPoint[]>

export function drawingPointMarkers(items: readonly DrawItem[]): PointMarkers {
  const marks: PointMarkers = new Map()
  if (!items.some(item => item.pointRefs)) return marks
  const visible = items.slice(0, 500)
  const points = new Map<string, DrawingPoint>()
  const seen = new Set<string>()
  for (const [index, item] of visible.entries()) {
    if (!item.id) continue
    const x = item.cx ?? item.x, y = item.cy ?? item.y
    if (!seen.has(item.id) && item.kind === 'dot' && x !== undefined && y !== undefined && Math.abs(x) <= 1e5 && Math.abs(y) <= 1e5) {
      points.set(item.id, { index, position: [x, y] })
    } else {
      points.delete(item.id)
    }
    seen.add(item.id)
  }
  for (const [index, item] of visible.entries()) {
    const refs = item.pointRefs
    if (!refs || item.motion || (item.kind !== 'measure' && item.kind !== 'angle')) continue
    if (refs.length !== (item.kind === 'angle' ? 3 : 2) || new Set(refs).size !== refs.length) continue
    const targets = refs.map(id => points.get(id))
    if (targets.every((target): target is DrawingPoint => !!target)) marks.set(index, targets)
  }
  return marks
}

/** A guided step may reveal a mark only after all the points it measures. */
export function pointMarkerStages(items: DrawItem[], markers: PointMarkers): DrawItem[] {
  let result = items
  for (const [i, targets] of markers) {
    const stage = Math.max(...targets.map(p => items[p.index].stage ?? 0))
    if (stage <= (items[i].stage ?? 0)) continue
    if (result === items) result = items.slice()
    result[i] = { ...items[i], stage }
  }
  return result
}

/** Coordinates also serve as a still geometry when an older reader opens a saved drawing. */
export function pointMarkerItem(item: DrawItem, points: Point[]): DrawItem {
  const [a, b] = points
  if (item.kind === 'angle') {
    const c = points[2]
    const value = Math.abs(angleSweep(a, b, c).sweep)
    return { ...item, points, label: item.showValue ? Math.round(value * 100) / 100 + '°' : item.label }
  }
  const value = Math.hypot(b[0] - a[0], b[1] - a[1])
  return { ...item, x1: a[0], y1: a[1], x2: b[0], y2: b[1], label: item.showValue ? String(Math.round(value * 100) / 100) : item.label }
}
