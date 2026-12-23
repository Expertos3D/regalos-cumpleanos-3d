// Cuerpos imprimibles: Manifold garantiza mallas cerradas. Todo en milímetros; la cama de la impresora es z = 0.
import * as T from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { loadFont } from './texto.js';

const CDN = 'https://cdn.jsdelivr.net/npm/', VM = 'manifold-3d@4.0.0';
export let MF, CS;
let W, live = [], ready;
const track = x => { if (Array.isArray(x)) x.forEach(track); else if (x && typeof x.delete === 'function') live.push(x); return x; };
const wrap = (o, names) => names.forEach(n => { const f = o[n]; if (typeof f === 'function') o[n] = function (...a) { return track(f.apply(this, a)); }; });

export function initSolid() {
  return ready ||= (async () => {
    const m = await import(/* @vite-ignore */ CDN + VM + '/manifold.js');
    W = await m.default({ locateFile: () => CDN + VM + '/manifold.wasm' }); W.setup(); MF = W.Manifold; CS = W.CrossSection;
    // La memoria de WebAssembly no se libera sola: se anota cada cuerpo intermedio y se borra al terminar.
    const a = MF.cube([1, 1, 1]), b = CS.square([1, 1]);
    wrap(Object.getPrototypeOf(a), ['transform', 'translate', 'rotate', 'scale', 'mirror', 'warp', 'refine', 'refineToLength', 'add', 'subtract', 'intersect', 'split', 'splitByPlane', 'trimByPlane', 'slice', 'project', 'hull', 'decompose', 'simplify']);
    wrap(Object.getPrototypeOf(b), ['extrude', 'revolve', 'transform', 'translate', 'rotate', 'scale', 'mirror', 'warp', 'offset', 'simplify', 'add', 'subtract', 'intersect', 'hull', 'decompose']);
    wrap(MF, ['cube', 'cylinder', 'sphere', 'extrude', 'revolve', 'union', 'difference', 'intersection', 'hull', 'levelSet']);
    wrap(CS, ['square', 'circle', 'union', 'difference', 'intersection', 'hull', 'evenOdd', 'nonZero']);
    a.delete(); b.delete();
  })().catch(e => { ready = null; throw e; });
}
/** Montaje síncrono: lo creado dentro se borra al salir; fuera solo salen arrays normales. */
export function scope(fn) { const outer = live; live = []; try { return fn(); } finally { for (const x of live) { try { x.delete(); } catch { /* ya borrado */ } } live = outer; } }
export const liveCount = () => live.length;

// ---------------------------------------------------------------- 2D
export const nz = polys => CS.nonZero(polys);
export const rect = (w, h, r = 0) => r ? CS.square([w - 2 * r, h - 2 * r], true).offset(r, 'Round', 2, 40) : CS.square([w, h], true);
export const ngon = (n, R, a0 = 0) => Array.from({ length: n }, (_, i) => [Math.cos(a0 + i / n * 2 * Math.PI) * R, Math.sin(a0 + i / n * 2 * Math.PI) * R]);
const icons = new Map();
/** Silueta de Material Design Icons (Apache 2.0): altura 1, centrada en x, apoyada en 0. */
export function loadIcon(name) {
  if (!icons.has(name)) icons.set(name, (async () => {
    const r = await fetch(`${CDN}@mdi/svg@7.4.47/svg/${name}.svg`); if (!r.ok) throw new Error('No se ha podido cargar la silueta «' + name + '».');
    const polys = new SVGLoader().parse(await r.text()).paths.flatMap(p => p.subPaths.map(s => s.getPoints(10).map(v => [v.x, -v.y]))).filter(p => p.length > 2);
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; polys.flat().forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
    const h = y1 - y0; return { name, w: (x1 - x0) / h, polys: polys.map(p => p.map(([x, y]) => [(x - (x0 + x1) / 2) / h, (y - y0) / h])) };
  })().catch(e => { icons.delete(name); throw e; })).get(name).then(v => icons.set(name + '!', v));
  return icons.get(name);
}
export const icon = (name, h = 1, { fused = true } = {}) => { const i = icons.get(name + '!'); if (!i) throw new Error('Silueta sin cargar: ' + name);
  let cs = nz(i.polys.map(p => p.map(([x, y]) => [x * h, y * h]))); if (fused) cs = fuse(cs, Math.max(1.4, h * .07)); return { w: i.w * h, cs }; };
