import { describe, expect, it } from 'vitest'
import { decodeDrawing, encodeDrawing, type DrawItem } from '@shared/schema/common'
import { drawingPointMarkers, pointMarkerStages } from '@shared/schema/drawingPoints'
import { checkDrawing } from '@engine/content/drawing-validation'
import { drawingLayout } from './labels'
import { updatePointMarkers } from './pointMarkers'
import { DEFAULT_SHAPE_CONTEXT } from './shapes'

const items: DrawItem[] = [
  { kind: 'measure', pointRefs: ['a', 'b'], offset: 15, showValue: true },
  { kind: 'angle', pointRefs: ['b', 'a', 'c'], showValue: true },
  { kind: 'dot', id: 'b', x: 160, y: 100 }, { kind: 'dot', id: 'a', cx: 100, cy: 100 },
  { kind: 'dot', id: 'c', cx: 100, cy: 160 }
]
const block = { width: 300, height: 200, items }
const rest = drawingLayout(items, block.width, block.height)
const marks = drawingPointMarkers(items)
const down = { dx: 0, dy: 60, deg: 0, px: 0, py: 0 }

describe('point measurements', () => {
  it('resolves forward references by ID and bakes their rest coordinates when saved', () => {
    expect(rest[0].labels[0].text).toBe('60')
    expect(rest[1].labels[0].text).toBe('90°')
    expect(checkDrawing(block, 'drawing', false).filter(i => i.severity === 'error')).toEqual([])
    const saved = encodeDrawing(block)
    const copy = decodeDrawing(saved)!
    expect(copy.items[0]).toMatchObject({ x1: 100, y1: 100, x2: 160, y2: 100, pointRefs: ['a', 'b'] })
    expect(copy.items[1].points).toEqual([[160,100],[100,100],[100,160]])
    expect(copy.items[0].label).toBeUndefined()
    expect(encodeDrawing(copy)).toEqual(saved)
  })

  it('updates geometry and values without moving unrelated items or mutating rest', () => {
    const shapes = updatePointMarkers(items, marks, rest, [undefined, undefined, down], 300, 200, DEFAULT_SHAPE_CONTEXT)
    expect(shapes[0].labels[0].text).toBe('84.85')
    expect(shapes[1].labels[0].text).toBe('45°')
    expect(shapes[0].paths).not.toEqual(rest[0].paths)
    expect(shapes[2]).toBe(rest[2])
    expect(rest[0].labels[0].text).toBe('60')
    expect(updatePointMarkers(items, marks, rest, [], 300, 200, DEFAULT_SHAPE_CONTEXT)).toBe(rest)
  })

  it('keeps a derived mark out of earlier steps, including when it precedes its points', () => {
    const staged = items.map((it, i) => i === 2 ? { ...it, stage: 3 } : it)
    const effective = pointMarkerStages(staged, drawingPointMarkers(staged))
    expect(effective.map(it => it.stage)).toEqual([3, 3, 3, undefined, undefined])
    expect(staged[0].stage).toBeUndefined()
    expect(pointMarkerStages(items, marks)).toBe(items)
    staged[1] = { ...staged[1], stage: 1 }
    const saved = encodeDrawing({ ...block, items: staged })
    const legacy = (saved.items as Record<string, unknown>[]).map(({ pointRefs: _refs, pointMarkStage: _authoredStage, showValue: _liveValue, ...it }) => it)
    expect(decodeDrawing({ ...block, items: legacy })!.items.map(it => it.stage)).toEqual([3, 3, 3, undefined, undefined])
    const copy = decodeDrawing(saved)!
    expect(copy.items.map(it => it.stage)).toEqual([undefined, 1, 3, undefined, undefined])
    expect(encodeDrawing(copy)).toEqual(saved)
  })

  it('shows zero distance and leaves the angle undefined when an arm disappears', () => {
    const frame = [undefined, undefined, { ...down, dx: -60, dy: 0 }]
    const shapes = updatePointMarkers(items, marks, rest, frame, 300, 200, DEFAULT_SHAPE_CONTEXT)
    expect(shapes[0].labels[0].text).toBe('0')
    expect(shapes[1].paths).toEqual([])
    expect(shapes[1].labels).toEqual([])
  })

  it('preserves symbolic labels, and keeps answers hidden unless a value is requested', () => {
    const symbolic = [{ ...items[0], showValue: false, label: 'd' }, { ...items[1], showValue: undefined }, ...items.slice(2)]
    const result = drawingLayout(symbolic, 300, 200)
    expect(result[0].labels[0].text).toBe('d')
    expect(result[1].labels).toEqual([])
  })

  it('rejects missing, duplicate, non-point and moving marker references', () => {
    for (const first of [
      { ...items[0], pointRefs: ['a', 'missing'] }, { ...items[0], pointRefs: ['b','b'] },
      { ...items[0], pointRefs: ['a','mark'] }, { ...items[0], motion: { dx: 'x' } },
      { ...items[0], pointRefs: ['a', 'b', 'c'] }
    ]) {
      const bad = { ...block, items: [first, { ...items[1], id: 'mark' }, ...items.slice(2)] }
      expect(checkDrawing(bad, 'block', false).some(i => i.path === 'block.items[0].pointRefs' && i.severity === 'error')).toBe(true)
    }
    const malformed = decodeDrawing({ ...block, items: [{ kind: 'measure', x1: 1, y1: 1, x2: 2, y2: 2, pointRefs: 'a,b' }] })!
    expect(checkDrawing(malformed, 'block', false).some(i => i.path === 'block.items[0].pointRefs')).toBe(true)
    expect(drawingPointMarkers([...items, { kind: 'dot', id: 'b', x: 2, y: 3 }]).size).toBe(0)
  })
})
