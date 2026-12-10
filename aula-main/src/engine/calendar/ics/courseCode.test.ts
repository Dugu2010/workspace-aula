// Códigos de curso a partir del título de un evento: los ejemplos de los comentarios del módulo, las palabras que
// parecen un código sin serlo, y el corchete final. El caso anidado `A [b [c]]` se prueba tal como está hoy, que es lo
// que el issue deja abierto: devuelve `bracket: 'c]'` y cambiar eso queda para otro PR.
import { describe, expect, it } from 'vitest'
import { CourseCode } from './courseCode'

describe('CourseCode.short · los ejemplos de los comentarios', () => {
  it('recorta el código de un título de Canvas', () => {
    expect(CourseCode.short('MATH112-12345')).toBe('MATH112')
  })

  it('acepta un espacio como separador', () => {
    expect(CourseCode.short('MATH 112 Trigonometry')).toBe('MATH112')
  })

  it('salta el prefijo del término y se queda con el código', () => {
    expect(CourseCode.short('2024FA-MATH112-12345')).toBe('MATH112')
  })

  it('sin nada con forma de código devuelve el texto recortado', () => {
    expect(CourseCode.short('Trigonometría')).toBe('Trigonometría')
    expect(CourseCode.short('  Trigonometría  ')).toBe('Trigonometría')
  })
})

describe('CourseCode.short · palabras que parecen un código', () => {
  it('no toma el término ni el número de sección como código', () => {
    expect(CourseCode.short('Fall 2024')).toBe('Fall 2024')
    expect(CourseCode.short('CRN 12345')).toBe('CRN 12345')
  })

  it('se queda con el código que viene después de una palabra descartada', () => {
    expect(CourseCode.short('Section 001 BIO 101')).toBe('BIO101')
  })
})

describe('CourseCode.short · mayúsculas, separadores y sufijo', () => {
  it('sube el prefijo a mayúsculas y conserva el sufijo de laboratorio', () => {
    expect(CourseCode.short('chem_201L')).toBe('CHEM201L')
  })

  it('acepta el guion como separador', () => {
    expect(CourseCode.short('phys-150')).toBe('PHYS150')
  })

  it('devuelve la cadena vacía para una entrada vacía o en blanco', () => {
    expect(CourseCode.short('')).toBe('')
    expect(CourseCode.short('   ')).toBe('')
  })
})

describe('CourseCode.splitTrailingBracket', () => {
  it('separa un corchete final con letras del título', () => {
    expect(CourseCode.splitTrailingBracket('Examen 2 [MATH112-12345]')).toEqual({
      title: 'Examen 2',
      bracket: 'MATH112-12345'
    })
  })

  it('deja el título intacto cuando no hay corchete final', () => {
    expect(CourseCode.splitTrailingBracket('Examen 2')).toEqual({ title: 'Examen 2', bracket: null })
  })

  it('no separa un corchete que solo tiene dígitos', () => {
    expect(CourseCode.splitTrailingBracket('Title [123]')).toEqual({ title: 'Title [123]', bracket: null })
  })

  it('no separa un corchete vacío', () => {
    expect(CourseCode.splitTrailingBracket('Note [ ]')).toEqual({ title: 'Note [ ]', bracket: null })
  })

  it('no separa un corchete sin título delante', () => {
    expect(CourseCode.splitTrailingBracket('[x]')).toEqual({ title: '[x]', bracket: null })
  })

  it('hoy separa mal un corchete anidado y deja el cierre dentro del código', () => {
    expect(CourseCode.splitTrailingBracket('A [b [c]]')).toEqual({ title: 'A [b', bracket: 'c]' })
  })
})