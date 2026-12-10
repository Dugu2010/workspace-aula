// Plan hasta el examen: reparte TODO el temario entre hoy y la víspera, día a día, con los minutos que el estudiante tiene
// al día. Es el plan de verdad cuando la fecha ya está puesta: qué tema cada día, cuánto, y si no cabe, cuánto habría que
// subir. Determinista: el mismo temario y la misma fecha dan el mismo calendario.
//
// Reglas: los días de descanso no se tocan; los últimos `finalReviewDays` se reservan a repaso y simulacro; cada día guarda
// `reviewShare` de sus minutos para practicar lo ya visto; y el temario se ordena por prerrequisitos y por puntos que aporta
// por minuto, de modo que lo que más pesa en el examen se estudia antes.
import { daysBetween, localTimeZone, startOfDay } from '@engine/calendar/time'
import { L } from '@engine/grading/messages'
import type { GradeLang } from '@engine/grading'

export interface ScheduleSkill {
  id: string
  title: string
  /** Puntos en el examen (o peso relativo). */
  weight: number
  /** Lo que ya domina, 0…1. */
  mastery: number
  /** Minutos para estudiarla entera (lección + práctica). */
  estimatedMinutes: number
  /** Conviene dominar estos antes (los desconocidos se ignoran). */
  prerequisites?: readonly string[]
  /** `false`: todavía se está escribiendo; cuenta para el temario pero no se propone hasta que esté. */
  available?: boolean
}

export interface ScheduleInput {
  now: Date
  examDate: Date
  skills: readonly ScheduleSkill[]
  /** Minutos de estudio al día. */
  minutesPerDay: number
  /** Días de descanso (0 = domingo … 6 = sábado). */
  restDays?: readonly number[]
  /** Días finales reservados a repaso y simulacro (por defecto 3). */
  finalReviewDays?: number
  /** Fracción del día que se guarda para practicar lo ya visto (0…1; por defecto 0,3). */
  reviewShare?: number
  /** Idioma de las frases del plan. */
  lang?: GradeLang
  timeZone?: string
}

export type ScheduleKind = 'learn' | 'practice' | 'review' | 'mock' | 'rest'

export interface ScheduleItem {
  skillId: string | null
  title: string
  minutes: number
  kind: ScheduleKind
}

export interface ScheduleDay {
  /** AAAA-MM-DD (local). */
  date: string
  /** 0 = domingo. */
  weekday: number
  minutes: number
  rest: boolean
  items: ScheduleItem[]
  /** Temario cubierto al acabar el día, 0…1. */
  coverage: number
}

export interface ScheduleSummary {
  examDate: string
  days: ScheduleDay[]
  /** Días de estudio que hay (sin descansos y sin los de repaso final). */
  studyDays: number
  /** Minutos de temario que quedan por delante. */
  requiredMinutes: number
  /** Minutos que caben hasta el examen. */
  capacityMinutes: number
  feasible: boolean
  /** Lo que no cabe (0 si cabe). */
  shortfallMinutes: number
  /** Minutos al día que harían falta para que cupiera. */
  minutesPerDayNeeded: number
  /** Una frase con lo que hay que hacer (o lo que sobra). */
  message: string
}

const DAY = 86_400_000

/** Fecha local «AAAA-MM-DD». */
const dayKey = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const clamp01 = (x: number): number => (Number.isFinite(x) ? Math.min(1, Math.max(0, x)) : 0)

/**
 * Reparte el temario. Cada tema necesita `estimatedMinutes × (1 − dominio)` minutos de aprender más un tercio de eso de
 * práctica; lo que ya está dominado no ocupa sitio. El resultado trae cada día con sus temas y si el temario cabe.
 */
