"""Independently re-read Aula's drawings. With npm ci done, run
uv run --with rdkit==2026.9.3 python scripts/dev/verify-tetrahedral.py
RDKit is a verifier only. Its 2D Molfile reader receives the coordinates and
wedges, without the original SMILES atom parity or any calculated CIP labels.
"""
import json
import subprocess
import tempfile
from pathlib import Path

from rdkit import Chem, rdBase

ROOT = Path(__file__).resolve().parents[2]
SEEDS = [
    'N[C@@H](C)C(=O)O', 'N[C@H](C)C(=O)O', '[C@@H](N)(C)C(=O)O',
    'C[C@H](O)C(=O)O', 'F[C@](Cl)(Br)I', 'F[C@@](Cl)(Br)I',
    'C[C@H](O)[C@@H](O)C', 'O[C@H]1COCC1', 'C1COC[C@@H]1O',
    'CC[C@H]1CC[C@@H]1O', 'O[C@]12COCC1CC2', 'O[C@@]1(C)COCC1',
    'N[C@@H](Cc1ccccc1)C(=O)O', '[2H][C@H](F)Cl',
    'OC[C@H]1O[C@@H](O)[C@H](O)[C@@H](O)[C@@H]1O',
]
OMIT = {'F[C@](O)(CC*)CCC', 'F[C@](O)(c1ccccc1)C1=CC=CC=C1', 'C[C@H](O)C', '[Pt@SP1](Cl)(Br)(I)F'}
EXTRA = {'[H][C@@](N)(C)C(=O)O', 'O[C@H]%12COCC%12', 'O[C@TH1]1(C)COCC1', 'CC>>N[C@@H](C)C(=O)O'}
DRIVER = """
import { readFileSync } from 'node:fs'
import { parseStructure, withExplicitHydrogens } from './src/engine/chem/smiles'
import { layoutStructure } from './src/engine/chem/structure-layout'
import { depictStructure } from './src/engine/chem/structure-depict'
for (const smiles of JSON.parse(readFileSync(0, 'utf8'))) {
  for (const style of ['skeletal','condensed','expanded']) for (const orientation of ['normal','mirror','rotate']) {
    const parsed = parseStructure(smiles)
    const mol = style === 'expanded' ? withExplicitHydrogens(parsed.molecule) : parsed.molecule
    const layout = layoutStructure(mol, { straight: style !== 'skeletal' })
    if (orientation !== 'normal') layout.pos = layout.pos.map(([x, y]) => orientation === 'mirror' ? [-x, y] : [-y, x])
    const d = depictStructure(mol, layout, { style, species: parsed.species })
    const atoms = mol.atoms.map((a, i) => [a.element, d.atoms[i].x, -d.atoms[i].y, a.isotope, a.charge])
    const bonds = mol.bonds.map((b, i) => {
      const w = d.bonds.find(drawn => drawn.index === i)?.wedge
      return w ? [w.center, w.center === b.a ? b.b : b.a, b.order, w.kind === 'solid' ? 1 : 6] : [b.a, b.b, b.order, 0]
    })
    console.log(JSON.stringify({ smiles, style, orientation, atoms, bonds, omitted: d.unresolvedStereo }))
  }
}
"""


def read_drawing(atoms, bonds):
    lines = ['Aula', '  Aula    01010012002D', '', f'{len(atoms):3}{len(bonds):3}  0  0  0  0            999 V2000']
    for element, x, y, _, _ in atoms:
        lines.append(f'{x/40:10.4f}{y/40:10.4f}{0:10.4f} {element:<3} 0  0  0  0  0  0  0  0  0  0  0  0')
    for a, b, order, stereo in bonds:
        lines.append(f'{a+1:3}{b+1:3}{4 if order == 1.5 else order:3}{stereo:3}  0  0  0')
    for i, (_, _, _, isotope, charge) in enumerate(atoms, 1):
        if isotope:
            lines.append(f'M  ISO  1{i:4}{isotope:4}')
        if charge:
            lines.append(f'M  CHG  1{i:4}{charge:4}')
    return Chem.MolFromMolBlock('\n'.join(lines + ['M  END', '']), sanitize=True, removeHs=True)


def main():
    examples = set(SEEDS) | EXTRA | OMIT
    for i, source in enumerate(SEEDS):
        examples.update(Chem.MolToRandomSmilesVect(Chem.MolFromSmiles(source), 18, randomSeed=170 + i))
    with tempfile.TemporaryDirectory() as folder:
        driver = Path(folder) / 'read-aula.cjs'
        build = """require('esbuild').buildSync({
          stdin: { contents: require('node:fs').readFileSync(0, 'utf8'), resolveDir: process.cwd() },
          bundle: true, platform: 'node', format: 'cjs', tsconfig: 'tsconfig.base.json', outfile: process.argv[1]
        })"""
        subprocess.run(['node', '-e', build, driver], input=DRIVER, cwd=ROOT, text=True, check=True)
        rows = subprocess.run(['node', driver], input=json.dumps(sorted(examples)), capture_output=True, text=True, check=True).stdout
    drawn = set()
    passed = omitted = 0
    for row in rows.splitlines():
        d = json.loads(row)
        smiles = d['smiles']
        if d['omitted']:
            omitted += 1
            continue
        wanted = Chem.MolFromSmiles(smiles.replace('>>', '.'))
        original = Chem.MolToSmiles(wanted)
        assert smiles not in OMIT, d
        marked = {bond[0] for bond in d['bonds'] if bond[3]}
        assert len(marked) == len(Chem.FindMolChiralCenters(wanted, includeUnassigned=False)), d
        for bonds in (d['bonds'], reversed(d['bonds'])):
            decoded = read_drawing(d['atoms'], list(bonds))
            assert decoded is not None and Chem.MolToSmiles(decoded) == original, (smiles, d['style'], d['orientation'])
        drawn.add(smiles)
        passed += 1
    assert set(SEEDS) | EXTRA <= drawn, (set(SEEDS) | EXTRA) - drawn
    print(f'RDKit {rdBase.rdkitVersion}: {passed} verified projections, {omitted} withheld; {len(examples)} source notations.')


if __name__ == '__main__':
    main()
