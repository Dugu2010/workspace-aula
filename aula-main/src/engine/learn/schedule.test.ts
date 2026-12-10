// El plan hasta el examen: que todo el temario quepa entre hoy y la víspera, qué toca cada día y cuánto habría que subir si
// no cabe.
import { describe, expect, it } from 'vitest'
import { buildSchedule, type ScheduleSkill } from './schedule'

const TZ = 'Asia/Kolkata'
const NOW = new Date('2026-12-08T09:00:00+05:30')

const skill = (id: string, overrides: Partial<ScheduleSkill> = {}): ScheduleSkill => ({ id, title: `Tema ${id}`, weight: 10, mastery: 0, estimatedMinutes: 120, ...overrides })

describe('plan hasta el examen', () => {
  it('reparte el temario día a día y llega al 100 % antes del examen', () => {
    const s = buildSchedule({
      now: NOW, examDate: new Date('2026-12-28T09:00:00+05:30'), skills: [skill('a'), skill('b'), skill('c'), skill('d')],
      minutesPerDay: 90, finalReviewDays: 2, restDays: [0], timeZone: TZ, lang: 'es'
    })
    expect(s.days.length).toBe(20) // del 8 al 27 (la víspera); el 28 es el examen
    expect(s.feasible).toBe(true)
    expect(s.shortfallMinutes).toBe(0)
    expect(s.days.filter((d) => d.rest).every((d) => d.items.length === 0)).toBe(true)
    expect(s.days[s.days.length - 1].coverage).toBeCloseTo(1, 5)
    // los dos últimos días de estudio son repaso y simulacro
    const tail = s.days.filter((d) => !d.rest).slice(-2)
    expect(tail.every((d) => d.items.some((i) => i.kind === 'mock' || i.kind === 'review'))).toBe(true)
    expect(s.message).toContain('Cabe entero')
  })

  it('con poco tiempo al día dice cuánto falta y qué haría falta', () => {
    const skills = Array.from({ length: 8 }, (_, i) => skill(`s${i}`, { estimatedMinutes: 240 }))
    const s = buildSchedule({ now: NOW, examDate: new Date('2026-12-15T09:00:00+05:30'), skills, minutesPerDay: 30, finalReviewDays: 1, timeZone: TZ, lang: 'en' })
    expect(s.feasible).toBe(false)
    expect(s.shortfallMinutes).toBeGreaterThan(0)
    expect(s.minutesPerDayNeeded).toBeGreaterThan(30)
    expect(s.message).toContain('short')
    expect(s.days.every((d) => d.minutes <= 30)).toBe(true)
  })

  it('lo que ya domina no ocupa sitio', () => {
    const base = { now: NOW, examDate: new Date('2026-12-20T09:00:00+05:30'), minutesPerDay: 60, finalReviewDays: 1, timeZone: TZ }
    const fresh = buildSchedule({ ...base, skills: [skill('a', { estimatedMinutes: 300 })] })
    const known = buildSchedule({ ...base, skills: [skill('a', { estimatedMinutes: 300, mastery: 0.95 })] })
    expect(known.requiredMinutes).toBeLessThan(fresh.requiredMinutes)
    expect(known.feasible).toBe(true)
  })

  it('empieza por lo que más pesa por minuto y respeta los prerrequisitos', () => {
    const s = buildSchedule({
      now: NOW, examDate: new Date('2026-12-24T09:00:00+05:30'), minutesPerDay: 60, finalReviewDays: 1, timeZone: TZ,
      skills: [skill('big', { weight: 40, estimatedMinutes: 120 }), skill('dep', { weight: 5, estimatedMinutes: 30, prerequisites: ['big'] }), skill('small', { weight: 30, estimatedMinutes: 60 })]
    })
    const first = s.days.find((d) => d.items.length > 0)!
    expect(first.items[0].skillId).toBe('small')
    const depDay = s.days.findIndex((d) => d.items.some((i) => i.skillId === 'dep'))
    const bigDay = s.days.findIndex((d) => d.items.some((i) => i.skillId === 'big'))
    expect(depDay).toBeGreaterThanOrEqual(bigDay)
  })

  it('sin días por delante lo dice y no inventa calendario', () => {
    const s = buildSchedule({ now: NOW, examDate: new Date('2026-12-08T18:00:00+05:30'), skills: [skill('a')], minutesPerDay: 60, timeZone: TZ, lang: 'es' })
    expect(s.days).toHaveLength(0)
    expect(s.feasible).toBe(false)
    expect(s.message).toContain('hoy')
  })

  it('respeta los días de descanso al contar la capacidad', () => {
    const withRest = buildSchedule({ now: NOW, examDate: new Date('2026-12-15T09:00:00+05:30'), skills: [skill('a')], minutesPerDay: 60, restDays: [0, 6], finalReviewDays: 0, timeZone: TZ })
    const weekdays = withRest.days.filter((d) => !d.rest).length
    expect(withRest.studyDays).toBe(weekdays)
    expect(withRest.capacityMinutes).toBe(weekdays * 60)
  })
})