/** Une los trozos sueltos de una silueta con puentes en los puntos más cercanos. */
export function fuse(cs, w) {
  for (let n = 0; n < 12; n++) { const all = cs.decompose().sort((a, b) => b.area() - a.area()); if (all.length < 2) return cs; const pts = c => c.toPolygons().flat(), A = pts(all[0]); let best = [1e9]; for (const c of all.slice(1)) for (const q of pts(c)) for (const p of A) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d < best[0]) best = [d, p, q]; }
    const [d, p, q] = best, l = d || 1, ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, e = w * .8, k = w / 2; cs = cs.add(nz([[[p[0] - ux * e - uy * k, p[1] - uy * e + ux * k], [p[0] - ux * e + uy * k, p[1] - uy * e - ux * k], [q[0] + ux * e + uy * k, q[1] + uy * e - ux * k], [q[0] + ux * e - uy * k, q[1] + uy * e + ux * k]]])); }
  return cs;
}
/** Zonas que empiezan en el aire: un contorno sin nada debajo. */
export function islands(m, step = .8) {
  const b = m.boundingBox(), out = []; let prev = null; for (let z = .1; z < b.max[2]; z += step) { const cs = m.slice(z); if (prev) for (const c of cs.decompose()) if (c.area() > .3 && c.intersect(prev).isEmpty()) { const q = c.bounds(); out.push([(q.min[0] + q.max[0]) / 2, (q.min[1] + q.max[1]) / 2, z]); } prev = cs; } return out;
}
export const need = ({ fonts = [], icons: list = [] }) => Promise.all([initSolid(), ...fonts.map(loadFont), ...list.map(loadIcon)]);

// ---------------------------------------------------------------- 3D
export const seg = (R, e = .045) => Math.min(200, Math.max(12, Math.ceil(Math.PI / Math.acos(1 - Math.min(.5, e / Math.max(R, .2))) / 4) * 4));
export const cyl = (h, r0, r1 = r0, n) => MF.cylinder(h, r0, r1, n || seg(Math.max(r0, r1)));
export const ball = (r, n) => MF.sphere(r, n || seg(r));
export const box = (w, d, h) => MF.cube([w, d, h], false).translate(-w / 2, -d / 2, 0);
/** Cuerpo de torno: perfil [radio, altura] de abajo arriba. */
export const lathe = (pts, n) => MF.revolve([[...pts, [0, pts[pts.length - 1][1]], [0, pts[0][1]]].filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1])], n || seg(Math.max(...pts.map(p => p[0]))));
/** Placa con el canto superior redondeado. */
export function slab(shape, h, ch = 1.2) { const N = 4, a = [shape.extrude(h - ch)]; for (let i = 0; i < N; i++) { const t = (i + 1) / N, q = ch * (1 - Math.sqrt(Math.max(0, 1 - ((i + .5) / N) ** 2))); a.push(shape.offset(-q, 'Round', 2, 40).extrude(ch / N + .01).translate(0, 0, h - ch + ch * i / N - .005)); void t; } return MF.union(a); }
/** Texto enrollado en un cilindro: sobresale depth y entra sink. Mira al frente (−y). */
export function wrapText(t, R, z, depth = .9, sink = .6, turn = 0) {
  return nz(t.polys).extrude(depth + sink).refineToLength(1.6).warp(v => { const a = v[0] / R + turn, r = R - sink + v[2], y = v[1]; v[0] = r * Math.sin(a); v[1] = -r * Math.cos(a); v[2] = z + y; });
}
/** Texto que sigue un contorno cualquiera (puntos cerrados con su normal hacia fuera): el centro cae en el punto medio de la lista. */
export function wrapCurva(polys, pts, nrm, z, depth = .9, sink = .6) {
  const n = pts.length, m = n >> 1, S = [0]; for (let i = 1; i <= n; i++) S.push(S[i - 1] + Math.hypot(pts[i % n][0] - pts[i - 1][0], pts[i % n][1] - pts[i - 1][1]));
  return nz(polys).extrude(depth + sink).refineToLength(1.2).warp(v => { const s = Math.min(S[n] - 1e-6, Math.max(0, S[m] + v[0])); let a = 0, b = n; while (b - a > 1) { const c = a + b >> 1; if (S[c] <= s) a = c; else b = c; } const f = (s - S[a]) / (S[a + 1] - S[a] || 1), j = (a + 1) % n, mix = (l, k) => l[a][k] + (l[j][k] - l[a][k]) * f, h = v[2] - sink, y = v[1]; v[0] = mix(pts, 0) + mix(nrm, 0) * h; v[1] = mix(pts, 1) + mix(nrm, 1) * h; v[2] = z + y; });
}
/** Texto en círculo sobre un plano: at = 'top' o 'bottom'. */
export function ringText(t, R, { at = 'top', turn = 0 } = {}) {
  const out = []; for (const g of t.glyphs) { const s = g.x + g.adv / 2, a = s / (at === 'top' ? R : R) + turn, c = Math.cos(a), n = Math.sin(a);
    for (const p of g.polys) out.push(p.map(([x, y]) => { const u = x - g.adv / 2; return at === 'top' ? [(R + y) * n + u * c, (R + y) * c - u * n] : [(R - y) * n + u * c, -(R - y) * c + u * n]; })); }
  return nz(out);
}
// ---------------------------------------------------------------- montaje y control
const mesh = m => { const g = m.getMesh(), n = g.numProp, v = n === 3 ? g.vertProperties.slice() : (() => { const o = new Float32Array(g.vertProperties.length / n * 3); for (let i = 0, j = 0; i < g.vertProperties.length; i += n) { o[j++] = g.vertProperties[i]; o[j++] = g.vertProperties[i + 1]; o[j++] = g.vertProperties[i + 2]; } return o; })(); return { v, t: g.triVerts.slice() }; };

