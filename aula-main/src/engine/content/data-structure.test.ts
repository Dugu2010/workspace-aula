import { describe, expect, it } from 'vitest'
import { parseJSON, stringifyJSON, type JSONValue } from '@engine/base/json'
import { decodeBlock, encodeBlock, type BlockOf } from '@shared/schema/blocks'
import { blockReferenceKey, BLOCK_REFERENCE } from '@engine/pipeline/guide'
import { normalizeBlock } from './normalizer'
import { ContentValidator } from './validator'
import { checkDataStructure, readDataStructure } from './data-structure'

function data(fields: Record<string, unknown>): BlockOf<'datastructure'> {
  const b = decodeBlock(normalizeBlock({ type: 'data-structure', ...fields } as JSONValue))
  if (b?.type !== 'datastructure') throw new Error('data structure expected')
  return b
}
const nodes = ['a', 'b', 'c'].map(id => ({ id, value: 7 }))
const edge = (from: string, to: string) => ({ from, to })

describe('estructuras de datos del curso', () => {
  it('distingue tipos escalares y literales repetidos e índices con base explícita', () => {
    const d = data({ kind: 'array', startIndex: -1, values: [0, false, null, '', 7, '7', '`$x$`'] })
    expect(decodeBlock(encodeBlock(d))).toEqual(d)
    const p = readDataStructure(d, 'es')
    expect(p.invalid).toBe(false)
    expect(p.diagram.edges).toEqual([])
    expect(p.diagram.nodes.map(n => n.detail)).toEqual(['[-1]', '[0]', '[1]', '[2]', '[3]', '[4]', '[5]'])
    expect(p.diagram.nodes.map(n => n.label)).toEqual(['` 0 `', '` false `', '` null `', '` "" `', '` 7 `', '` "7" `', '`` "`$x$`" ``'])
    const wide = decodeBlock(parseJSON('{"type":"datastructure","kind":"array","values":[18446744073709551615]}'))
    expect(wide?.type).toBe('datastructure')
    if (wide?.type !== 'datastructure') throw new Error('missing array')
    expect(readDataStructure(wide, 'en').lines[0]).toContain('18446744073709551615')
    expect(stringifyJSON(encodeBlock(wide))).toContain('18446744073709551615')
    expect(checkDataStructure(data({ kind: 'array', startIndex: Number.MAX_SAFE_INTEGER, values: [0, 1] }), 'b')[0].path).toBe('b.startIndex')
  })
  it('la pila se lee desde su cima y la cola desde su frente, con ambos extremos para un único miembro', () => {
    for (const [kind, roles] of [['stack', ['top', 'bottom']], ['queue', ['front', 'rear']]] as const) {
      const one = readDataStructure(data({ kind, values: [false] }), 'en')
      for (const role of roles) expect(one.diagram.nodes[0].detail).toContain(role)
      const many = readDataStructure(data({ kind, values: [1, 2, 2] }), 'en')
      expect(many.diagram.nodes.map(n => n.id)).toEqual(kind === 'stack' ? ['n2', 'n1', 'n0'] : ['n0', 'n1', 'n2'])
      expect(many.diagram.nodes[0].detail).toContain(roles[0])
    }
  })
  it('las identidades privadas de las casillas no llegan a la figura ni a las partes que recibe el tutor', () => {
    for (const kind of ['array', 'stack', 'queue']) {
      const b = data({ kind, nodes: [{ id: 'SECRET_SOLUTION', value: 5 }, { id: 'other', value: 5 }] })
      const p = readDataStructure(b, 'en')
      expect(JSON.stringify([p.diagram, p.lines, [...p.partNames]])).not.toContain('SECRET_SOLUTION')
      expect(encodeBlock(b).nodes).toEqual([{ id: 'SECRET_SOLUTION', value: 5 }, { id: 'other', value: 5 }])
      expect(new Set(p.partNames.values()).size).toBe(2)
    }
    const huge = decodeBlock(parseJSON('{"type":"datastructure","kind":"array","values":[' + '9'.repeat(513) + ']}'))!
    if (huge.type !== 'datastructure') throw new Error('missing array')
    expect(checkDataStructure(huge, 'b')[0].path).toBe('b.nodes[0].value')
  })
  it('los next enlazan identidades, la cola acaba en null y un null de datos sigue siendo un nodo', () => {
    const p = readDataStructure(data({ kind: 'linked-list', nodes: [...nodes, { id: 'tail', value: null }] }), 'en')
    expect(p.diagram.edges.map(e => [e.from, e.to])).toEqual([['n0','n1'], ['n1','n2'], ['n2','n3']])
    expect(p.diagram.nodes[0].detail).toContain('head')
    expect(p.diagram.nodes.at(-1)?.detail).toContain('next = null')
    expect(p.partNames.get('n1')).not.toBe(p.partNames.get('n2'))
  })
  it('un árbol puede enumerar primero las hojas; rechaza varios padres y ciclos incluso lejos de la raíz', () => {
    const tree = (edges: { from: string; to: string }[]) => data({ kind: 'tree', nodes, edges })
    const valid = tree([edge('c','a'), edge('c','b')])
    expect(new ContentValidator().checkBlock(valid, 'b')).toEqual([])
    expect(readDataStructure(valid, 'es').diagram.nodes[2].detail).toContain('raíz')
    for (const invalid of [[], [edge('a','b'),edge('b','a')], [edge('a','b'),edge('c','b')], [edge('a','missing')]]) {
      expect(checkDataStructure(tree(invalid), 'b').some(e => e.severity === 'error')).toBe(true)
      expect(readDataStructure(tree(invalid), 'es').invalid).toBe(true)
    }
  })
  it('grafos aislados, recíprocos y bucles; sólo duplica la inversa si el grafo no es dirigido', () => {
    const graph = (directed: boolean, edges: { from: string; to: string }[]) => data({ kind: 'graph', nodes, directed, edges })
    const edges = [edge('a','b'), edge('b','a'), edge('c','c')]
    const p = readDataStructure(graph(true, edges), 'en')
    expect(p.diagram.edges).toHaveLength(2)
    expect(p.diagram.nodes[2].detail).toContain('↺')
    expect(p.lines.at(-1)).toBe('` c ` → ` c `')
    expect(checkDataStructure(graph(false, edges), 'b')[0].path).toBe('b.edges[1]')
    const undirected = readDataStructure(graph(false, [edge('a','b')]), 'en')
    expect(undirected.diagram.edges[0].arrow).toBe(false)
    expect(undirected.diagram.nodes).toHaveLength(3)
  })
  it('diagnostica errores sin dibujar una topología distinta y acepta las seis estructuras vacías', () => {
    for (const kind of ['array', 'linked-list', 'stack', 'queue', 'tree', 'graph']) {
      expect(readDataStructure(data({ kind, values: [] }), 'es').lines).toEqual(['Estructura vacía'])
    }
    for (const input of [{ kind: 'heap' }, { kind: 'array', values: [{}] }, { kind: 'stack', nodes, edges: [edge('a','b')] },
      { kind: 'tree', nodes: [nodes[0], nodes[0]] }, { kind: 'array', values: Array(61).fill(1) }]) {
      expect(readDataStructure(data(input), 'en').invalid).toBe(true)
    }
    for (const type of ['tree','graph','structure']) expect(decodeBlock({ type })?.type).not.toBe('datastructure')
    expect(BLOCK_REFERENCE[blockReferenceKey('data-structure')]).toContain('"kind":"linked-list"')
  })
})
