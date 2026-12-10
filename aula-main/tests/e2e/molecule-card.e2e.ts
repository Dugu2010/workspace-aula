import { expect, test } from 'playwright/test'
import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { go, homeWithDemoCourse, launch } from './helpers'

const pack = 'exam-2-math112'
const skill = 'reference-angles'

function courseWithFigures(lesson: unknown[], cards: unknown[]): string {
  const home = homeWithDemoCourse(), folder = join(home, 'Packs', pack)
  for (const name of readdirSync(join(folder, 'skills'))) {
    const file = join(folder, 'skills', name), data = JSON.parse(readFileSync(file, 'utf8'))
    data.cards = data.id === skill ? cards : []
    if (data.id === skill) data.lesson = lesson
    writeFileSync(file, JSON.stringify(data))
  }
  const progressFile = join(folder, 'progress.json'), progress = JSON.parse(readFileSync(progressFile, 'utf8'))
  writeFileSync(progressFile, JSON.stringify({ ...progress, settings: { ...progress.settings, lessonMode: 'reading' } }))
  return home
}

test('shows the same molecule in a lesson, labeled diagram, flashcard and printed course; the front withholds the answer', async () => {
  test.setTimeout(90_000)
  const sample = JSON.parse(readFileSync(resolve(__dirname, '../../docs/examples/functional-group-card.json'), 'utf8'))
  sample.figure.alt = 'This deliberately gives away the hydroxyl group.'
  sample.figure.drawing.items[0].name = 'Private author note'
  const home = courseWithFigures([
    { type: 'drawing', id: 'molecule-lesson', title: 'Two-carbon chain', ...sample.figure.drawing },
    { type: 'labeled', id: 'molecule-labeled', title: 'The terminal group', alt: 'Chain terminating in O–H', labels: 'numbers', practice: true, drawing: sample.figure.drawing, parts: sample.figure.parts }
  ], [sample])
  const { app, page } = await launch({ home })
  try {
    await go(page, { name: 'study', id: pack, mode: 'learn', skill })
    for (const kind of ['drawing', 'labeled']) {
      const block = page.locator(`[data-block="${kind}"]`).first()
      await expect(block.getByText('O', { exact: true })).toBeVisible()
      await expect(block.getByText('H', { exact: true })).toBeVisible()
      await expect(block.locator('svg path[d^="M"]').first()).toBeAttached()
    }
    await go(page, { name: 'study', id: pack, mode: 'cards', skill })
    const front = page.getByRole('button', { name: 'Question', exact: true })
    await expect(front).toHaveAccessibleDescription(/Which functional group/)
    await expect(front).not.toHaveAccessibleDescription(/hydroxyl|CCO|private author/i)
    const image = front.getByRole('img', { name: /80%.*62%/ })
    await expect(image).toBeVisible()
    await expect(image.getByText('O', { exact: true })).toBeVisible()
    expect(await image.locator('svg').count()).toBeGreaterThanOrEqual(2)
    await expect(image.locator('[data-ask-label]')).toHaveCount(0)
    expect(await front.ariaSnapshot()).not.toMatch(/hydroxyl|private author|CCO/i)
    await front.press('Enter')
    await expect(page.getByRole('button', { name: 'Answer', exact: true })).toHaveAccessibleDescription(/hydroxyl group/i)

    // Observe the actual hidden Chromium page at the instant Aula hands it to printToPDF.
    await app.evaluate(({ app: electron }) => {
      electron.on('browser-window-created', (_event, window) => {
        const print = window.webContents.printToPDF.bind(window.webContents)
        window.webContents.printToPDF = async (settings) => {
          const probe = await window.webContents.executeJavaScript(`(() => {
            const front = document.querySelector('.pd-card:not(.pd-back)'), back = document.querySelector('.pd-card.pd-back')
            return { front: front?.textContent, image: front?.querySelector('[role="img"]')?.getAttribute('aria-label'), paths: front?.querySelectorAll('svg path').length, back: back?.textContent }
          })()`)
          Object.assign(electron, { moleculePrintProbe: probe })
          return print(settings)
        }
      })
    })
    const saved = await page.evaluate(async (id) => {
      const client = (globalThis as unknown as { aula: { invoke(m: string, a: unknown): Promise<{ ok: boolean }> } }).aula
      return await client.invoke('documents.save', { request: { kind: 'flashcards', courseID: id, format: 'pdf' }, target: 'course' })
    }, pack)
    expect(saved.ok).toBe(true)
    const print = await app.evaluate(({ app: electron }) => (electron as unknown as { moleculePrintProbe: { front: string; image: string; paths: number; back: string } }).moleculePrintProbe)
    expect(print.front).toContain('Which functional group')
    expect(print.image).toMatch(/80%.*62%/)
    expect(print.front + print.image).not.toMatch(/hydroxyl|CCO|private author/i)
    expect(print.paths).toBeGreaterThanOrEqual(3)
    expect(print.back).toMatch(/hydroxyl group/i)
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true })
  }
})