export function buildSchedule(input: ScheduleInput): ScheduleSummary {
  const tz = input.timeZone ?? localTimeZone()
  const lang = input.lang
  const start = startOfDay(input.now, tz)
  const exam = startOfDay(input.examDate, tz)
  const daysUntil = Math.max(0, daysBetween(start, exam, tz))
  const rest = new Set(input.restDays ?? [])
  const reviewShare = clamp01(input.reviewShare ?? 0.3)
  const finalDays = Math.max(0, Math.min(input.finalReviewDays ?? 3, Math.max(0, daysUntil - 1)))
  const perDay = Math.max(5, Math.min(720, input.minutesPerDay))

  // el trabajo que queda de cada tema
  const work = input.skills
    .map((s) => {
      const learn = Math.max(0, s.estimatedMinutes) * (1 - clamp01(s.mastery))
      const practice = (Math.max(0, s.estimatedMinutes) * (1 - clamp01(s.mastery))) / 3
      return { ...s, learn, practice, left: learn + practice }
    })
    .filter((s) => s.left > 0.5)
  const total = work.reduce((n, s) => n + s.left, 0)

  // calendario: de hoy a la víspera, sin los descansos
  const days: ScheduleDay[] = []
  const studySlots: number[] = []
  for (let i = 0; i < daysUntil; i++) {
    const day = new Date(start.getTime() + i * DAY)
    const weekday = day.getDay()
    const isRest = rest.has(weekday)
    days.push({ date: dayKey(day), weekday, minutes: 0, rest: isRest, items: [], coverage: 0 })
    if (!isRest) studySlots.push(i)
  }
  // los últimos días de estudio se reservan a repaso y simulacro
  const finalSlots = new Set(studySlots.slice(-finalDays))

  // orden: primero lo que no depende de nada, luego lo que más aporta por minuto
  const done = new Set(input.skills.filter((s) => clamp01(s.mastery) >= 0.99).map((s) => s.id))
  const queue = [...work].sort((a, b) => {
    const ready = (s: ScheduleSkill): number => (s.prerequisites ?? []).every((p) => done.has(p) || !input.skills.some((x) => x.id === p)) ? 0 : 1
    return ready(a) - ready(b) || b.weight / Math.max(1, b.left) - a.weight / Math.max(1, a.left) || a.id.localeCompare(b.id)
  })

  let left = total
  let coverageSoFar = total > 0 ? 0 : 1
  let remaining = queue.map((s) => ({ ...s }))
  for (const i of studySlots) {
    const day = days[i]
    if (finalSlots.has(i)) {
      // repaso final: simulacro y repaso general (lo que quepa, sin tocar temas nuevos)
      day.minutes = perDay
      day.items = [
        { skillId: null, title: L(lang, 'Simulacro del examen', 'Full mock exam'), minutes: Math.round(perDay * 0.6), kind: 'mock' },
        { skillId: null, title: L(lang, 'Repaso de errores y tarjetas', 'Review mistakes and cards'), minutes: perDay - Math.round(perDay * 0.6), kind: 'review' }
      ]
      coverageSoFar = total > 0 ? 1 - left / total : 1
      day.coverage = coverageSoFar
      continue
    }
    if (left <= 0.5) {
      // ya está todo el temario estudiado: los días que quedan son libres (y los de repaso final, aparte)
      day.coverage = 1
      continue
    }
    let budget = perDay
    const items: ScheduleItem[] = []
    // práctica de lo ya visto: una parte del día
    const reviewMinutes = remaining.length < queue.length ? Math.round(perDay * reviewShare) : 0
    if (reviewMinutes > 0) {
      items.push({ skillId: null, title: L(lang, 'Practicar lo aprendido', 'Practise what you’ve learnt'), minutes: reviewMinutes, kind: 'practice' })
      budget -= reviewMinutes
    }
    for (const s of remaining) {
      if (budget < 5) break
      if (s.left <= 0.5) continue
      if (s.available === false) continue
      const take = Math.min(budget, s.left)
      const learn = Math.min(take, s.learn)
      items.push({ skillId: s.id, title: s.title, minutes: Math.max(1, Math.round(learn)), kind: 'learn' })
      if (take > learn + 0.5) items.push({ skillId: s.id, title: s.title, minutes: Math.round(take - learn), kind: 'practice' })
      s.left -= take
      s.learn = Math.max(0, s.learn - take)
      budget -= take
      left -= take
    }
    remaining = remaining.filter((s) => s.left > 0.5)
    day.minutes = perDay - budget
    day.items = items
    coverageSoFar = total > 0 ? 1 - left / total : 1
    day.coverage = coverageSoFar
  }

  for (const day of days) if (day.coverage === 0 && day.items.length === 0) day.coverage = coverageSoFar
  const coverage = total > 0 ? coverageSoFar : 1
  const shortfall = Math.max(0, Math.round(left))
  const contentSlots = studySlots.filter((i) => !finalSlots.has(i)).length
  const capacity = contentSlots * perDay * (1 - (contentSlots < studySlots.length ? reviewShare : 0)) + finalSlots.size * perDay
  const needed = studySlots.length ? Math.ceil(total / Math.max(1, contentSlots)) : Math.ceil(total)
  const feasible = shortfall === 0 && coverage >= 0.999
  const hours = (m: number): string => {
    const h = Math.floor(m / 60)
    const r = Math.round(m % 60)
    return h > 0 ? `${h} h${r ? ` ${r} min` : ''}` : `${r} min`
  }
  const message = daysUntil <= 0
    ? L(lang, 'El examen es hoy (o ya pasó): no hay días que repartir. Repasa lo que más pesa y descansa.', 'The exam is today (or has passed): there are no days to share out. Review what weighs most and rest.')
    : feasible
      ? L(lang, `Cabe entero: ${hours(total)} de temario en ${studySlots.length} días de ${perDay} min, y te sobran ${hours(Math.max(0, capacity - total))} para repasar.`,
        `It all fits: ${hours(total)} of syllabus over ${studySlots.length} days of ${perDay} min, with ${hours(Math.max(0, capacity - total))} to spare for revision.`)
      : L(lang, `No cabe a ${perDay} min al día: faltan ${hours(shortfall)}. Necesitas unos ${needed} min al día (o quitar temario).`,
        `It doesn’t fit at ${perDay} min a day: ${hours(shortfall)} short. You need about ${needed} min a day (or cut some syllabus).`)

  return {
    examDate: dayKey(exam), days, studyDays: studySlots.length, requiredMinutes: Math.round(total), capacityMinutes: Math.round(capacity),
    feasible, shortfallMinutes: shortfall, minutesPerDayNeeded: needed, message
  }
}

/** Lo que hay que estudiar hoy y lo que viene después (para enseñar la semana sin el calendario entero). */
export function scheduleWeek(s: ScheduleSummary, from = 0): ScheduleDay[] {
  return s.days.slice(from, from + 7)
}