/**
 * Convierte cuerpos de color en una pieza. paint: [[papel, cuerpo], …]; cada color recorta a los anteriores,
 * así las partes encajan sin solaparse.
 */
export function piece(name, paint, { pose, bodies = 1, note, mono, crease, probe = true } = {}) {
  let list = paint.filter(p => p[1] && !p[1].isEmpty());
  const whole = MF.union(list.map(p => p[1])), low = whole.boundingBox().min[2]; list = list.map(([r, m]) => [r, m.translate(0, 0, -low)]);
  const solid = whole.translate(0, 0, -low), all = solid.decompose(), keep = all.filter(c => c.volume() > .4), b = solid.boundingBox();
  const parts = []; if (!mono) list.forEach(([role, m], i) => { const later = list.slice(i + 1).map(p => p[1]), q = later.length ? m.subtract(MF.union(later)) : m; if (!q.isEmpty() && q.volume() > .05) parts.push({ role, vol: q.volume(), ...mesh(q) }); });
  const body = { vol: solid.volume(), ...mesh(solid) };
  return { name, note, crease, parts, body, pose: pose || new T.Matrix4(), lift: low, size: [0, 1, 2].map(i => b.max[i] - b.min[i]), min: [...b.min], max: [...b.max], check: { ...inspect(body, solid.status(), keep.length, bodies), area: solid.surfaceArea(), islands: probe ? islands(solid).length : 0 } };
}
/** Control sobre la malla real: cerrada, número de cuerpos, apoyo en la cama y voladizos. */
function inspect({ v, t }, status, found, expected) {
  let over = 0, foot = 0, flat = 0; const c45 = -Math.cos(44 * Math.PI / 180);
  for (let i = 0; i < t.length; i += 3) { const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3, ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2], x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.hypot(x, y, z); if (l < 1e-9) continue; if (Math.abs(z) / l > .7) flat += l / 2;
    if (z / l < c45) { const h = (v[a + 2] + v[b + 2] + v[c + 2]) / 3; if (h < .05) foot += l / 2; else if (h > .8) over += l / 2; } }
  return { closed: status === 'NoError' || status?.value === 0, bodies: found, expected, foot, over, flat };
}

/** Normales con aristas vivas y coordenadas de textura en milímetros. */
export function toGeometry({ v, t }, crease = 32) {
  const n = t.length / 3, F = new Float32Array(n * 3), A = new Float32Array(n), cos = Math.cos(crease * Math.PI / 180), cnt = new Uint32Array(v.length / 3 + 1);
  for (let i = 0; i < n; i++) { const a = t[i * 3] * 3, b = t[i * 3 + 1] * 3, c = t[i * 3 + 2] * 3, ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2], wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2]; const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx, l = Math.hypot(x, y, z) || 1; F[i * 3] = x / l; F[i * 3 + 1] = y / l; F[i * 3 + 2] = z / l; A[i] = l; for (let k = 0; k < 3; k++) cnt[t[i * 3 + k] + 1]++; }
  for (let i = 1; i < cnt.length; i++) cnt[i] += cnt[i - 1]; const at = cnt.slice(), ring = new Uint32Array(t.length); for (let i = 0; i < t.length; i++) ring[at[t[i]]++] = i / 3 | 0;
  const P = new Float32Array(t.length * 3), N = new Float32Array(t.length * 3), U = new Float32Array(t.length * 2);
  for (let i = 0; i < t.length; i++) { const f = (i / 3 | 0) * 3, q = t[i], fx = F[f], fy = F[f + 1], fz = F[f + 2]; let x = 0, y = 0, z = 0;
    for (let j = cnt[q]; j < cnt[q + 1]; j++) { const g = ring[j] * 3; if (fx * F[g] + fy * F[g + 1] + fz * F[g + 2] > cos) { const w = A[ring[j]]; x += F[g] * w; y += F[g + 1] * w; z += F[g + 2] * w; } }
    const l = Math.hypot(x, y, z) || 1, X = v[q * 3], Y = v[q * 3 + 1], Z = v[q * 3 + 2]; P[i * 3] = X; P[i * 3 + 1] = Y; P[i * 3 + 2] = Z; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l;
    const ax = Math.abs(fx), ay = Math.abs(fy), az = Math.abs(fz); if (az >= ax && az >= ay) { U[i * 2] = X / 70; U[i * 2 + 1] = Y / 70; } else if (ax >= ay) { U[i * 2] = Y / 70; U[i * 2 + 1] = Z / 70; } else { U[i * 2] = X / 70; U[i * 2 + 1] = Z / 70; } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); return g;
}