test('opposite tetrahedral bonds survive the lesson drawing, exported PNGs and the review card', async () => {
  test.setTimeout(90_000)
  const pair = ['N[C@@H](C)C(=O)O', 'N[C@H](C)C(=O)O'].map(smiles =>
    ({ width: 280, height: 130, items: [{ kind: 'molecule', smiles, x: 32, y: 25, w: 220, h: 76 }] }))
  const home = courseWithFigures(pair.map((drawing, i) => ({ type: 'drawing', id: `structure-${i}`, title: 'Tetrahedral projection', ...drawing })), [{
    id: 'direction', front: 'Which direction does the marked bond point?', back: 'Toward the viewer.', figure: {
      drawing: pair[0], alt: 'A tetrahedral centre with a solid wedge.', target: 'st', parts: [{ id: 'st', name: 'Toward the viewer', x: 0.43, y: 0.47, r: 0.05 }]
    }
  }])
  const { app, page } = await launch({ home })
  try {
    await go(page, { name: 'study', id: pack, mode: 'learn', skill })
    const blocks = page.locator('[data-block="drawing"]')
    await expect(blocks).toHaveCount(2)
    const files = []
    for (let i = 0; i < 2; i++) {
      const block = blocks.nth(i)
      const wedge = i === 0 ? /^M[\d. -]+L[\d. -]+L[\d. -]+Z$/ : /^M[^Z]+( M[^Z]+){5}$/
      await expect.poll(() => block.getByRole('img').locator('svg path').evaluateAll((paths, pattern) =>
        paths.filter(p => new RegExp(pattern).test(p.getAttribute('d') ?? '')).length, wedge.source)).toBe(1)
      const file = join(home, `tetrahedral-${i}.png`)
      await app.evaluate(({ dialog }, filePath) => {
        dialog.showSaveDialog = (async () => ({ canceled: false, filePath })) as typeof dialog.showSaveDialog
      }, file)
      await block.getByRole('button', { name: /Export figure/ }).click()
      await page.getByRole('menuitem', { name: /^Save PNG/ }).click()
      await expect.poll(() => existsSync(file), { timeout: 30_000 }).toBe(true)
      files.push(file)
    }
    const pixels = await app.evaluate(({ nativeImage }, paths) => {
      const [a, b] = paths.map(p => nativeImage.createFromPath(p))
      const first = a.toBitmap(), second = b.toBitmap()
      let changed = 0
      for (let i = 0; i < first.length; i += 4) if (Math.abs(first[i] - second[i]) > 24) changed++
      return { first: a.getSize(), second: b.getSize(), changed }
    }, files)
    expect(pixels.first).toEqual(pixels.second)
    expect(pixels.first.width).toBeGreaterThan(100)
    expect(pixels.changed).toBeGreaterThan(20)
    await go(page, { name: 'study', id: pack, mode: 'cards', skill })
    const front = page.getByRole('button', { name: 'Question', exact: true })
    await expect(front.getByRole('img')).toHaveAccessibleName(/tetrahedral centre/i)
    await expect(front).not.toHaveAccessibleDescription(/toward the viewer|\[C@@H\]/i)
    const cardPaths = await front.getByRole('img').locator('svg path').evaluateAll(paths => paths.map(p => p.getAttribute('d')))
    expect(cardPaths.filter(d => d && /^M[\d. -]+L[\d. -]+L[\d. -]+Z$/.test(d))).toHaveLength(1)
    await front.press('Enter')
    await expect(page.getByRole('button', { name: 'Answer', exact: true })).toHaveAccessibleDescription(/toward the viewer/i)
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true })
  }
})

