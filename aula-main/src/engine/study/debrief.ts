// El análisis de un simulacro ya corregido: la parte pura (datos del examen → preguntas para la IA, lectura de su respuesta y
// enlace de cada punto flojo con la habilidad del curso). La llamada a la IA vive en el proceso principal
// (src/main/services/study/exam-coach.ts). El informe del motor dice QUÉ se perdió; esto dice POR QUÉ y qué hacer.
import { isJSONObject, type JSONObject, type JSONValue } from '@engine/base/json'
import { repairParse } from '@engine/base/jsonRepair'
import { CourseLanguages } from '@engine/base/language'
import type { ExamResult, Exercise, ItemID, Pack, Skill } from '@shared/schema'
import { L } from '@engine/grading/messages'
import type { DebriefDraft, StudyLang } from './types'

/** Los datos del simulacro que la IA necesita, ya recortados (nada de repartir el curso entero en la petición). */
export interface DebriefInput {
  pack: Pack
  skills: readonly Skill[]
  result: ExamResult
  /** El ejercicio de cada pregunta (por id del elemento del simulacro). */
  exercises: Readonly<Record<string, Exercise>>
  /** Tiempo activo del simulacro, en segundos. */
  durationSeconds: number
  lang?: StudyLang
}

const trunc = (s: string, max: number): string => (s.length <= max ? s : `${s.slice(0, max - 1)}…`)

/** El texto de un enunciado (markdown y fórmulas; las figuras cuentan como su tipo). */
function promptText(e: Exercise): string {
  const parts: string[] = []
  for (const b of e.prompt) {
    if (b.type === 'text') parts.push(b.md)
    else if (b.type === 'math') parts.push(`$$${b.tex}$$`)
    else if (b.type === 'callout') parts.push((b.title ? `**${b.title}** ` : '') + b.md)
    else if (b.type === 'table') parts.push(b.rows.map((r) => r.join(' | ')).join('\n'))
  }
  return trunc(parts.join('\n').replace(/\n{2,}/g, '\n').trim(), 600)
}

/** La respuesta del ejercicio como texto para la IA (la del estudiante ya la pone el intento). */
function answerText(ex: Exercise): string {
  const a = ex.answer
  switch (a.kind) {
    case 'choice': return a.options.filter((o) => o.correct).map((o) => o.md).join('; ')
    case 'truefalse': return a.value ? 'true' : 'false'
    case 'numeric': return a.value
    case 'expression': case 'equation': case 'interval': return a.expected
    case 'set': return a.expected.join(', ')
    case 'point': return a.expected.join(', ')
    case 'short': return a.accepted.join(' / ')
    case 'ordering': return a.items.join(' → ')
    case 'matching': return a.pairs.map((p) => `${p.left} → ${p.right}`).join('; ')
    case 'open': return a.modelAnswer || '(no model answer)'
    case 'chem': return a.expected
    default: return ''
  }
}

/** «Nota» del simulacro, en porcentaje entero. */
const pct = (x: number): number => Math.round(Math.min(1, Math.max(0, x)) * 100)

export function debriefSystem(language: string): string {
  const lang = CourseLanguages.find(language)?.englishName ?? language
  return `You are a study coach inside a study app. A student has just submitted a mock exam; you get the score, the per-topic results and the questions they missed with their own answers.
Write a short, honest debrief that helps them do better on the real exam.
- Ground every claim in the data you were given. If the data doesn't show what went wrong in a question (for example, a blank answer), say what it most likely means instead of inventing a detail.
- Be concrete: name the misconception, the habit or the step that failed, not "study more".
- Do not re-grade the exam or restate the whole score table; the student can already see it.
- No emojis, no headings, no markdown emphasis. You may use $…$ for maths.
- Write every text in ${lang}, addressing the student as "you".
- "skills" must be exact topic titles from the topic list you were given (copy them, don't translate them).
Reply with ONLY a JSON object, no other text:
{"summary":"2 to 3 sentences on how the exam went and what decided the score","gaps":[{"skill":"<topic title>","why":"what failed in that topic","action":"one specific thing to do before the exam"}],"plan":["<next step 1>","<next step 2>","<next step 3>"]}`
}

