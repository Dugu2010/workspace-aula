import { describe, expect, it } from 'vitest'
import { decodeBlock, encodeBlock } from '@shared/schema'
import { drawingShapes, resolveFrame } from '@engine/drawing'
import { ContentValidator } from './validator'
import { ContentNormalizer } from './normalizer'
import { SimulationEngine } from './simulation'

const input = {
  type: 'simulation', id: 'track', params: [{ name: 'v', min: 0, max: 4, value: 2, step: 1 }],
  constants: [{ name: 'scale', value: 20 }],
  time: { name: 't', min: '0', max: '3' },
  derived: [{ name: 'd', expr: 'v*t' }],
  scene: { width: 360, height: 125, title: 'Cart on a track', items: [
    { kind: 'object', object: 'car', id: 'car', x: 54, y: 70, w: 52, motion: { dx: 'scale*d' } }
  ] }
}

function simulation(value: unknown) {
  const block = decodeBlock(value)
  if (block?.type !== 'simulation') throw new Error('Expected a simulation')
  return block
}

const issues = (value: unknown) => ContentValidator.withMath().checkBlock(simulation(value), 'b')

describe('simulation drawing scenes', () => {
  it('keeps a scene when saved, including on a preset with a graph', () => {
    for (const raw of [input, { type: 'simulation', preset: 'spring', scene: input.scene }]) {
      const b = simulation(raw)
      expect(b.scene?.items).toHaveLength(1)
      expect(simulation(encodeBlock(b))).toEqual(b)
    }
    const old = simulation({ type: 'simulation', preset: 'spring' })
    expect(encodeBlock(old)).not.toHaveProperty('scene')
    expect(old.plot.curves.length + old.objects.length).toBeGreaterThan(0)
  })

  it('keeps custom plot labels or shaded regions alongside a preset with a scene', () => {
    const raw = { type: 'simulation', preset: 'spring', scene: input.scene }
    const label = { x: '0', y: '0', tex: 'A' }
    expect(simulation({ ...raw, plot: { labels: [label] } }).plot.labels).toMatchObject([label])
    const region = { upper: '1', lower: '0', from: '0', to: '1' }
    expect(simulation({ ...raw, plot: { regions: [region] } }).plot.regions).toMatchObject([region])
  })

  it('uses the drawing normalizer when a generated lesson nests shape and motion aliases', () => {
    const b = simulation(ContentNormalizer.block({ ...input, scene: { shapes: [
      { type: 'point', cx: 50, cy: 50, move: { dx: 'scale*d' } }
    ] } }))
    expect(b.scene?.items[0]).toMatchObject({ kind: 'dot', motion: { dx: 'scale*d' } })
  })

  it('drives the drawing from the same parameter, clock, constant and derived displacement', () => {
    const b = simulation(input)
    const engine = new SimulationEngine(b)
    const items = b.scene!.items
    const shapes = drawingShapes(items)
    expect(issues(input).filter(i => i.severity === 'error')).toEqual([])
    expect(resolveFrame(items, shapes, engine, engine.environment({ v: 2 }, 0))[0]).toBeUndefined()
    expect(resolveFrame(items, shapes, engine, engine.environment({ v: 4 }, 3))[0]?.dx).toBe(240)
  })

  it('flags unknown motion symbols, empty scenes and conflicting nested controls', () => {
    for (const scene of [
      { ...input.scene, items: [{ ...input.scene.items[0], motion: { dx: 'undeclared' } }] },
      { ...input.scene, items: [] }, { ...input.scene, params: input.params },
      { ...input.scene, time: input.time }, { ...input.scene, steps: [{ md: 'Step' }] }
    ]) {
      expect(issues({ ...input, scene }).some(i => i.severity === 'error' && i.path.startsWith('b.scene'))).toBe(true)
    }
  })
})
