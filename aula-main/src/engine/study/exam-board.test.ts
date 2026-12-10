// Modelo de papel de un tablero (CBSE): secciones de 1/3/4/6 puntos, 3 horas y opción interna («O»). Solo cuenta la opción
// que se contestó, y el intento se apunta a esa pregunta, no a la otra.
import { describe, expect, it } from 'vitest'
import { emptyProgress, makeExercise, makePack, makeSkill, makeSkillRef, type Answer, type Exercise, type Skill } from '@shared/schema'
import { Input } from '@engine/grading'
import { ExamBuilder } from './exam'
import { buildExam, examExercises, examReport, gradeExam, recordExam } from './index'

const NOW = new Date(1_900_000_000_000)
const tf: Answer = { kind: 'truefalse', value: true, explainWhy: false }

function course(): { pack: ReturnType<typeof makePack>; skills: Record<string, Skill> } {
  const refs = Array.from({ length: 4 }, (_, i) => makeSkillRef({ id: `s${i + 1}`, title: `Tema ${i + 1}`, weight: 4 - i }))
  const pack = makePack({ id: 'p', title: 'Contabilidad', language: 'es', skills: refs, exam: { title: 'Examen CBSE', board: 'cbse' } as never })
  const skills: Record<string, Skill> = {}
  for (const r of refs) {
    const exercises: Exercise[] = Array.from({ length: 12 }, (_, i) => makeExercise({
      id: `${r.id}-e${i}`, skill: r.id, level: 1 + (i % 3), prompt: [{ id: `${r.id}-e${i}-p`, type: 'text', md: `¿${r.id} ${i}?` }], answer: tf
    }))
    skills[r.id] = makeSkill({ id: r.id, title: r.title, exercises })
  }
  return { pack, skills }
}

describe('el papel CBSE', () => {
  it('arma cuatro secciones de 1, 3, 4 y 6 puntos, 3 horas y 33 % para aprobar', () => {
    const { pack } = course()
    const bp = ExamBuilder.blueprint(pack)
    expect(bp.sections.map((s) => s.pointsEach)).toEqual([1, 3, 4, 6])
    expect(bp.sections.map((s) => s.count)).toEqual([20, 6, 4, 4])
    expect(bp.durationMinutes).toBe(180)
    expect(bp.passPercent).toBeCloseTo(0.33, 5)
    expect(bp.sections.filter((s) => s.chooseOne)).toHaveLength(3)
    // un curso sin tablero sigue con el modelo estándar
    const plain = makePack({ id: 'q', title: 'Q', skills: [makeSkillRef({ id: 's', title: 'S' })] })
    expect(ExamBuilder.boardBlueprint(plain)).toBeUndefined()
    expect(ExamBuilder.blueprint(plain).sections.every((s) => !s.chooseOne)).toBe(true)
  })

  it('las secciones con opción interna traen su alternativa «O»', () => {
    const { pack, skills } = course()
    const plan = buildExam(pack, skills, emptyProgress(), { now: NOW, seed: 11 })!
    const withAlt = plan.run.items.filter((i) => i.alternate)
    expect(withAlt.length).toBeGreaterThan(0)
    // son pares: mismo tramo de puntos y de la misma sección
    for (const it of withAlt) {
      expect(it.alternate!.points).toBe(it.points)
      expect(it.alternate!.sectionTitle).toBe(it.sectionTitle)
      expect(it.alternate!.exerciseID).not.toBe(it.exerciseID)
      expect(it.alternate!.alternate).toBeUndefined()
    }
    const exercises = examExercises(plan.run, skills)
    expect(Object.keys(exercises)).toContain(withAlt[0].alternate!.exerciseID)
    // el total cuenta una pregunta por par, no dos
    expect(plan.totalPoints).toBe(plan.run.items.reduce((s, i) => s + i.points, 0))
  })

  it('solo cuenta la opción contestada (y se apunta a esa pregunta)', () => {
    const { pack, skills } = course()
    const plan = buildExam(pack, skills, emptyProgress(), { now: NOW, seed: 11 })!
    const exercises = examExercises(plan.run, skills)
    const pair = plan.run.items.find((i) => i.alternate)!
    // responde solo la alternativa
    const inputs = { [pair.alternate!.exerciseID]: Input.bool(true) }
    const graded = gradeExam(plan.run, exercises, inputs, NOW, { activeSeconds: 600 })
    expect(graded.result.items.find((i) => i.points === pair.points && i.exerciseID === pair.alternate!.exerciseID)).toBeTruthy()
    expect(graded.grades[pair.alternate!.exerciseID]?.status).toBe('correct')
    expect(graded.grades[pair.exerciseID]).toBeUndefined()
    // el total del examen no duplica la pregunta
    expect(graded.result.totalPoints).toBe(plan.totalPoints)

    const report = examReport(graded, plan.run, pack, 'es')
    expect(report.sections.every((s) => s.total > 0)).toBe(true)
    const p = recordExam(emptyProgress(), graded, plan.run, exercises, { now: NOW, inputs })
    expect(p.attempts.some((a) => a.exerciseID === pair.alternate!.exerciseID)).toBe(true)
    expect(p.attempts.some((a) => a.exerciseID === pair.exerciseID)).toBe(false)
  })

  it('si contesta las dos, cuenta la que mejor salió', () => {
    const { pack, skills } = course()
    const plan = buildExam(pack, skills, emptyProgress(), { now: NOW, seed: 3 })!
    const exercises = examExercises(plan.run, skills)
    const pair = plan.run.items.find((i) => i.alternate)!
    const graded = gradeExam(plan.run, exercises, { [pair.exerciseID]: Input.bool(false), [pair.alternate!.exerciseID]: Input.bool(true) }, NOW)
    expect(graded.grades[pair.alternate!.exerciseID]?.credit).toBe(1)
    expect(ExamBuilder.aiItems(plan.run, exercises)).toEqual([])
  })
})
