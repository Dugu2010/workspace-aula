// Una misma lectura de las posiciones, referencias y extremos alimenta la lección, el texto y su PNG.
import { DIAGRAM_MAX_EDGES, DIAGRAM_MAX_NODES } from './diagram-forms'
import { DATA_KINDS, dataPositionID, positionalDataKind, type DataStructure } from '@shared/schema/dataStructure'
import type { BlockOf } from '@shared/schema/blocks'
import type { ContentIssue } from '@shared/schema'

const vocabulary = {
  en: { array: 'Indexed array', 'linked-list': 'Linked list', stack: 'Stack (LIFO)', queue: 'Queue (FIFO)', tree: 'Tree', graph: 'Graph', head: 'head', top: 'top', bottom: 'bottom', front: 'front', rear: 'rear', root: 'root', next: 'next', empty: 'Empty structure', nodes: 'Nodes', edges: 'Edges', none: 'none', position: 'Position' },
  es: { array: 'Arreglo indexado', 'linked-list': 'Lista enlazada', stack: 'Pila (LIFO)', queue: 'Cola (FIFO)', tree: 'Árbol', graph: 'Grafo', head: 'cabeza', top: 'cima', bottom: 'base', front: 'frente', rear: 'final', root: 'raíz', next: 'siguiente', empty: 'Estructura vacía', nodes: 'Nodos', edges: 'Enlaces', none: 'ninguno', position: 'Posición' }
}

export function checkDataStructure(b: DataStructure, path: string): ContentIssue[] {
  const issues: ContentIssue[] = []
  const error = (field: string, message: string): void => { issues.push({ severity: 'error', path: path + field, message }) }
  if (!DATA_KINDS.some(kind => kind === b.kind)) error('.kind', 'Indica array, linked-list, stack, queue, tree o graph.')
  if (b.nodes.length > DIAGRAM_MAX_NODES || b.edges.length > DIAGRAM_MAX_EDGES) {
    error('', `Muestra como máximo ${DIAGRAM_MAX_NODES} nodos y ${DIAGRAM_MAX_EDGES} enlaces por estructura.`)
    return issues
  }
  const index = b.startIndex ?? 0
  if (b.startIndex !== undefined && (b.kind !== 'array' || !Number.isSafeInteger(index) || !Number.isSafeInteger(index + Math.max(0, b.nodes.length - 1)))) error('.startIndex', 'Los índices deben ser enteros seguros y sólo se indican en un array.')
  if (b.directed !== undefined && b.kind !== 'graph') error('.directed', 'Sólo los grafos admiten directed. Los enlaces de un árbol van de padre a hijo.')
  const ids = new Set<string>()
  for (const [i, n] of b.nodes.entries()) {
    if (!n.id.trim() || n.id.length > 80 || ids.has(n.id)) error(`.nodes[${i}].id`, 'Usa identificadores únicos de 1 a 80 caracteres.')
    ids.add(n.id)
    const text = n.value && typeof n.value === 'object' ? n.value.integer : n.value
    if (typeof text === 'string' && text.length > 512) error(`.nodes[${i}].value`, 'Usa valores de hasta 512 caracteres por casilla.')
    if (n.value === undefined) error(`.nodes[${i}].value`, 'Escribe un valor JSON escalar: texto, número, booleano o null.')
  }
  const graph = b.kind === 'graph' || b.kind === 'tree'
  if (!graph && b.edges.length) error('.edges', 'En las estructuras lineales el orden de los nodos determina las posiciones y los enlaces.')
  if (!graph || issues.length) return issues
  const incoming = new Set<string>(), pairs = new Set<string>(), children = new Map<string, string[]>()
  for (const [i, e] of b.edges.entries()) {
    const field = `.edges[${i}]`
    if ((e.label?.length ?? 0) > 120) error(field + '.label', 'Usa una etiqueta de hasta 120 caracteres por enlace.')
    if (!ids.has(e.from) || !ids.has(e.to)) { error(field, 'El enlace debe usar dos identificadores de nodos existentes.'); continue }
    const pair = [e.from, e.to]
    if (b.directed === false) pair.sort()
    const key = JSON.stringify(pair)
    if (pairs.has(key)) error(field, 'El enlace entre estos nodos está repetido.')
    pairs.add(key)
    if (b.kind === 'tree' && incoming.has(e.to)) error(field, 'Cada hijo de un árbol tiene un solo padre.')
    incoming.add(e.to)
    const list = children.get(e.from) ?? []
    list.push(e.to)
    children.set(e.from, list)
  }
  if (b.kind === 'tree' && ids.size && !issues.length) {
    const roots = [...ids].filter(id => !incoming.has(id))
    const pending = roots.slice(), visited = new Set<string>()
    while (pending.length) {
      const id = pending.pop()!
      if (!visited.has(id)) { visited.add(id); pending.push(...children.get(id) ?? []) }
    }
    if (roots.length !== 1 || visited.size !== ids.size) error('.edges', 'El árbol necesita una raíz y un camino desde ella a cada nodo, sin ciclos.')
  }
  return issues
}

