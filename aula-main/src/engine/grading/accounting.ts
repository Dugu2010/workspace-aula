// Corrección de los tipos contables: asientos del diario (`entries`) y cuadrículas (balance de comprobación, balance de
// situación, estado de resultados). Un esquema de corrección de verdad: línea a línea / celda a celda, con el lado (debe o
// haber) y el importe comprobados por separado, para poder decir «esa cuenta va al haber» en vez de «está mal».
import type { EntriesAnswer, GridAnswer, GridRow, JournalEntry } from '@shared/schema'
import { L } from './messages'
import { readTolerantNumber, tolerantNumberText } from './tolerant-number'
import { answerInputIsEmpty, feedbackLine, invalidGrade, makeGrade, type AnswerInput, type FeedbackLine, type GradeLang, type GradeResult } from './types'

/** Cuenta comparable: sin mayúsculas, tildes ni puntuación («Caja (principal)» = «caja principal») y sin el «To» del
 *  asiento ni el «A/c»/«Account» del final («To Cash A/c» = «Insurance Account» = «cash»/«insurance»). */
export function normalizeAccount(s: string): string {
  const words = s
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}&]+/gu, ' ')
    .trim()
    .replace(/\s+/g, ' ')
  return words
    .replace(/^to\s+/, '')
    .replace(/\s+a\s?c$/, '')
    .replace(/\s+(?:account|acc|ac)$/, '')
    .trim()
}

/** Importe como número: lee «₹1,25,000», «125000/-», «1.234,56». */
export function amountOf(text: string): number | undefined {
  return readTolerantNumber(text)
}

const fmt = (n: number): string => tolerantNumberText(String(n)) ?? String(n)

const sideName = (side: 'debit' | 'credit', lang?: GradeLang): string => (side === 'debit' ? L(lang, 'Debe', 'Debit') : L(lang, 'Haber', 'Credit'))

/** ¿Los dos importes son el mismo (o no se pueden leer: entonces cuentan como iguales por el texto)? */
function sameAmount(a: string, b: string, absTol: number): boolean {
  const x = amountOf(a)
  const y = amountOf(b)
  if (x === undefined || y === undefined) return normalizeAccount(a) === normalizeAccount(b)
  return Math.abs(x - y) <= Math.max(absTol, 1e-9)
}

interface ExpectedLine { entry: number; account: string; side: 'debit' | 'credit'; amount: string }

const linesOf = (entries: readonly JournalEntry[]): ExpectedLine[] =>
  entries.flatMap((e, i) => e.lines.map((l) => ({ entry: i, account: l.account, side: l.side, amount: l.amount })))

/** ¿Cuadra el asiento? (suma del debe = suma del haber, con los importes que se puedan leer). */
export function entryBalances(entry: JournalEntry, absTol = 0.01): boolean {
  let debit = 0
  let credit = 0
  for (const l of entry.lines) {
    const v = amountOf(l.amount)
    if (v === undefined) continue
    if (l.side === 'debit') debit += v
    else credit += v
  }
  return Math.abs(debit - credit) <= Math.max(absTol, 1e-9)
}

/**
 * Corrige los asientos: cada línea de la clave se busca entre las del estudiante (misma cuenta, mismo importe y mismo lado).
 * El crédito es la fracción de líneas correctas; las que van al lado contrario se dicen tal cual.
 */