export function debriefPrompt(input: DebriefInput): string {
  const { pack, result } = input
  const total = result.totalPoints > 0 ? result.totalPoints : 0
  const percent = total > 0 ? pct(result.scorePoints / total) : 0
  const pass = pack.blueprint?.passPercent
  const lines: string[] = []
  lines.push(`## Course\n${pack.title}${pack.subject ? ` (${pack.subject})` : ''}`)
  const examName = pack.exam?.title ? ` (${pack.exam.title})` : ''
  const verdict = pass !== undefined ? `, pass mark ${pct(pass)}%` : ''
  lines.push(`## Exam${examName}\nScore: ${percent}% (${Math.round(result.scorePoints * 10) / 10} of ${Math.round(total * 10) / 10} points${verdict})`)
  lines.push(`Time used: ${Math.round(input.durationSeconds / 60)} min`)

  const titleOf = (id: ItemID): string => pack.skills.find((s) => s.id === id)?.title ?? input.skills.find((s) => s.id === id)?.title ?? id
  const bySkill = new Map<ItemID, { points: number; total: number; items: number; wrong: number }>()
  for (const it of result.items) {
    const s = bySkill.get(it.skill) ?? { points: 0, total: 0, items: 0, wrong: 0 }
    s.points += it.points * it.credit
    s.total += it.points
    s.items += 1
    if (it.credit < 0.999) s.wrong += 1
    bySkill.set(it.skill, s)
  }
  if (bySkill.size) {
    lines.push('## Topics\n' + [...bySkill.entries()]
      .map(([id, s]) => `- ${titleOf(id)}: ${s.total > 0 ? pct(s.points / s.total) : 0}% (${s.items - s.wrong} of ${s.items} right)`)
      .join('\n'))
  }

  const missed = result.items.filter((it) => it.credit < 0.999)
  if (missed.length) {
    const blocks = missed.slice(0, 12).map((it, i) => {
      const ex = input.exercises[it.exerciseID]
      if (!ex) return undefined
      const got = it.credit > 0 ? `partly right (${pct(it.credit)}% of the points)` : 'wrong or blank'
      return `${i + 1}. [${titleOf(it.skill)}] ${promptText(ex)}\n   Correct: ${trunc(answerText(ex), 300)}\n   Result: ${got}`
    }).filter((x): x is string => x !== undefined)
    if (blocks.length) lines.push(`## Missed questions\n${blocks.join('\n')}`)
  }
  lines.push(`## Topics (exact titles to use in "skill")\n${pack.skills.map((s) => `- ${s.title}`).join('\n')}`)
  return lines.join('\n\n')
}

const field = (o: JSONValue | undefined, k: string): JSONValue | undefined => (isJSONObject(o) ? o[k] : undefined)
const text = (v: JSONValue | undefined, max: number): string => (typeof v === 'string' ? trunc(v.trim(), max) : '')

/** La habilidad del curso con ese nombre (título igual, sin mayúsculas ni acentos; si no, el id). */
function skillFor(pack: Pack, name: string): ItemID | undefined {
  const norm = (s: string): string => s.normalize('NFKD').replace(/\p{M}+/gu, '').toLowerCase().replace(/\s+/g, ' ').trim()
  const wanted = norm(name)
  if (!wanted) return undefined
  const exact = pack.skills.find((s) => norm(s.title) === wanted) ?? pack.skills.find((s) => s.id === name)
  if (exact) return exact.id
  const partial = pack.skills.find((s) => { const t = norm(s.title); return t.includes(wanted) || wanted.includes(t) })
  return partial?.id
}

/** Lee la respuesta de la IA (JSON aunque venga con texto alrededor) y la ajusta a las habilidades del curso. undefined si no vale. */
export function parseDebrief(raw: string | JSONValue, pack: Pack): DebriefDraft | undefined {
  let parsed: JSONValue | undefined
  if (typeof raw === 'string') {
    const start = raw.indexOf('{')
    if (start < 0) return undefined
    try { parsed = repairParse(raw.slice(start)) } catch { return undefined }
  } else parsed = raw
  if (!isJSONObject(parsed)) return undefined
  const obj: JSONObject = parsed
  const summary = text(obj.summary, 900)
  if (!summary) return undefined
  const gaps: DebriefDraft['gaps'] = []
  for (const g of (Array.isArray(obj.gaps) ? obj.gaps : []).slice(0, 5)) {
    const title = text(field(g, 'skill'), 160) || text(field(g, 'title'), 160)
    const why = text(field(g, 'why'), 500)
    const action = text(field(g, 'action'), 500)
    if (!title && !why) continue
    const skillId = skillFor(pack, title)
    gaps.push({ ...(skillId ? { skillId } : {}), title: title || (skillId ? pack.skills.find((s) => s.id === skillId)?.title ?? '' : ''), why, action })
  }
  const plan = (Array.isArray(obj.plan) ? obj.plan : [])
    .map((p) => text(p, 400))
    .filter((p) => p !== '')
    .slice(0, 6)
  if (!gaps.length && !plan.length) return undefined
  return { summary, gaps, plan }
}

/** Avisos cuando no hay datos para un buen análisis (pocas preguntas corregidas): mejor decirlo que inventar. */
export function debriefCaveat(input: DebriefInput): string | undefined {
  const graded = input.result.items.length
  if (graded < 3) {
    return L(input.lang, 'El simulacro tenía muy pocas preguntas: tómalo como una muestra, no como un diagnóstico.',
      'The mock exam had very few questions: treat it as a sample, not a diagnosis.')
  }
  if (!input.result.items.some((it) => it.credit < 0.999)) {
    return L(input.lang, 'No fallaste ninguna pregunta: el análisis se centrará en consolidar lo que ya sabes.',
      'You didn’t miss any question: the analysis will focus on consolidating what you already know.')
  }
  return undefined
}
