// Contabilidad: asientos del diario y cuadrículas (balance de comprobación / balance). Se corrige línea a línea y celda a
// celda, con el lado y el importe por separado y la lectura tolerante de importes (₹1,25,000, 125000/-).
import { describe, expect, it } from 'vitest'
import { decodeExercise, encodeExercise, makeExercise, type Answer, type Exercise } from '@shared/schema'
import { grade } from './grader'
import { correctAnswerMarkdown } from './describe'
import { Input } from './types'
import { entryBalances, normalizeAccount } from './accounting'

const entries: Answer = {
  kind: 'entries', absTol: 0.01, ordered: false,
  entries: [
    { lines: [{ account: 'Banco', side: 'debit', amount: '1,25,000' }, { account: 'Capital', side: 'credit', amount: '₹1,25,000' }] },
    { lines: [{ account: 'Compras', side: 'debit', amount: '40,000' }, { account: 'Acreedores', side: 'credit', amount: '40,000' }] }
  ]
}

const ex = (answer: Answer, id = 'e1'): Exercise => makeExercise({ id, skill: 's', prompt: [{ id: 'p', type: 'text', md: 'Pasa al diario.' }], answer })

describe('asientos del diario', () => {
  it('el asiento perfecto vale 1, aunque escriba la moneda y los separadores indios', () => {
    const r = grade(ex(entries), Input.entries([
      { account: 'banco', side: 'debit', amount: '125000' },
      { account: 'Capital', side: 'credit', amount: '1,25,000' },
      { account: 'COMPRAS', side: 'debit', amount: '40000' },
      { account: 'Acreedores', side: 'credit', amount: '40,000' }
    ]))
    expect(r.status).toBe('correct')
    expect(r.credit).toBe(1)
    expect(r.parts).toHaveLength(4)
  })

  it('el lado equivocado se dice con su cuenta y da ese punto por perdido', () => {
    const r = grade(ex(entries), Input.entries([
      { account: 'Banco', side: 'credit', amount: '1,25,000' },
      { account: 'Capital', side: 'credit', amount: '1,25,000' },
      { account: 'Compras', side: 'debit', amount: '40,000' },
      { account: 'Acreedores', side: 'credit', amount: '40,000' }
    ]))
    expect(r.status).toBe('partial')
    expect(r.credit).toBeCloseTo(0.75, 9)
    expect(r.feedback.map((f) => f.markdown).join(' ')).toContain('«Banco» va al Debe')
  })

  it('una línea que falta se nombra; una que sobra también', () => {
    const r = grade(ex(entries), Input.entries([
      { account: 'Banco', side: 'debit', amount: '1,25,000' },
      { account: 'Capital', side: 'credit', amount: '1,25,000' },
      { account: 'Compras', side: 'debit', amount: '40,000' },
      { account: 'Caja', side: 'credit', amount: '5,000' }
    ]))
    expect(r.credit).toBeCloseTo(0.75, 9)
    const text = r.feedback.map((f) => f.markdown).join(' ')
    expect(text).toContain('Falta la línea: «Acreedores»')
    expect(text).toContain('Sobra')
  })

  it('importe distinto en la cuenta correcta: ni la línea ni el asiento cuadran', () => {
    const r = grade(ex(entries), Input.entries([
      { account: 'Banco', side: 'debit', amount: '1,25,500' },
      { account: 'Capital', side: 'credit', amount: '1,25,000' },
      { account: 'Compras', side: 'debit', amount: '40,000' },
      { account: 'Acreedores', side: 'credit', amount: '40,000' }
    ]))
    expect(r.status).toBe('partial')
    const text = r.feedback.map((f) => f.markdown).join(' ')
    expect(text).toContain('el importe no es')
    expect(text).toContain('no cuadra')
  })

  it('en blanco no se corrige (no cuenta como fallo)', () => {
    const r = grade(ex(entries), Input.entries([{ account: '', side: 'debit', amount: '' }]))
    expect(r.status).toBe('invalid')
  })

  it('las tolerancias del ejercicio se respetan', () => {
    const tolerant: Answer = { kind: 'entries', absTol: 1, ordered: false, entries: [{ lines: [{ account: 'Caja', side: 'debit', amount: '100' }, { account: 'Ventas', side: 'credit', amount: '100' }] }] }
    expect(grade(ex(tolerant), Input.entries([{ account: 'Caja', side: 'debit', amount: '100.40' }, { account: 'Ventas', side: 'credit', amount: '100' }])).credit).toBe(1)
  })

  it('la respuesta correcta se enseña por asientos', () => {
    expect(correctAnswerMarkdown(ex(entries), 'es')).toContain('Asiento 1: **Banco** Debe 1,25,000')
  })

  it('el balance de un asiento', () => {
    expect(entryBalances({ lines: [{ account: 'Caja', side: 'debit', amount: '10' }, { account: 'Capital', side: 'credit', amount: '10' }] })).toBe(true)
    expect(entryBalances({ lines: [{ account: 'Caja', side: 'debit', amount: '10' }, { account: 'Capital', side: 'credit', amount: '9' }] })).toBe(false)
    expect(normalizeAccount('  Caja (principal) ')).toBe('caja principal')
  })

  it('«To» del principio y «A/c» del final no cambian la cuenta', () => {
    for (const s of ['To Cash A/c', 'to cash', 'Cash A/c', 'Cash Account', 'CASH']) expect(normalizeAccount(s)).toBe('cash')
    expect(normalizeAccount('To Insurance A/c')).toBe('insurance')
    // el asiento escrito con «To» y sin «A/c» se corrige entero
    const r = grade(ex(entries), Input.entries([
      { account: 'To Banco A/c', side: 'debit', amount: '125000' },
      { account: 'To Capital A/c', side: 'credit', amount: '125000' },
      { account: 'To Compras', side: 'debit', amount: '40000' },
      { account: 'To Acreedores', side: 'credit', amount: '40000' }
    ]))
    expect(r.status).toBe('correct')
  })
})