export function gradeEntries(a: EntriesAnswer, input: Extract<AnswerInput, { kind: 'entries' }>, lang?: GradeLang): GradeResult {
  if (answerInputIsEmpty(input)) return invalidGrade(L(lang, 'Escribe al menos una línea del asiento.', 'Write at least one entry line.'))
  const expected = linesOf(a.entries)
  if (!expected.length) return invalidGrade(L(lang, 'Este ejercicio no tiene asientos que corregir.', 'This exercise has no entries to mark.'))
  const student = input.lines.map((l) => ({ entry: 0, ...l }))
  const used = new Set<number>()
  const parts: GradeResult[] = []
  const feedback: FeedbackLine[] = []
  let correct = 0

  for (const want of expected) {
    const account = normalizeAccount(want.account)
    // 1) la misma línea (cuenta, lado e importe)  2) la misma cuenta y importe, con el lado cambiado  3) la misma cuenta
    const exact = student.findIndex((s, i) => !used.has(i) && normalizeAccount(s.account) === account && s.side === want.side && sameAmount(s.amount, want.amount, a.absTol))
    const flipped = exact < 0
      ? student.findIndex((s, i) => !used.has(i) && normalizeAccount(s.account) === account && s.side !== want.side && sameAmount(s.amount, want.amount, a.absTol))
      : -1
    const vague = exact < 0 && flipped < 0 ? student.findIndex((s, i) => !used.has(i) && normalizeAccount(s.account) === account) : -1
    if (exact >= 0) {
      used.add(exact)
      correct += 1
      parts.push(makeGrade('correct', 1))
      continue
    }
    if (flipped >= 0) {
      used.add(flipped)
      parts.push(makeGrade('incorrect', 0, { feedback: [feedbackLine('explanation', L(lang, `«${want.account}» va al ${sideName(want.side, lang)}.`, `“${want.account}” goes on the ${sideName(want.side, lang)} side.`))] }))
      feedback.push(feedbackLine('explanation', L(lang, `«${want.account}» va al ${sideName(want.side, lang)}${want.amount.trim() ? ` (${want.amount})` : ''}.`, `“${want.account}” goes on the ${sideName(want.side, lang)} side${want.amount.trim() ? ` (${want.amount})` : ''}.`)))
      continue
    }
    if (vague >= 0) {
      used.add(vague)
      parts.push(makeGrade('incorrect', 0))
      feedback.push(feedbackLine('hint', L(lang, `«${want.account}» está, pero el importe no es ${want.amount}.`, `“${want.account}” is there, but the amount isn’t ${want.amount}.`)))
      continue
    }
    parts.push(makeGrade('incorrect', 0))
    feedback.push(feedbackLine('hint', L(lang, `Falta la línea: «${want.account}» ${sideName(want.side, lang)} ${want.amount}.`, `Missing line: “${want.account}” ${sideName(want.side, lang)} ${want.amount}.`)))
  }

  const extra = student.filter((_, i) => !used.has(i)).filter((s) => normalizeAccount(s.account) !== '' || s.amount.trim() !== '')
  if (extra.length) {
    feedback.push(feedbackLine('info', L(lang, `Sobra${extra.length === 1 ? '' : 'n'} ${extra.length === 1 ? 'una línea' : `${extra.length} líneas`} que no van en el asiento: ${extra.map((s) => `«${s.account}» ${sideName(s.side, lang)} ${s.amount}`).join(', ')}.`,
      `${extra.length === 1 ? 'One line' : `${extra.length} lines`} don’t belong in the entry: ${extra.map((s) => `“${s.account}” ${sideName(s.side, lang)} ${s.amount}`).join(', ')}.`)))
  }
  // el asiento debe cuadrar: se avisa (no quita crédito, el esquema ya lo hace línea a línea)
  if (student.some((l) => l.account.trim() !== '') && !entryBalances({ lines: student }, a.absTol)) {
    feedback.push(feedbackLine('warning', L(lang, 'El asiento no cuadra: el debe y el haber no suman lo mismo.', 'The entry doesn’t balance: debits and credits don’t match.')))
  }

  const credit = Math.min(1, correct / expected.length)
  const status = credit >= 0.999 ? 'correct' : credit > 0 ? 'partial' : 'incorrect'
  return makeGrade(status, credit, { feedback, parts })
}

/** La celda `i` de una fila ('' si no la escribió). */
const cellAt = (cells: readonly string[], i: number): string => cells[i] ?? ''

/** Suma de una columna de la cuadrícula (los importes que se puedan leer). */
function columnSum(rows: readonly GridRow[], column: number): number {
  let sum = 0
  for (const r of rows) {
    const v = amountOf(cellAt(r.cells, column))
    if (v !== undefined) sum += v
  }
  return sum
}

/** Una celda: igual si los dos son números (con tolerancia) o si el texto coincide sin mayúsculas, tildes ni puntuación. */
function sameCell(got: string, want: string, absTol: number): boolean {
  const g = amountOf(got)
  const w = amountOf(want)
  if (g !== undefined && w !== undefined) return Math.abs(g - w) <= Math.max(absTol, 1e-9)
  return normalizeAccount(got) === normalizeAccount(want)
}

