import { foldDiacritics } from '../base/ids'
import { hasUnavailableMolecule } from '../drawing/molecule'
import { cardTargetPart, type CardFigure } from '@shared/schema/cards'

/** Author-written alt is useful on a question only if it does not print the hidden part's name or an alias. */
export function cardFigurePromptAlt(f: CardFigure): string {
  if (!f.asset && f.drawing && hasUnavailableMolecule(f.drawing.items)) return ''
  const part = cardTargetPart(f)
  const normalize = (s: string) => foldDiacritics(s).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
  const alt = normalize(f.alt)
  const hints = part ? [part.name, ...part.aliases] : []
  for (const item of f.drawing?.items ?? []) if (item.kind === 'molecule') hints.push(item.smiles ?? '', item.name ?? '')
  for (const hint of hints) {
    const key = normalize(hint)
    // A one-letter element such as C may also occur inside ordinary description words.
    if (key && (key.length > 2 ? alt.includes(key) : ` ${alt} `.includes(` ${key} `))) return ''
  }
  return f.alt.trim()
}
