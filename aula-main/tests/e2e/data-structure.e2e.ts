// Un curso normal con su perfil aislado: índices, extremos, next, identidad para el tutor y PNG del mismo lienzo.
import { expect, test, type Locator } from 'playwright/test'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { go, homeWithDemoCourse, launch } from './helpers'

const course = 'exam-2-math112', skill = 'reference-angles'
function fixture() {
  const home = homeWithDemoCourse(), dir = join(home, 'Packs', course)
  function update(path: string, fields: Record<string, unknown>) {
    const data = JSON.parse(readFileSync(path, 'utf8'))
    writeFileSync(path, JSON.stringify({ ...data, ...fields }))
  }
  writeFileSync(join(home, 'settings.json'), JSON.stringify({ version: 2, onboarded: true, general: { language: 'en', theme: 'light' } }))
  update(join(dir, 'pack.json'), { language: 'en' })
  const progress = join(dir, 'progress.json'), current = JSON.parse(readFileSync(progress, 'utf8'))
  update(progress, { settings: { ...current.settings, lessonMode: 'reading' } })
  const blocks = [
    { kind: 'array', title: 'Sample buffer', nodes: [{ id: 'first', value: 7 }, { id: 'middle', value: 0 }, { id: 'SECRET_SOLUTION', value: 7 }] },
    { kind: 'stack', title: 'Call stack', values: ['main', 'visit'] },
    { kind: 'queue', title: 'Print jobs', values: ['first', 'last'] },
    { kind: 'linked-list', title: 'Equal values, separate nodes', nodes: [{ id: 'p', value: 7 }, { id: 'q', value: 7 }] },
    { kind: 'graph', title: 'Connections', directed: false, nodes: [{ id: 's', value: 'Start' }, { id: 't', value: 'Target' }], edges: [{ from: 's', to: 't', label: '1 km' }] },
    { kind: 'tree', title: 'Empty search tree', nodes: [] }
  ]
  update(join(dir, 'skills', skill + '.json'), { lesson: blocks.map((b, i) => ({ type: 'datastructure', id: 'ds-' + i, ...b })) })
  return home
}

async function orderedPositions(block: Locator, axis: 'x' | 'y', ids: string[]): Promise<number[]> {
  return Promise.all(ids.map(async id => {
    const node = block.locator(`[data-ask-part="${id}"]`)
    await expect(node).toBeVisible()
    return (await node.boundingBox())![axis]
  }))
}

test('Data structures in the study screen retain order, reading alternatives, tutor parts and PNG', async () => {
  const info = test.info()
  const { app, page } = await launch({ home: fixture() })
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  try {
    await page.setViewportSize({ width: 1300, height: 960 })
    await go(page, { name: 'study', id: course, mode: 'learn', skill })
    const blocks = page.locator('[data-block="datastructure"]')
    await expect(blocks).toHaveCount(3)
    const array = blocks.nth(0), stack = blocks.nth(1), queue = blocks.nth(2)
    const x = await orderedPositions(array, 'x', ['n0','n1','n2'])
    expect(x[0]).toBeLessThan(x[1]); expect(x[1]).toBeLessThan(x[2])
    await expect(array.locator('[data-ask-part="n2"]')).toHaveAttribute('data-ask-label', /\[2\].*7/)
    await expect(array.getByRole('button', { name: 'Mark and ask the tutor' })).toBeVisible()
    await array.locator('summary').focus()
    await array.locator('summary').press('Enter')
    await expect(array.locator('details')).toContainText('[1] — 0')
    await array.screenshot({ path: info.outputPath('array-lesson.png'), animations: 'disabled' })
    const out = info.outputPath('array.png')
    await app.evaluate(({ dialog }, path) => { dialog.showSaveDialog = (async () => ({ canceled: false, filePath: path })) as typeof dialog.showSaveDialog }, out)
    await array.getByRole('button', { name: /Export figure/ }).click()
    await page.getByRole('menuitem', { name: /^Save PNG/ }).click()
    await expect.poll(() => existsSync(out)).toBe(true)
    const png = readFileSync(out)
    expect(png.subarray(1, 4).toString()).toBe('PNG')
    expect(png.readUInt32BE(16)).toBeGreaterThan(180)
    const y = await orderedPositions(stack, 'y', ['n1','n0'])
    expect(y[0]).toBeLessThan(y[1])
    await expect(stack.locator('[data-ask-part="n1"]')).toContainText('top')
    await expect(queue.locator('[data-ask-part="n0"]')).toContainText('front')
    await expect(queue.locator('[data-ask-part="n1"]')).toContainText('rear')
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    const list = blocks.nth(0), graph = blocks.nth(1)
    await expect(list).toContainText('Equal values, separate nodes')
    await list.locator('summary').click()
    await expect(list.locator('details')).toContainText('next → q')
    await expect(list.locator('[data-ask-part="n1"]')).toContainText('next = null')
    await graph.locator('summary').click()
    await expect(graph.locator('details')).toContainText('s — t · 1 km')
    await expect(blocks.nth(2)).toContainText('Empty structure')
    await expect(blocks.nth(2).getByRole('button', { name: 'Export figure' })).toHaveCount(0)
    expect(errors).toEqual([])
  } finally { await app.close() }
})

test('Programming structures render in the visual preview', async () => {
  const info = test.info()
  const { app, page } = await launch()
  try {
    await go(page, { name: 'visual-preview' })
    await page.evaluate("document.querySelectorAll('.screen-layer').forEach(layer => layer.style.overflowY = 'auto')")
    const tree = page.getByRole('region', { name: 'Árbol de búsqueda' })
    await tree.scrollIntoViewIfNeeded()
    await expect(tree.locator('[data-ask-part="n0"]')).toContainText('raíz')
    await expect(tree.locator('[data-ask-part="n1"]')).toContainText('2')
    await expect(tree).toBeInViewport()
    await page.evaluate('document.fonts.ready')
    const path = info.outputPath('tree-preview.png')
    await tree.screenshot({ path, animations: 'disabled' })
    const shades = await app.evaluate(({ nativeImage }, path) => {
      const pixels = nativeImage.createFromPath(path).toBitmap(), colors = new Set<number>()
      for (let i = 0; i < pixels.length; i += 16) if (pixels[i + 3] > 128) colors.add(pixels.readUInt32LE(i))
      return colors.size
    }, path)
    expect(shades).toBeGreaterThan(30)
  } finally { await app.close() }
})

test('The tutor receives the index and identity of a marked duplicate value', async () => {
  const { app, page } = await launch({ home: fixture() })
  try {
    await go(page, { name: 'study', id: course, mode: 'learn', skill })
    const array = page.locator('[data-block="datastructure"]').first()
    await array.getByRole('button', { name: 'Mark and ask the tutor' }).click()
    const overlay = array.locator('[data-ask-overlay]')
    await expect(overlay).toBeFocused()
    for (let i = 0; i < 3; i++) await overlay.press('ArrowRight')
    await overlay.press('Enter')
    await expect(array.locator('[data-ask-bar]')).toContainText('[2] · 7')
    await array.getByPlaceholder('What would you like to know about what you marked?').fill('Which index did I mark?')
    await array.getByRole('button', { name: 'Ask the tutor', exact: true }).click()
    const message = page.locator('[data-role="user"]').filter({ hasText: 'Which index did I mark?' }).last()
    await expect(message).toContainText('[2] · 7')
    await expect(message).toContainText('the data structure')
    await expect(message).not.toContainText('SECRET_SOLUTION')
  } finally { await app.close() }
})
