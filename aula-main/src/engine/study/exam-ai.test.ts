// Simulacros con respuestas abiertas: entran cuando hay IA (las corrige al entregar), su corrección se suma a la nota y
// las que no se pudieron corregir se quedan fuera sin castigar.
import { describe, expect, it } from 'vitest'
import { emptyProgress, makeExercise, makePack, makeSkill, makeSkillRef, type Answer, type Exercise, type Skill } from '@shared/schema'
import { Input } from '@engine/grading'
import { ExamBuilder } from './exam'
import { applyExamAIGrades, buildExam, examAIItems, examExercises, gradeExam } from './index'

const NOW = new Date(1_900_000_000_000)

const tf: Answer = { kind: 'truefalse', value: true, explainWhy: false }
const open: Answer = { kind: 'open', modelAnswer: 'El ángulo agudo con el eje x.', rubric: [{ text: 'Dice «agudo»', points: 1 }, { text: 'Lo mide con el eje x', points: 1 }] }

function ex(id: string, answer: Answer): Exercise {
  return makeExercise({ id, skill: 's', level: 2, prompt: [{ id: `${id}-p`, type: 'text', md: `¿${id}?` }], answer })
}

function bank(): { pack: ReturnType<typeof makePack>; skills: Record<string, Skill> } {
  const pack = makePack({ id: 'p', title: 'P', skills: [makeSkillRef({ id: 's', title: 'S' })] })
  const skills = { s: makeSkill({ id: 's', title: 'S', exercises: [ex('t1', tf), ex('t2', tf), ex('o1', open), ex('o2', open)] }) }
  return { pack, skills }
}

describe('respuestas abiertas en el simulacro', () => {
  it('sin IA no entran (y se avisa); con IA entran y se marcan para corregir', () => {
    const { pack, skills } = bank()
    const off = buildExam(pack, skills, emptyProgress(), { now: NOW, seed: 3 })!
    const offIds = off.run.items.map((i) => i.exerciseID)
    expect(offIds).not.toContain('o1')
    expect(off.leftOut).toBe(2)
    expect(off.aiItems).toBeUndefined()
    expect(off.leftOutNotice).toBeTruthy()

    const on = buildExam(pack, skills, emptyProgress(), { now: NOW, seed: 3, includeOpen: true })!
    const onIds = on.run.items.map((i) => i.exerciseID)
    expect(onIds).toContain('o1')
    expect(onIds).toContain('o2')
    expect(on.leftOut).toBe(0)
    expect(on.aiItems?.sort()).toEqual(['o1', 'o2'])
  })

  it('la corrección automática deja las abiertas en 0; la de la IA las sube y recuenta la nota', () => {
    const { pack, skills } = bank()
    const plan = buildExam(pack, skills, emptyProgress(), { now: NOW, seed: 3, includeOpen: true })!
    const exercises = examExercises(plan.run, skills)
    const inputs = { t1: Input.bool(true), t2: Input.bool(true), o1: Input.text('agudo, medido desde el eje x'), o2: Input.text('no sé') }
    const graded = gradeExam(plan.run, exercises, inputs, NOW, { activeSeconds: 120 })
    expect(graded.grades.o1.credit).toBe(0)
    expect(examAIItems(plan.run, exercises).sort()).toEqual(['o1', 'o2'])

    const after = applyExamAIGrades(graded, {
      o1: { credit: 1, feedback: [{ kind: 'praise', markdown: 'Bien argumentado.' }] },
      o2: { credit: 0, feedback: [{ kind: 'hint', markdown: 'Te faltó decir el eje.' }] }
    })
    expect(after.grades.o1.status).toBe('correct')
    expect(after.grades.o1.credit).toBe(1)
    expect(after.grades.o1.feedback.map((f) => f.markdown)).toContain('Bien argumentado.')
    expect(after.grades.o1.needsReview).toBe(false)
    expect(after.result.scorePoints).toBeGreaterThan(graded.result.scorePoints)
    expect(after.result.totalPoints).toBe(graded.result.totalPoints)
    // el crédito de la pregunta, sumado al de las demás, es la nota
    const points = after.result.items.reduce((s, it) => s + it.points * it.credit, 0)
    expect(after.result.scorePoints).toBeCloseTo(points, 9)
  })

  it('una nota a medias de la IA cuenta como parcial', () => {
    const { pack, skills } = bank()
    const plan = buildExam(pack, skills, emptyProgress(), { now: NOW, seed: 5, includeOpen: true })!
    const exercises = examExercises(plan.run, skills)
    const id = plan.aiItems![0]
    const graded = gradeExam(plan.run, exercises, { [id]: Input.text('agudo') }, NOW)
    const after = applyExamAIGrades(graded, { [id]: { credit: 0.5 } })
    expect(after.grades[id].status).toBe('partial')
    expect(after.grades[id].credit).toBeCloseTo(0.5, 9)
  })

  it('un simulacro sin abiertas no cambia con la corrección de la IA', () => {
    const { pack, skills } = bank()
    const plan = buildExam(pack, skills, emptyProgress(), { now: NOW, seed: 7 })!
    const exercises = examExercises(plan.run, skills)
    const graded = gradeExam(plan.run, exercises, { t1: Input.bool(true) }, NOW)
    expect(examAIItems(plan.run, exercises)).toEqual([])
    const after = applyExamAIGrades(graded, {})
    expect(after.result.scorePoints).toBe(graded.result.scorePoints)
    expect(after.grades).toEqual(graded.grades)
  })

  it('las cortas «con IA» siguen fuera aunque la IA corrija las abiertas', () => {
    const pack = makePack({ id: 'p', title: 'P', skills: [makeSkillRef({ id: 's', title: 'S' })] })
    const shortAI: Answer = { kind: 'short', accepted: ['osmosis'], keywords: [], typoTolerance: true, aiGrade: true }
    const skills = { s: makeSkill({ id: 's', title: 'S', exercises: [ex('t1', tf), ex('s1', shortAI), ex('o1', open)] }) }
    const plan = buildExam(pack, skills, emptyProgress(), { now: NOW, seed: 2, includeOpen: true })!
    expect(plan.run.items.map((i) => i.exerciseID)).not.toContain('s1')
    expect(plan.aiItems).toEqual(['o1'])
    expect(plan.leftOut).toBe(1)
    expect(ExamBuilder.aiGradable(shortAI)).toBe(false)
  })
})