const grid: Answer = {
  kind: 'grid', columns: ['Debe', 'Haber'], ordered: false, absTol: 0.01, balanced: true,
  rows: [
    { label: 'Caja', cells: ['10,000', ''] },
    { label: 'Banco', cells: ['25,000', ''] },
    { label: 'Capital', cells: ['', '35,000'] }
  ]
}

describe('cuadrículas contables', () => {
  it('el balance de comprobación correcto vale 1 y cuadra', () => {
    const r = grade(ex(grid), Input.grid([
      { label: 'Caja', cells: ['10000', ''] },
      { label: 'Banco', cells: ['₹25,000', ''] },
      { label: 'Capital', cells: ['', '35000'] }
    ]))
    expect(r.status).toBe('correct')
    expect(r.feedback.map((f) => f.markdown).join(' ')).not.toContain('No cuadra')
  })

  it('una celda mal y una fila que falta: crédito parcial y qué pide cada una', () => {
    const r = grade(ex(grid), Input.grid([
      { label: 'Caja', cells: ['10,000', ''] },
      { label: 'Banco', cells: ['', '25,000'] }, // el banco va al debe, no al haber
      { label: 'Capital', cells: ['', '35,000'] }
    ]))
    expect(r.status).toBe('partial')
    expect(r.credit).toBeLessThan(1)
    expect(r.feedback.map((f) => f.markdown).join(' ')).toContain('«Banco»')
  })

  it('avisa cuando las columnas no cuadran', () => {
    const r = grade(ex(grid), Input.grid([
      { label: 'Caja', cells: ['10,000', ''] },
      { label: 'Banco', cells: ['25,000', ''] },
      { label: 'Capital', cells: ['', '30,000'] }
    ]))
    expect(r.feedback.map((f) => f.markdown).join(' ')).toContain('No cuadra')
  })

  it('con orden, las filas se emparejan por su sitio', () => {
    const ordered: Answer = { ...grid, ordered: true }
    const swapped = grade(ex(ordered), Input.grid([
      { label: 'Banco', cells: ['25,000', ''] },
      { label: 'Caja', cells: ['10,000', ''] },
      { label: 'Capital', cells: ['', '35,000'] }
    ]))
    expect(swapped.credit).toBeLessThan(1)
  })
})

describe('leer y escribir los tipos contables', () => {
  it('un ejercicio de asientos sobrevive a encode → decode', () => {
    const original = ex(entries)
    const back = decodeExercise(JSON.parse(JSON.stringify(encodeExercise(original))))!
    expect(back.answer.kind).toBe('entries')
    expect((back.answer as Extract<Answer, { kind: 'entries' }>).entries).toHaveLength(2)
    expect((back.answer as Extract<Answer, { kind: 'entries' }>).entries[0].lines[1]).toEqual({ account: 'Capital', side: 'credit', amount: '₹1,25,000' })
  })

  it('acepta «journal» y un `lines` plano; y «trial balance» para la cuadrícula', () => {
    const journal = decodeExercise({ id: 'j1', answer: { kind: 'journal', lines: [{ account: 'Caja', side: 'dr', amount: '10' }, { account: 'Capital', side: 'CR', amount: '10' }] } })!
    expect(journal.answer.kind).toBe('entries')
    expect((journal.answer as Extract<Answer, { kind: 'entries' }>).entries[0].lines.map((l) => l.side)).toEqual(['debit', 'credit'])

    const tb = decodeExercise({ id: 'g1', answer: { kind: 'trial balance', columns: ['Debe', 'Haber'], rows: [{ label: 'Caja', cells: ['10', ''] }], balanced: true } })!
    expect(tb.answer.kind).toBe('grid')
    expect((tb.answer as Extract<Answer, { kind: 'grid' }>).balanced).toBe(true)
  })
})
