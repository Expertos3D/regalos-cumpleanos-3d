// Une las mallas por material: lo necesita el trazado de rayos.
import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function parts(mesh) {
  const g0 = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry, multi = Array.isArray(mesh.material);
  const take = (from, count) => {
    const g = new T.BufferGeometry();
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = g0.attributes[k]; g.setAttribute(k, new T.BufferAttribute(a ? new Float32Array(a.array.slice(from * n, (from + count) * n)) : new Float32Array(count * n), n)); }
    return g;
  };
  return multi ? g0.groups.map(q => [mesh.material[q.materialIndex], take(q.start, q.count)]) : [[mesh.material, take(0, g0.attributes.position.count)]];
}
/** keep(mesh) === true deja la malla aparte. */
export function bake(root, keep) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), out = new T.Group();
  root.traverse(o => {
    if (!o.isMesh || keep?.(o)) return;
    const m = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld), flip = m.determinant() < 0;
    for (const [mat, g] of parts(o)) {
      g.applyMatrix4(m);
      if (flip) for (const a of Object.values(g.attributes)) { const n = a.itemSize, d = a.array; for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) { const p = (i + 1) * n + k, q = (i + 2) * n + k, t = d[p]; d[p] = d[q]; d[q] = t; } }
      const key = mat.uuid + (o.userData.noShadow ? '-' : '+'); if (!by.has(key)) by.set(key, { mat, sh: !o.userData.noShadow, list: [] }); by.get(key).list.push(g);
    }
  });
  for (const { mat, sh, list } of by.values()) { const q = new T.Mesh(mergeGeometries(list), mat); list.forEach(g => g.dispose()); q.castShadow = sh; q.receiveShadow = true; q.name = mat.name; out.add(q); }
  return out;
}
export const free = root => root.traverse(o => o.isMesh && o.geometry.dispose());
