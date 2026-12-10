// Lectura de números escritos «como en el cuaderno» (port de numeric_grader.py de DSir) y su enganche en la corrección.
import { describe, expect, it } from 'vitest'
import { readTolerantNumber, tolerantNumberText } from './tolerant-number'
import { grade } from './grader'
import { makeExercise, type Answer, type Exercise } from '@shared/schema'

describe('readTolerantNumber', () => {
  const cases: Array<[string, number]> = [
    ['125000', 125000],
    ['1,25,000', 125000],            // grupo indio
    ['12,34,567', 1234567],
    ['₹1,25,000', 125000],           // moneda
    ['Rs. 1,25,000/-', 125000],      // «Rs.» y el cierre «/-»
    ['INR 45000', 45000],
    ['125000/-', 125000],
    ['$1,234.50', 1234.5],
    ['€ 12,50', 12.5],               // decimal con coma
    ['1.234.567', 1234567],          // puntos como miles
    ['‑12,500.50', -12500.5],        // signo menos «tipográfico»
    ['costo = 45000', 45000],        // la cuenta: gana el último número
    ['45000 = resultado', 45000],
    ['  3 200  ', 3200]              // espacios de agrupación
  ]
  for (const [text, want] of cases) it(`«${text}» → ${want}`, () => expect(readTolerantNumber(text)).toBeCloseTo(want, 9))

  it('sin número, nada', () => {
    for (const t of ['', '   ', 'no lo sé', 'n/a']) expect(readTolerantNumber(t)).toBeUndefined()
  })

  it('el texto para enseñarlo de vuelta', () => {
    expect(tolerantNumberText('₹1,25,000')).toBe('125000')
    expect(tolerantNumberText('$1,234.5')).toBe('1234.5')
    expect(tolerantNumberText('nada')).toBeUndefined()
  })
})

const numeric = (value: string, more: Partial<Extract<Answer, { kind: 'numeric' }>> = {}): Exercise =>
  makeExercise({
    id: 'n1', skill: 's', prompt: [{ id: 'p', type: 'text', md: '¿Cuánto es el total?' }],
    answer: { kind: 'numeric', value, alternatives: [], absTol: 0, relTol: 0, form: 'any', unitMode: 'optional', angle: 'radians', ...more }
  })

const text = (t: string) => ({ kind: 'text' as const, text: t })

describe('una respuesta numérica con moneda o separadores', () => {
  it('se acepta si es el número de la clave', () => {
    const ex = numeric('125000')
    for (const t of ['₹1,25,000', 'Rs. 1,25,000/-', '125000/-', 'total = 125000', '1,25,000']) expect(grade(ex, text(t)).status, t).toBe('correct')
  })

  it('se enseña cómo se leyó', () => {
    const r = grade(numeric('125000'), text('₹1,25,000'))
    expect(r.echoPlain).toBe('125000')
    expect(r.feedback.map((f) => f.markdown).join(' ')).toContain('125000')
  })

  it('no acepta otro número ni un decimal distinto', () => {
    const ex = numeric('125000')
    expect(grade(ex, text('₹1,25,001')).status).toBe('incorrect')
    expect(grade(ex, text('1,25,000.50')).status).toBe('incorrect')
  })

  it('respeta las tolerancias de la clave', () => {
    expect(grade(numeric('100', { absTol: 0.5 }), text('₹100.30')).status).toBe('correct')
    expect(grade(numeric('100', { absTol: 0.1 }), text('₹100.30')).status).toBe('incorrect')
  })

  it('con unidad obligatoria no se toca la forma', () => {
    const ex = numeric('5', { unit: 'kg', unitMode: 'required' })
    expect(grade(ex, text('5 kg')).status).toBe('correct')
    // con la moneda pegada, el corrector estricto no sabe leer la unidad: no se intenta adivinar
    expect(grade(ex, text('₹5 kg')).status).toBe('invalid')
  })
})
