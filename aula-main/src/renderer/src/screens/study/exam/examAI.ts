// La IA en el simulacro: corrige las respuestas abiertas al entregar (una a una, con `study.gradeOpen`, la misma corrección
// con rúbrica que en la práctica) y pide el análisis del examen entregado (`study.examDebrief`). Sin IA, las abiertas se
// entregan marcadas como «sin corregir»: no suman ni restan en la nota.
import type { Exercise } from '@shared/schema'
import type { ExamAIGrade, ExamDebriefResult } from '@shared/ipc/study'
import { api } from '@renderer/lib/api'
import type { AnswerInput } from '@renderer/exercises'
import { gradeOpenWithAI } from '../ai'

const invoke = api.invoke as unknown as (m: string, a?: unknown) => Promise<unknown>

/** Lo que escribió en una respuesta abierta (vacío si no contestó o la entrada no es de texto). */
export function openAnswerText(input: AnswerInput | undefined): string {
  return input?.kind === 'text' ? input.text.trim() : ''
}

/** Las respuestas abiertas que la IA puede corregir (las que el estudiante contestó). */
export function openItemsToGrade(ids: readonly string[], inputs: Readonly<Record<string, AnswerInput>>): string[] {
  return ids.filter((id) => openAnswerText(inputs[id]) !== '')
}

/**
 * Corrige con IA, en orden, las respuestas abiertas contestadas. Devuelve la corrección de cada una; las que la IA no pudo
 * corregir llegan con `skipped: true` (la interfaz decide si entregar sin ellas o reintentar). `onProgress(done, total)`.
 */
export async function gradeExamOpenAnswers(
  packId: string,
  exercises: Readonly<Record<string, Exercise>>,
  inputs: Readonly<Record<string, AnswerInput>>,
  ids: readonly string[],
  onProgress: (done: number, total: number) => void
): Promise<Record<string, ExamAIGrade>> {
  const out: Record<string, ExamAIGrade> = {}
  const total = ids.length
  let done = 0
  for (const id of ids) {
    const exercise = exercises[id]
    const text = openAnswerText(inputs[id])
    // en blanco: no hay nada que corregir (la corrección automática ya la deja en 0)
    if (!exercise || text === '') { done += 1; onProgress(done, total); continue }
    const result = await gradeOpenWithAI(packId, exercise, text)
    out[id] = result ? { credit: result.credit, feedback: result.feedback } : { credit: 0, skipped: true }
    done += 1
    onProgress(done, total)
  }
  return out
}

/** El análisis del simulacro que escribe Aula (lanza el error de Aula si no hay IA o no pudo). */
export async function askExamDebrief(packId: string, examId: string): Promise<ExamDebriefResult> {
  return (await invoke('study.examDebrief', { packId, examId })) as ExamDebriefResult
}