// CommonMark reconoce delimitadores de cualquier longitud. Protege código, dólares y acentos graves del valor.
function code(text: string): string {
  const fence = '`'.repeat(Math.max(0, ...(text.match(/`+/g) ?? []).map(run => run.length)) + 1)
  return `${fence} ${text} ${fence}`
}

export function readDataStructure(b: BlockOf<'datastructure'>, language: string) {
  const w = language.toLowerCase().startsWith('es') ? vocabulary.es : vocabulary.en
  const kind = DATA_KINDS.find(k => k === b.kind)
  const name = kind ? w[kind] : b.kind
  const lines: string[] = []
  const partNames = new Map<string, string>()
  const diagram: BlockOf<'diagram'> = { id: b.id, type: 'diagram', kind: kind === 'stack' ? 'layers' : kind === 'tree' ? 'tree' : kind === 'graph' ? 'concept' : 'flow', title: b.title ?? name, caption: b.caption, direction: kind === 'tree' ? 'tb' : kind === 'graph' ? 'auto' : 'lr', nodes: [], edges: [], steps: [] }
  const issues = checkDataStructure(b, '')
  if (issues.length || !kind) return { name, lines, diagram, partNames, invalid: true }
  if (!b.nodes.length) return { name, lines: [w.empty], diagram, partNames, invalid: false }

  const indexed = kind === 'array', network = kind === 'tree' || kind === 'graph'
  const layoutIds = new Map(b.nodes.map((n, i) => [n.id, dataPositionID(i)]))
  const pointed = new Set(b.edges.map(e => e.to))
  const loops = new Map(b.edges.filter(e => e.from === e.to).map(e => [e.from, e.label ?? '']))
  for (const [i, n] of b.nodes.entries()) {
    const literal = n.value && typeof n.value === 'object' ? n.value.integer : JSON.stringify(n.value)
    const value = code(literal)
    const id = code(n.id), marks: string[] = []
    const first = i === 0, last = i === b.nodes.length - 1
    if (indexed) marks.push(`[${(b.startIndex ?? 0) + i}]`)
    if (kind === 'stack') marks.push(`${w.position} ${b.nodes.length - i}`)
    if (kind === 'queue') marks.push(`${w.position} ${i + 1}`)
    if (kind === 'stack') { if (last) marks.push(w.top); if (first) marks.push(w.bottom) }
    if (kind === 'queue') { if (first) marks.push(w.front); if (last) marks.push(w.rear) }
    if (kind === 'linked-list' && first) marks.push(w.head)
    if (kind === 'linked-list' && last) marks.push(`${w.next} = null`)
    if (kind === 'tree' && !pointed.has(n.id)) marks.push(w.root)
    if (loops.has(n.id)) marks.push(`↺ ${code(loops.get(n.id) || n.id)}`)
    const layoutId = dataPositionID(i)
    partNames.set(layoutId, [...(positionalDataKind(kind) ? [] : [n.id]), ...marks, literal].join(' · '))
    const detail = [...(network || kind === 'linked-list' ? [id] : []), ...marks].join(' · ')
    diagram.nodes.push({ id: layoutId, label: value, shape: 'box', ...(detail ? { detail } : {}) })
    const next = kind === 'linked-list' && !last ? ` · ${w.next} → ${code(b.nodes[i + 1].id)}` : ''
    lines.push(`${detail ? detail + ' — ' : ''}${value}${next}`)
    if (kind === 'linked-list' && !last) diagram.edges.push({ from: layoutId, to: dataPositionID(i + 1), arrow: true, dashed: false })
  }
  if (kind === 'stack') { diagram.nodes.reverse(); lines.reverse() }
  if (network) {
    lines.unshift(w.nodes)
    lines.push(w.edges + (b.edges.length ? '' : ' — ' + w.none))
    for (const e of b.edges) {
      const directed = b.directed !== false
      lines.push(`${code(e.from)} ${directed ? '→' : '—'} ${code(e.to)}${e.label ? ' · ' + code(e.label) : ''}`)
      if (e.from !== e.to) diagram.edges.push({ from: layoutIds.get(e.from)!, to: layoutIds.get(e.to)!, label: e.label ? code(e.label) : undefined, arrow: directed, dashed: false })
    }
  }
  return { name, lines, diagram, partNames, invalid: false }
}