/**
 * Corrige una cuadrícula contable: cada fila de la clave se empareja con la del estudiante por su etiqueta (o por su sitio,
 * si el orden importa) y se compara celda a celda. Si la cuadrícula debe cuadrar, se avisa cuando las columnas no suman igual.
 */
export function gradeGrid(a: GridAnswer, input: Extract<AnswerInput, { kind: 'grid' }>, lang?: GradeLang): GradeResult {
  if (answerInputIsEmpty(input)) return invalidGrade(L(lang, 'Rellena al menos una fila de la cuadrícula.', 'Fill in at least one row of the grid.'))
  const rows = input.rows.filter((r) => r.label.trim() !== '' || r.cells.some((c) => c.trim() !== ''))
  if (!rows.length) return invalidGrade(L(lang, 'Rellena al menos una fila de la cuadrícula.', 'Fill in at least one row of the grid.'))
  const width = Math.max(1, a.columns.length)
  const used = new Set<number>()
  const parts: GradeResult[] = []
  const feedback: FeedbackLine[] = []
  let total = 0
  let right = 0

  a.rows.forEach((want, ri) => {
    const label = normalizeAccount(want.label)
    const match = a.ordered
      ? (rows[ri] !== undefined && normalizeAccount(rows[ri].label) === label ? ri : -1)
      : rows.findIndex((r, i) => !used.has(i) && normalizeAccount(r.label) === label)
    const cells = want.cells.slice(0, width)
    total += Math.max(1, cells.length)
    if (match < 0) {
      parts.push(makeGrade('incorrect', 0))
      feedback.push(feedbackLine('hint', L(lang, `Falta la fila «${want.label}».`, `Missing row “${want.label}”.`)))
      return
    }
    used.add(match)
    const got = rows[match]
    const wrong: string[] = []
    let ok = cells.length ? 0 : 1
    cells.forEach((cell, ci) => {
      const value = cellAt(got.cells, ci)
      if (sameCell(value, cell, a.absTol)) ok += 1
      else wrong.push(L(lang, `${a.columns[ci] ?? `columna ${ci + 1}`}: pide «${cell.trim()}» y tienes «${value.trim() || '—'}»`,
        `${a.columns[ci] ?? `column ${ci + 1}`}: expected “${cell.trim()}”, you have “${value.trim() || '—'}”`))
    })
    right += ok
    const credit = cells.length ? ok / cells.length : 1
    parts.push(makeGrade(credit >= 0.999 ? 'correct' : credit > 0 ? 'partial' : 'incorrect', credit, wrong.length ? { feedback: [feedbackLine('explanation', `«${want.label}»: ${wrong.join('; ')}.`)] } : {}))
    if (wrong.length) feedback.push(feedbackLine('explanation', L(lang, `«${want.label}»: ${wrong.join('; ')}.`, `“${want.label}”: ${wrong.join('; ')}.`)))
  })

  const extra = rows.filter((_, i) => !used.has(i)).filter((r) => r.label.trim() !== '')
  if (extra.length) {
    feedback.push(feedbackLine('info', L(lang, `Sobra${extra.length === 1 ? '' : 'n'} ${extra.length === 1 ? 'una fila' : `${extra.length} filas`}: ${extra.map((r) => `«${r.label}»`).join(', ')}.`,
      `${extra.length === 1 ? 'One row' : `${extra.length} rows`} don’t belong: ${extra.map((r) => `“${r.label}”`).join(', ')}.`)))
  }
  if (a.balanced && width >= 2) {
    const left = columnSum(rows, 0)
    const rightSum = columnSum(rows, 1)
    if (Math.abs(left - rightSum) > Math.max(a.absTol, 1e-9)) {
      feedback.push(feedbackLine('warning', L(lang, `No cuadra: la primera columna suma ${fmt(left)} y la segunda ${fmt(rightSum)}.`,
        `It doesn’t balance: the first column adds up to ${fmt(left)} and the second to ${fmt(rightSum)}.`)))
    }
  }

  const credit = total > 0 ? Math.min(1, right / total) : 0
  const status = credit >= 0.999 ? 'correct' : credit > 0 ? 'partial' : 'incorrect'
  return makeGrade(status, credit, { feedback, parts })
}