test('an unprojectable molecule withholds authored answers from exercises, the tutor and exam print, then reveals the explanation', async () => {
  test.setTimeout(90_000)
  const hidden = 'Private stereochemical explanation'
  const drawing = { width: 260, height: 130, title: hidden, caption: hidden, steps: [{ title: hidden, md: hidden }],
    items: [{ kind: 'molecule', smiles: 'F[C@](F)(Cl)Br', x: 15, y: 15, w: 220, h: 90, name: hidden }, { kind: 'text', x: 20, y: 90, text: hidden }] }
  const parts = [{ id: 'group', name: hidden, x: 0.6, y: 0.5 }]
  const blocks = [{ id: 'bad-drawing', type: 'drawing', ...drawing },
    { id: 'bad-labeled', type: 'labeled', title: hidden, caption: hidden, alt: hidden, asset: 'photo.png', parts,
      layers: [{ id: 'overlay', name: hidden, items: drawing.items }] }]
  const home = courseWithFigures([], [{ id: 'bad-card', front: 'Explain this projection.', back: hidden, figure: { drawing, target: 'group', parts, alt: hidden } }])
  const skills = join(home, 'Packs', pack, 'skills')
  for (const name of readdirSync(skills)) {
    const file = join(skills, name), data = JSON.parse(readFileSync(file, 'utf8'))
    for (const exercise of data.exercises ?? []) {
      exercise.prompt = [{ id: 'intro', type: 'text', md: 'Study the two projections.' }, ...blocks]
      exercise.solution = [{ id: 'answer', type: 'text', md: hidden }]
    }
    data.templates = []
    writeFileSync(file, JSON.stringify(data))
  }
  const { app, page } = await launch({ home })
  try {
    await go(page, { name: 'study', id: pack, mode: 'practice' })
    for (const kind of ['drawing', 'labeled']) {
      const figure = page.locator(`[data-block="${kind}"]`).first()
      await expect(figure.getByText("This molecule couldn't be drawn")).toBeVisible()
      await expect(figure.getByRole('button')).toHaveCount(0)
      await expect(figure.locator('[data-ask-layer], [data-ask-overlay], [data-ask-label]')).toHaveCount(0)
      expect(await figure.innerHTML()).not.toContain(hidden)
    }
    await page.getByRole('button', { name: /^I don’t know/ }).click()
    await expect(page.getByText(hidden, { exact: true }).first()).toBeVisible()

    await go(page, { name: 'study', id: pack, mode: 'cards', skill })
    const front = page.getByRole('button', { name: 'Question', exact: true })
    await expect(front.getByText("This molecule couldn't be drawn")).toBeVisible()
    await expect(front).not.toHaveAccessibleDescription(/Private stereochemical explanation/)
    await front.press('Enter')
    await expect(page.getByRole('button', { name: 'Answer', exact: true })).toHaveAccessibleDescription(/Private stereochemical explanation/)

    await app.evaluate(({ app: electron }) => {
      electron.on('browser-window-created', (_event, window) => {
        const print = window.webContents.printToPDF.bind(window.webContents)
        window.webContents.printToPDF = async (settings) => {
          const exams = await window.webContents.executeJavaScript(`Array.from(document.querySelectorAll('.pd-q'), q => q.innerText)`)
          Object.assign(electron, { moleculeExamQuestions: exams })
          return print(settings)
        }
      })
    })
    const saved = await page.evaluate(async courseID => {
      const client = (globalThis as unknown as { aula: { invoke(m: string, a: unknown): Promise<{ ok: boolean }> } }).aula
      return client.invoke('documents.save', { request: { kind: 'exam', courseID, format: 'pdf', style: { questionCount: 3 } }, target: 'course' })
    }, pack)
    expect(saved.ok).toBe(true)
    const questions = await app.evaluate(({ app: electron }) => (electron as unknown as { moleculeExamQuestions: string[] }).moleculeExamQuestions)
    expect(questions.length).toBeGreaterThan(0)
    for (const question of questions) {
      expect(question.split("This molecule couldn't be drawn")).toHaveLength(3)
      expect(question).not.toContain(hidden)
    }
  } finally {
    await app.close()
    rmSync(home, { recursive: true, force: true })
  }
})
