// Lectura tolerante de una respuesta numérica escrita «como en el cuaderno»: con moneda (₹, $, €, £, «Rs.», «INR», «rupees»),
// con el cierre de rupias («125000/-»), con separadores de miles (1.234.567 o 12,34,567) y con la cuenta entera acabada en
// «= resultado» (gana el último número). Port de numeric_grader.py de DSir, donde las respuestas de contabilidad y comercio se
// escriben así. No evalúa nada: solo lee números, así que no puede ejecutar lo que escribe el estudiante.

/** Quita los símbolos de moneda y las palabras que la nombran. */
const CURRENCY_WORDS = /\b(?:rs\.?|inr|rupees?|pesos?|dollars?|euros?|usd|eur)\b/giu
const CURRENCY_SIGNS = /[₹$€£¥]/gu
const SPACES = /[\s\u00a0\u2009\u202f]/gu
/** Guiones «tipográficos» con los que algunos teclados escriben el menos. */
const DASHES = /[\u2010-\u2015\u2212]/gu

/** Grupos de miles (occidental, indio o con puntos), con un decimal detrás si lo hay. */
const WESTERN = /^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/
const INDIAN = /^\d{1,2}(?:,\d{2})*,\d{3}(?:\.\d+)?$/
const DOTTED = /^\d{1,3}(?:\.\d{3}){2,}(?:,\d+)?$/

/** Quita el separador de miles de un número agrupado (y deja el decimal con punto). */
function ungroup(token: string): string {
  const sign = token.startsWith('-') ? '-' : ''
  const body = sign ? token.slice(1) : token
  if (WESTERN.test(body) || INDIAN.test(body)) return sign + body.replace(/,/g, '')
  if (DOTTED.test(body)) return sign + body.replace(/\./g, '').replace(',', '.')
  return token
}

/** El número que hay escrito (el último, si hay varios), ya sin adornos. undefined si no hay ninguno legible o si es una
 *  expresión (−9/3, 2*x): esas las corrige el corrector estricto, no esta lectura. */
export function readTolerantNumber(text: string): number | undefined {
  if (typeof text !== 'string') return undefined
  const raw = text.trim()
  if (!raw) return undefined
  let s = raw.replace(DASHES, '-').replace(/\/-/gu, '')
  s = s.replace(CURRENCY_SIGNS, '').replace(CURRENCY_WORDS, '')
  s = s.replace(SPACES, '')
  // «costo = 45000»: lo que interesa es lo que queda a la derecha del igual (si hay algún número)
  const eq = s.lastIndexOf('=')
  let segment = s
  if (eq >= 0) {
    const tail = s.slice(eq + 1)
    segment = /\d/.test(tail) ? tail : s.slice(0, eq)
  }
  // una expresión («-9/3», «2*x», «(3+4)/2»): se deja al corrector estricto (leer su último número sería un falso positivo)
  if (/[*/()^]/u.test(segment.replace(/\/-/gu, ''))) return undefined
  // separadores de miles fuera (los decimales con coma, «1,25», no cuadran con ningún grupo y se quedan)
  segment = segment.replace(/-?\d[\d.,]*/gu, ungroup)
  const matches = segment.match(/[-+]?\d+(?:[.,]\d+)?/g)
  if (!matches || !matches.length) return undefined
  const value = Number(matches[matches.length - 1].replace(',', '.'))
  return Number.isFinite(value) ? value : undefined
}

/** El número tal como se leería (para enseñárselo de vuelta al estudiante), o undefined. */
export function tolerantNumberText(text: string): string | undefined {
  const n = readTolerantNumber(text)
  if (n === undefined) return undefined
  return Number.isInteger(n) ? String(n) : String(Number(n.toPrecision(12)))
}
