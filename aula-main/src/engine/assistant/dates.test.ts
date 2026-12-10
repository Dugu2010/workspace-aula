import { describe, expect, it } from 'vitest'
import { dateContext, daysUntil, isDateOnly, isoLocal, parseDate } from './dates'

describe('fechas del asistente', () => {
  it('interpreta las fechas sin zona en hora local', () => {
    expect(parseDate('2026-10-19')).toEqual(new Date(2026, 9, 19))
    for (const input of ['2026-10-19 09:00', '2026-10-19T09:00']) {
      expect(parseDate(input)).toEqual(new Date(2026, 9, 19, 9))
    }
  })

  it('respeta el desfase al recibir una zona', () => {
    expect(parseDate('2026-10-19T09:00:00-04:00')?.getTime()).toBe(Date.UTC(2026, 9, 19, 13))
    expect(parseDate('2026-10-19T09:00Z')?.getTime()).toBe(Date.UTC(2026, 9, 19, 9))
    expect(parseDate('2028-02-29T23:30:00-04:00')?.getTime()).toBe(Date.UTC(2028, 2, 1, 3, 30))
  })

  it.each(['2026-02-31', '2026-02-31T09:00Z', '2026-02-29T09:00-04:00', '2026-10-19T24:00', '2026-10-19T24:00Z', '19/10/2026', ''])('rechaza «%s»', (raw) => {
    expect(parseDate(raw)).toBeUndefined()
  })

  it('distingue fechas de horas y conserva el instante al segundo', () => {
    expect(isDateOnly(' 2026-10-19 ')).toBe(true)
    expect(isDateOnly('2026-10-19 09:00')).toBe(false)
    const now = new Date(2026, 9, 19, 9, 15, 37, 820)
    expect(parseDate(isoLocal(now))?.getTime()).toBe(now.getTime() - 820)
  })

  it('cuenta días de calendario aunque cambie la hora', () => {
    expect(daysUntil(new Date(2026, 9, 19, 23, 59), new Date(2026, 9, 19, 0, 1))).toBe(0)
    expect(daysUntil(new Date(2026, 9, 20, 0, 1), new Date(2026, 9, 19, 23, 59))).toBe(1)
    expect(daysUntil(new Date(2026, 9, 18), new Date(2026, 9, 19))).toBe(-1)
    for (const start of [7, 28]) {
      expect(daysUntil(new Date(2026, 2, start + 2, 12), new Date(2026, 2, start, 12))).toBe(2)
    }
  })

  it('sitúa el momento actual y enumera los siete días siguientes', () => {
    const context = dateContext(new Date(2026, 9, 30, 19, 20))
    expect(context).toMatch(/^Now: Friday 2026-10-30 19:20 /)
    expect(context.split(' Next days: ')[1]).toBe([
      'Saturday 2026-10-31', 'Sunday 2026-11-01', 'Monday 2026-11-02', 'Tuesday 2026-11-03',
      'Wednesday 2026-11-04', 'Thursday 2026-11-05', 'Friday 2026-11-06'
    ].join('; ') + '.')
  })
})
