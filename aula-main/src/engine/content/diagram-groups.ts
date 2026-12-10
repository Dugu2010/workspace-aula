// Particiones de un grafo. Un nodo sólo puede estar en una caja; ante contenido antiguo o inválido gana la primera.
import type { DiagramBlock, DiagramNodeGroup } from '@shared/schema/blocks'

const MAX_GROUPS = 20
const MAX_LABEL = 96

export function diagramNodeGroups(b: DiagramBlock, warn?: (field: string, message: string) => void): DiagramNodeGroup[] {
  if (!b.nodeGroups?.length) return []
  if (b.form || !['flow', 'concept', 'tree'].includes(b.kind)) {
    warn?.('', 'Las cajas de nodos se dibujan en flujos, árboles y mapas conceptuales sin forma fija.')
    return []
  }
  if (b.nodeGroups.length > MAX_GROUPS) warn?.('', `Sólo se dibujan los primeros ${MAX_GROUPS} grupos.`)
  const available = new Set(b.nodes.map(node => node.id))
  const groups: DiagramNodeGroup[] = []
  for (const [index, group] of b.nodeGroups.slice(0, MAX_GROUPS).entries()) {
    const label = group.label.trim()
    if (!label) { warn?.(`[${index}].label`, 'El grupo necesita un título.'); continue }
    const characters = Array.from(label)
    if (characters.length > MAX_LABEL) warn?.(`[${index}].label`, `Usa un título breve de hasta ${MAX_LABEL} caracteres.`)
    const nodes = group.nodes.filter(id => available.delete(id))
    if (nodes.length !== group.nodes.length) warn?.(`[${index}].nodes`, 'Cada miembro debe ser un id de nodo existente y pertenecer a un solo grupo.')
    if (nodes.length) groups.push({ label: characters.slice(0, MAX_LABEL).join(''), nodes })
    else warn?.(`[${index}].nodes`, 'El grupo necesita al menos un nodo disponible.')
  }
  return groups
}
