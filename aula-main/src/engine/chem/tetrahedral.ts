// SMILES local tetrahedral order: Daylight Theory §3.3, IUPAC graphical representation ST-1.
// This is relative configuration. No CIP priority ranking or R/S assignment is needed.
import { components, type SmilesMolecule } from './smiles'
import type { Pt } from './structure-layout'
import type { DepictBond } from './structure-depict'

export interface StereoWedge { center: number; kind: 'solid' | 'hashed' }

interface Neighbor { atom: number; order: number }

/** Distinct colors prove that two ligands differ constitutionally. Equal colors are inconclusive:
 * leave symmetry-dependent or stereoisomeric ligand pairs to a full stereochemistry engine.
 * Count explicit protium the same way as implicit H. Ignore atom maps, bond orders and charges:
 * equivalent resonance or aromatic/Kekulé drawings must not make two identical branches look different. */
function ligandColors(mol: SmilesMolecule, neighbors: Neighbor[][]): number[] {
  const plainH = mol.atoms.map((a, i) => a.element === 'H' && !a.charge && (!a.isotope || a.isotope === 1) && neighbors[i].length === 1)
  const rooted = neighbors.map(ns => ns.filter(n => !plainH[n.atom]))
  const classify = (keys: string[]): number[] => {
    const classes = new Map<string, number>()
    return keys.map(k => {
      if (!classes.has(k)) classes.set(k, classes.size)
      return classes.get(k)!
    })
  }
  let colors = classify(mol.atoms.map((a, i) => JSON.stringify([
    a.element, a.isotope ?? 0, mol.hydrogens[i] + neighbors[i].length - rooted[i].length
  ])))
  for (let depth = 0; depth < mol.atoms.length; depth++) {
    const next = classify(colors.map((color, i) => JSON.stringify([color, rooted[i].map(n => colors[n.atom]).sort((a, b) => a - b)])))
    if (next.every((c, i) => c === colors[i])) break
    colors = next
  }
  return colors.map((c, i) => plainH[i] ? -1 : c)
}

/** Signed volume of four ligand directions in SMILES order; positive z points at the reader. */
function signedVolume(xy: Pt[], z: number[]): number {
  const u = xy.map((p, i) => [p[0] - xy[0][0], p[1] - xy[0][1], z[i] - z[0]])
  const [, a, b, c] = u
  return a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])
}

/** Assign final, label-clipped single bonds. An implicit H goes behind a solid wedge. With
 * four drawn ligands, use an adjacent solid/hashed pair, leaving the other two bonds plain. */
export function assignTetrahedral(mol: SmilesMolecule, at: Pt[], bonds: DepictBond[], hidden: ReadonlySet<number>): number[] {
  const centers = mol.atoms.flatMap((a, i) => a.chirality && !hidden.has(i) ? [i] : [])
  if (!centers.length) return []
  const neighbors: Neighbor[][] = mol.atoms.map(() => [])
  for (const b of mol.bonds) {
    neighbors[b.a].push({ atom: b.b, order: b.order })
    neighbors[b.b].push({ atom: b.a, order: b.order })
  }
  // An unspecified group anywhere on a ligand can make two branches equivalent.
  const unknown = new Set(mol.atoms.some(a => a.element === '*')
    ? components(mol.atoms.length, mol.bonds).filter(part => part.some(i => mol.atoms[i].element === '*')).flat() : [])
  const colors = ligandColors(mol, neighbors)
  const unresolved: number[] = []
  for (const center of centers) {
    const atom = mol.atoms[center], order = atom.stereoOrder
    const ccw = atom.chirality === '@' || atom.chirality === '@TH1'
    const cw = atom.chirality === '@@' || atom.chirality === '@TH2'
    if ((!ccw && !cw) || atom.element !== 'C' || atom.aromatic || atom.charge || !order || order.length !== 4
      || unknown.has(center) || neighbors[center].some(n => n.order !== 1)
      || new Set(order.map(n => n < 0 ? -1 : colors[n])).size !== 4) { unresolved.push(center); continue }
    const incident = bonds.filter(b => b.a === center || b.b === center)
    const visible = incident.every(b => {
      const [x1, y1, x2, y2] = b.segments[0]
      return Math.hypot(x2 - x1, y2 - y1) >= 6
    })
    if (!visible || incident.length !== neighbors[center].length) { unresolved.push(center); continue }
    const relative: Pt[] = order.map(n => {
      if (n < 0) return [0, 0]
      const x = at[n][0] - at[center][0], y = at[center][1] - at[n][1]
      const length = Math.hypot(x, y)
      return [x / length, y / length]
    })
    const rays = order.flatMap((n, i) => n < 0 ? [] : [{ i, n, angle: Math.atan2(relative[i][1], relative[i][0]) }]).sort((a, b) => a.angle - b.angle)
    const gaps = rays.map((r, i) => (rays[(i + 1) % rays.length].angle - r.angle + 2 * Math.PI) % (2 * Math.PI))
    if (gaps.some(g => !Number.isFinite(g) || g < Math.PI / 12 || g >= Math.PI - 0.025)) { unresolved.push(center); continue }
    const implicit = order.indexOf(-1)
    const candidates = rays.flatMap((r, i) => {
      const targets = implicit >= 0 ? [r] : [r, rays[(i + 1) % rays.length]]
      const selected: DepictBond[] = []
      let score = 0
      for (const t of targets) {
        const b = incident.find(b => b.a === t.n || b.b === t.n)
        if (!b || b.kind !== 'single' || mol.atoms[t.n].chirality || mol.bonds[b.index].dir) return []
        selected.push(b)
        score += (b.ring === undefined ? 10 : 0) + (neighbors[t.n].length === 1 ? 2 : 0)
      }
      const z = [0, 0, 0, 0]
      z[r.i] = 1
      z[implicit >= 0 ? implicit : targets[1].i] = -1
      const volume = signedVolume(relative, z)
      return Math.abs(volume) < 0.05 ? [] : [{ selected, score, firstSolid: ccw === (volume < 0) }]
    })
    const best = candidates.sort((a, b) => b.score - a.score || Math.min(...a.selected.map(b => b.index)) - Math.min(...b.selected.map(b => b.index)))[0]
    if (!best) { unresolved.push(center); continue }
    best.selected.forEach((b, i) => { b.wedge = { center, kind: (i === 0) === best.firstSolid ? 'solid' : 'hashed' } })
  }
  return unresolved
}

/** SVG geometry for both the live and portable drawings; the narrow end always starts at the stereocenter. */
export function wedgePath(bond: DepictBond, bondPx: number): string {
  const [x1, y1, x2, y2] = bond.segments[0]
  const start = bond.wedge!.center === bond.a
  const [x, y, dx, dy] = start ? [x1, y1, x2 - x1, y2 - y1] : [x2, y2, x1 - x2, y1 - y2]
  const length = Math.hypot(dx, dy)
  const halfWidth = Math.min(bondPx * 0.095, length * 0.19)
  const acrossX = -dy * halfWidth / length, acrossY = dx * halfWidth / length
  const point = (t: number, side: number): string => (x + t * (dx + side * acrossX)).toFixed(3) + ' ' + (y + t * (dy + side * acrossY)).toFixed(3)
  if (bond.wedge!.kind === 'solid') return 'M' + point(0, 0) + 'L' + point(1, -1) + 'L' + point(1, 1) + 'Z'
  return Array.from({ length: 6 }, (_, i) => {
    const t = (i + 0.4) / 5.4
    return 'M' + point(t, -1) + 'L' + point(t, 1)
  }).join(' ')
}
