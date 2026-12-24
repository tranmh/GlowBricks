import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { BUILTIN, resolveBuild } from '../src/engine/index.js';
import { PieceSet } from '../src/web/pieces.js';

/** Where every brick is drawn, as text. */
function places(set: PieceSet): string[] {
  const out: string[] = [];
  const matrix = new THREE.Matrix4();
  set.group.traverse((node) => {
    if (!(node instanceof THREE.InstancedMesh)) return;
    for (let i = 0; i < node.count; i++) {
      node.getMatrixAt(i, matrix);
      out.push(matrix.elements.map((v) => v.toFixed(3)).join());
    }
  });
  return out.sort();
}

describe('PieceSet', () => {
  it('puts lifted pieces back in place when the unit is shown anew', () => {
    const { pieces } = resolveBuild(BUILTIN.build('tower')!, BUILTIN);
    const set = new PieceSet(new THREE.MeshStandardMaterial());
    set.set('a', pieces, BUILTIN);
    const before = places(set);
    expect(before).toHaveLength(pieces.length);
    set.lift('a', Float32Array.from(pieces, (_, i) => (i % 3 ? 4 : -1)));
    expect(places(set)).not.toEqual(before);
    set.set('a', pieces, BUILTIN);
    expect(places(set)).toEqual(before);
  });
});
