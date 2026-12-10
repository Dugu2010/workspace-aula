// El análisis del simulacro: qué datos van a la IA, cómo se lee su respuesta y cómo se enlaza cada punto flojo con el curso.
import { describe, expect, it } from 'vitest'
import { makeExercise, makePack, makeSkillRef, type Exercise, type ExamResult } from '@shared/schema'
import { debriefCaveat, debriefPrompt, debriefSystem, parseDebrief, type DebriefInput } from './debrief'

const pack = makePack({ id: 'p', title: 'Cálculo I', subject: 'Matemáticas', skills: [makeSkillRef({ id: 's1', title: 'Límites' }), makeSkillRef({ id: 's2', title: 'Derivadas' })] })

const numericQ = (id: string, skill: string): Exercise => makeExercise({
  id, skill, prompt: [{ id: `${id}-p`, type: 'text', md: 'Calcula el límite de (x²−1)/(x−1) en x=1.' }],
  answer: { kind: 'numeric', value: '2', alternatives: [], absTol: 0, relTol: 0, form: 'any', unitMode: 'optional', angle: 'radians' }
})

const result: ExamResult = {
  id: 'e1', date: new Date(1_900_000_000_000).toISOString(), kind: 'mock', scorePoints: 6, totalPoints: 10, durationSeconds: 1800,
  items: [
    { exerciseID: 'q1', skill: 's1', credit: 1, points: 5 },
    { exerciseID: 'q2', skill: 's2', credit: 0.2, points: 5 }
  ]
}

const input: DebriefInput = { pack, skills: [], result, exercises: { q1: numericQ('q1', 's1'), q2: numericQ('q2', 's2') }, durationSeconds: 1800 }

describe('el análisis del simulacro', () => {
  it('la petición lleva nota, temas y las preguntas falladas (sin el curso entero)', () => {
    const prompt = debriefPrompt(input)
    expect(prompt).toContain('Cálculo I')
    expect(prompt).toContain('60%')
    expect(prompt).toContain('Límites: 100%')
    expect(prompt).toContain('Derivadas: 20%')
    expect(prompt).toContain('Calcula el límite')
    expect(prompt).not.toContain('q1-p')
    // las dos habilidades, como títulos exactos para que la IA los copie
    expect(prompt).toContain('- Límites')
    expect(prompt).toContain('- Derivadas')
  })

  it('el sistema pide JSON y el idioma del curso', () => {
    expect(debriefSystem('es')).toContain('Spanish')
    expect(debriefSystem('en')).toContain('English')
    expect(debriefSystem('es')).toContain('"gaps"')
  })

  it('la respuesta de la IA se lee aunque venga con texto alrededor y se enlaza con la habilidad', () => {
    const raw = 'Claro, aquí va:\n{"summary":"Vas bien en límites, pero confundes la regla del producto.","gaps":[{"skill":"derivadas","why":"Aplicas la regla de la suma al producto.","action":"Repasa la regla del producto con dos ejemplos."}],"plan":["Repasa la regla del producto.","Haz cinco derivadas de cociente."]}'
    const d = parseDebrief(raw, pack)!
    expect(d.summary).toContain('Vas bien')
    expect(d.gaps[0].skillId).toBe('s2')
    expect(d.gaps[0].title).toBe('derivadas')
    expect(d.plan).toHaveLength(2)
  })

  it('una habilidad inventada se queda sin enlace (no se inventa un id)', () => {
    const d = parseDebrief('{"summary":"ok","gaps":[{"skill":"Integrales","why":"w","action":"a"}],"plan":["p"]}', pack)!
    expect(d.gaps[0].skillId).toBeUndefined()
    expect(d.gaps[0].title).toBe('Integrales')
  })

  it('lo que no es un análisis no vale', () => {
    expect(parseDebrief('no sé', pack)).toBeUndefined()
    expect(parseDebrief('{"gaps":[]}', pack)).toBeUndefined()
    expect(parseDebrief('{"summary":"solo esto"}', pack)).toBeUndefined()
  })

  it('avisa cuando el examen da poco que analizar', () => {
    expect(debriefCaveat({ ...input, result: { ...result, items: result.items.slice(0, 1) }, lang: 'es' })).toContain('pocas preguntas')
    const clean: ExamResult = { ...result, scorePoints: 15, totalPoints: 15, items: [{ exerciseID: 'q1', skill: 's1', credit: 1, points: 5 }, { exerciseID: 'q2', skill: 's2', credit: 1, points: 5 }, { exerciseID: 'q1', skill: 's1', credit: 1, points: 5 }] }
    expect(debriefCaveat({ ...input, result: clean, lang: 'en' })).toContain('didn’t miss')
    expect(debriefCaveat({ ...input, result: clean, lang: 'es' })).toContain('No fallaste')
    // un examen normal con algún fallo no lleva aviso
    const mixed: ExamResult = { ...result, items: [...result.items, { exerciseID: 'q1', skill: 's1', credit: 0, points: 1 }] }
    expect(debriefCaveat({ ...input, result: mixed, lang: 'es' })).toBeUndefined()
  })
})
