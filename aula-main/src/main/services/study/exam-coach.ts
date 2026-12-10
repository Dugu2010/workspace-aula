// El análisis con IA de un simulacro entregado: la llamada al modelo (el prompt, la lectura de su respuesta y el enlace con
// las habilidades del curso viven en `@engine/study/debrief`). Sin IA lista, error `needs_ai` (la interfaz lo dice).
import type { ExamDebriefResult } from '@shared/ipc/study'
import { debriefCaveat, debriefPrompt, debriefSystem, parseDebrief, type DebriefDraft, type DebriefInput } from '@engine/study'
import type { JSONValue } from '@shared/ai/json'
import { AIError, completeJSON, resolveActiveModel, withAIUse, type ChatModel } from '../ai'
import { AulaError } from '../errors'

const NEEDS_AI_CODES = new Set(['ai_no_provider', 'ai_missing_key', 'ai_no_model', 'ai_unsupported', 'ai_not_installed', 'ai_not_logged_in'])

type ModelResolver = () => Promise<ChatModel>
let resolver: ModelResolver = () => resolveActiveModel()

/** Cambia de dónde sale el modelo (pruebas). */
export function setExamCoachModel(fn: ModelResolver | null): void {
  resolver = fn ?? (() => resolveActiveModel())
}

async function model(): Promise<ChatModel> {
  try {
    return await resolver()
  } catch (err) {
    if (err instanceof AIError && (NEEDS_AI_CODES.has(err.code) || err.kind === 'missingKey' || err.kind === 'notInstalled' || err.kind === 'notLoggedIn')) {
      throw new AulaError('needs_ai', err.message, { cause: err.code })
    }
    if (err instanceof AulaError) throw err
    throw new AulaError('needs_ai', err instanceof Error ? err.message : String(err))
  }
}

/**
 * Escribe el análisis del simulacro: dos o tres frases de diagnóstico, los puntos flojos con qué hacer y un plan corto.
 * Lanza `needs_ai` sin proveedor y `ai_bad_response` si el modelo no devuelve un análisis utilizable.
 */
export async function coachExam(input: DebriefInput, opts: { courseID: string; lang?: 'es' | 'en' } = { courseID: input.pack.id }): Promise<ExamDebriefResult> {
  const m = await model()
  const lang = opts.lang ?? 'es'
  const prompt = debriefPrompt({ ...input, lang })
  const validate = (value: JSONValue) => {
    const draft = parseDebrief(value, input.pack)
    return draft
      ? { ok: true as const, value: draft }
      : { ok: false as const, error: 'Needs "summary" (2-3 sentences), "gaps" (each with "skill" copied from the topic list, "why" and "action") and "plan" (3 short steps).' }
  }
  const ask = (text: string, maxTokens: number) =>
    withAIUse({ purpose: 'grading', courseID: opts.courseID }, () =>
      completeJSON<DebriefDraft>(m, { system: debriefSystem(input.pack.language), prompt: text, temperature: 0.3, maxTokens, timeoutSec: 150, validate }))
  let res: { value: DebriefDraft }
  try {
    res = await ask(prompt, 8000)
  } catch (err) {
    // un modelo que se corta (razonamiento largo) merece un segundo intento más corto, no un error
    if (!(err instanceof AIError) || err.code !== 'badResponse') throw err
    res = await ask(`${prompt}\n\nIMPORTANT: reply with the JSON only, under 120 words in total, no explanation.`, 8000)
  }
  const draft = res.value
  const out: ExamDebriefResult = { summary: draft.summary, gaps: draft.gaps, plan: draft.plan, provider: [m.providerName, m.model].filter((x) => x).join(' · ') }
  const caveat = debriefCaveat({ ...input, lang })
  if (caveat) out.caveat = caveat
  return out
}
