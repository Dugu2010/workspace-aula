import { expect, test } from 'playwright/test'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { go, homeWithDemoCourse, launch, readJSON } from './helpers'

test('the simulation clock, slider and drawing agree about the distance traveled', async () => {
  const home = homeWithDemoCourse()
  const pack = 'exam-2-math112', skill = 'reference-angles'
  const path = join(home, 'Packs', pack)
  const file = join(path, 'skills', skill + '.json')
  const lesson = {
    type: 'simulation', id: 'cart', title: 'Speed and displacement',
    params: [{ name: 'v', label: 'Speed', min: 0, max: 4, step: 1, value: 2, unit: 'm/s' }],
    constants: [{ name: 'scale', value: 20 }], time: { name: 't', label: 'Time', unit: 's', min: '0', max: '3' },
    derived: [{ name: 'd', expr: 'v*t', label: 'Distance traveled', unit: 'm' }],
    scene: { title: 'Car on a straight track', width: 360, height: 125, items: [
      { kind: 'object', object: 'ground', x: 180, y: 92, w: 320 },
      { kind: 'object', object: 'car', id: 'car', name: 'Car', x: 54, y: 79, w: 52, fill: 'blue', motion: { dx: 'scale*d' } }
    ] }
  }
  const data = readJSON<Record<string, unknown>>(file)
  writeFileSync(file, JSON.stringify({ ...data, lesson: [lesson] }))
  const progressFile = join(path, 'progress.json')
  const progress = readJSON<{ settings?: Record<string, unknown> }>(progressFile)
  writeFileSync(progressFile, JSON.stringify({ ...progress, settings: { ...progress.settings, lessonMode: 'reading' } }))
  const { app, page } = await launch({ home })
  try {
    await go(page, { name: 'study', id: pack, mode: 'learn', skill })
    const sim = page.getByRole('region', { name: 'Speed and displacement' })
    const scene = sim.getByRole('img', { name: 'Car on a straight track' })
    const car = scene.locator('[data-ask-part="car"]')
    await expect(car).toHaveCount(1)
    await expect(car).not.toHaveAttribute('transform', /translate/)
    await expect(sim.getByRole('slider')).toHaveCount(2)
    await sim.getByRole('slider', { name: 'Time' }).press('End')
    await expect(car).toHaveAttribute('transform', 'translate(120.00 0.00)')
    await expect(sim.getByRole('button', { name: 'Reset' })).toBeEnabled()
    await sim.getByRole('slider', { name: 'Speed' }).press('End')
    await expect(car).toHaveAttribute('transform', 'translate(240.00 0.00)')
    await expect(sim.getByText('12', { exact: true })).toBeVisible()
    await sim.screenshot({ path: test.info().outputPath('cart-simulation.png') })
    await sim.getByRole('button', { name: 'Reset' }).click()
    await expect(car).not.toHaveAttribute('transform', /translate/)
    await expect(sim.getByRole('slider', { name: 'Time' })).toHaveValue('0')
  } finally { await app.close() }
})
