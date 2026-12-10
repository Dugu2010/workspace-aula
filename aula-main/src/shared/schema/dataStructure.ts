// Estado de una estructura de datos. Los literales JSON conservan su tipo y los enlaces usan identidades independientes.
import { RawNumber, type JSONObject } from '@engine/base/json'
import { bool, isObj, num, pickKeys, prune, put, str, type Obj } from './coding'

export const DATA_KINDS = ['array', 'linked-list', 'stack', 'queue', 'tree', 'graph'] as const
export type DataKind = typeof DATA_KINDS[number]
export type DataValue = string | number | boolean | null | { integer: string }
export interface DataNode { id: string; value?: DataValue }
export const positionalDataKind = (kind: unknown): boolean => kind === 'array' || kind === 'stack' || kind === 'queue'
export const dataPositionID = (i: number): string => `n${i}`
export interface DataEdge { from: string; to: string; label?: string }
export interface DataStructure {
  kind: string
  title?: string
  caption?: string
  startIndex?: number
  directed?: boolean
  nodes: DataNode[]
  edges: DataEdge[]
}

function literal(v: unknown): DataValue | undefined {
  if (v instanceof RawNumber) return { integer: v.text }
  return v === null || typeof v === 'string' || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)) ? v : undefined
}

export function decodeDataStructure(o: Obj): DataStructure {
  const raw = str(o, 'kind')?.trim().toLowerCase() ?? ''
  const kind = raw.replace(/[-_ ]/g, '') === 'linkedlist' ? 'linked-list' : raw
  const items = Array.isArray(o.nodes) ? o.nodes : Array.isArray(o.values) ? o.values : []
  const nodes = items.map((n, i) => {
    const defaultID = positionalDataKind(kind) || kind === 'linked-list' ? dataPositionID(i) : ''
    const id = isObj(n) ? str(n, 'id') ?? defaultID : dataPositionID(i)
    return prune({ id, value: literal(isObj(n) ? n.value : n) })
  })
  const edges = (Array.isArray(o.edges) ? o.edges : []).map(e => isObj(e)
    ? prune({ from: str(e, 'from') ?? '', to: str(e, 'to') ?? '', label: str(e, 'label') })
    : { from: '', to: '' })
  return prune({ kind, title: str(o, 'title'), caption: str(o, 'caption'), startIndex: num(o, 'startIndex'), directed: bool(o, 'directed'), nodes, edges })
}

export function encodeDataStructure(b: DataStructure): JSONObject {
  const out = pickKeys(b, ['kind', 'title', 'caption', 'startIndex', 'directed'])
  out.nodes = b.nodes.map((n): JSONObject => {
    const node: JSONObject = { id: n.id }
    put(node, 'value', n.value && typeof n.value === 'object' ? new RawNumber(n.value.integer) : n.value)
    return node
  })
  if (b.edges.length) out.edges = b.edges.map(e => pickKeys(e, ['from', 'to', 'label']))
  return out
}
