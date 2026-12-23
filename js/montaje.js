// De piezas imprimibles a escena: el regalo montado o las piezas sobre la cama de la impresora.
import * as T from 'three';
import { toGeometry } from './solido.js';
import { escena, materiales, reparto, nombreColor, ACABADO } from './estilos.js';
export const MM = 1 / 45; // 45 mm = 1 unidad de escena
const Z = new T.Matrix4().makeRotationX(-Math.PI / 2).premultiply(new T.Matrix4().makeScale(MM, MM, MM));

export function montar(built, modelo, estilo, pal, { cama = 0, luz = true } = {}) {
  const M = materiales(modelo, estilo, pal), root = new T.Group(), bb = new T.Box3(), plan = cama ? repartir(built, cama) : null, extra = [], on = luz && built.luz && !plan;
  built.pieces.forEach((p, i) => { const h = new T.Group(); h.matrixAutoUpdate = false; h.matrix.copy(Z).multiply(plan ? plan.at[i] : p.pose); const add = (g, m) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; h.add(o); };
    if (p.show) { const m = M('pantalla').clone(); if (on) { m.emissive.set('#ffffff'); m.emissiveMap = p.glow; m.emissiveIntensity = 2.3; } extra.push(m); add(p.show, m); }
    else p.parts.forEach(q => { q.geo ||= toGeometry(q, p.crease); const m = M(q.role); if (p.brilla) m.emissiveIntensity = on ? 6 : 0; add(q.geo, m); });
    root.add(h); bb.union(new T.Box3(new T.Vector3(...p.min), new T.Vector3(...p.max)).applyMatrix4(h.matrix)); });
  if (built.tallos && !plan) { ramas(root, built.tallos, extra); bb.expandByPoint(new T.Vector3(0, built.tallos * MM + 1.75, 0)); }
  if (plan) { const m = new T.MeshStandardMaterial({ color: '#3a404b', roughness: .85 }), W = cama * MM, linea = new T.LineBasicMaterial({ color: '#7d8798' }), rej = []; extra.push(m, linea); for (let i = 0; i <= 11; i++) { const a = (i / 11 - .5) * W, b = W / 2; rej.push(-b, 0, a, b, 0, a, a, 0, -b, a, 0, b); } for (let n = 0; n < plan.count; n++) { const q = new T.Mesh(new T.BoxGeometry(W, .05, W), m); q.position.set(n * (cama + 20) * MM, -.03, 0); q.receiveShadow = true; q.userData.propia = true; root.add(q); bb.expandByObject(q); const l = new T.LineSegments(new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(rej, 3)), linea); l.position.set(q.position.x, -.003, 0); l.userData.propia = true; root.add(l); } }
  const s = bb.getSize(new T.Vector3()), c = bb.getCenter(new T.Vector3()), E = escena(modelo, estilo, pal, on), g = { group: root, pal: { ...pal, c: pal.a, w: pal.m, sky: E.sky, ground: E.ground }, mood: E.mood, gloss: E.gloss, view: { ...built.view, r: Math.hypot(Math.max(s.x, s.z * .8), s.y) * .5, y: c.y }, plan };
  if (plan) { root.position.x = -c.x; root.position.y = .06; const inner = root; g.group = new T.Group(); g.group.add(inner); g.view = { az: 0, el: 48, r: Math.max(s.x * .62, s.z * .78), y: 0 }; }
  if (plan) Object.assign(g, { mood: 'day', gloss: .8 }), Object.assign(g.pal, { sky: '#cfd5e0', ground: '#dfe3ea' });
  g.dispose = () => { M.dispose(); extra.forEach(m => m.dispose()); root.traverse(o => { if (o.userData.propia) o.geometry.dispose(); }); }; return g;
}
export const soltar = built => built?.pieces.forEach(p => { p.show?.dispose(); p.glow?.dispose(); p.parts.forEach(q => { q.geo?.dispose(); q.geo = null; }); });
/** Ramas secas de atrezo: no se imprimen, solo dan escala al florero. */
function ramas(root, z, extra) {
  let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, mat = c => { const m = new T.MeshStandardMaterial({ color: c, roughness: .85 }); extra.push(m); return m; }, tallo = mat('#8d8a5c'), flor = ['#f2e3cf', '#e9c9b0', '#d9a68a'].map(mat), put = (g, m, p) => { const q = new T.Mesh(g, m); if (p) q.position.set(...p); q.castShadow = true; q.userData.propia = true; root.add(q); };
  for (let i = 0; i < 7; i++) { const a = r() * 6.28, l = .5 + r() * .6, h = 1.4 + r(), y = z * MM - .5, c = new T.CatmullRomCurve3([[0, y, 0], [Math.cos(a) * l * .2, y + h * .5, Math.sin(a) * l * .2], [Math.cos(a) * l * .8, y + h, Math.sin(a) * l * .8]].map(q => new T.Vector3(...q))); put(new T.TubeGeometry(c, 24, .012, 8), tallo); for (let j = 0; j < 16; j++) { const p = c.getPoint(.55 + r() * .45), d = .05 + r() * .2; put(new T.SphereGeometry(.022 + r() * .03, 12, 8), flor[j % 3], [p.x + (r() - .5) * d * 2, p.y + (r() - .3) * d, p.z + (r() - .5) * d * 2]); } }
}
/** Reparte las piezas por camas, en filas y con 8 mm entre ellas. */
export function repartir(built, bed = 220) {
  const U = built.pieces.map((p, i) => ({ i, w: p.size[0], d: p.size[1], cx: (p.min[0] + p.max[0]) / 2, cy: (p.min[1] + p.max[1]) / 2 })).sort((a, b) => b.d - a.d), pad = 8, plates = [];
  for (const u of U) { let ok = false; for (const pl of plates) { for (const row of pl.rows) if (row.w + pad + u.w <= bed && u.d <= row.d) { u.x = row.w + pad; u.y = row.y; row.w += pad + u.w; u.pl = pl; ok = true; break; } if (!ok) { const y = pl.h + pad; if (y + u.d <= bed) { pl.rows.push({ y, d: u.d, w: u.w }); u.x = 0; u.y = y; pl.h = y + u.d; u.pl = pl; ok = true; } } if (ok) break; } if (!ok) { const pl = { rows: [{ y: 0, d: u.d, w: u.w }], h: u.d, n: plates.length }; plates.push(pl); u.x = u.y = 0; u.pl = pl; } }
  plates.forEach(p => { p.w = Math.max(...p.rows.map(r => r.w)); }); const at = []; for (const u of U) at[u.i] = new T.Matrix4().makeTranslation(u.x + u.w / 2 - u.cx - u.pl.w / 2 + u.pl.n * (bed + 20), u.y + u.d / 2 - u.cy - u.pl.h / 2, 0);
  return { at, count: plates.length, cabe: built.pieces.every(p => p.size[0] <= bed && p.size[1] <= bed) };
}

// Peso: ajustado con 13 piezas laminadas (0,2 mm, 2 paredes, 15 % de relleno); el error medio fue del 6 %. La pantalla de la lámpara va maciza.
const RITMO = { Pantalla: 30, Base: 33, Plano: 18.5, Soporte: 33, Florero: 26, 'Caja del cielo': 25, Difusor: 31, Retrato: 28, Marco: 29 };
/** Ficha de impresión: medidas, peso aproximado, colores y avisos. */
export function ficha(built, modelo, estilo, pal, cama = 220) {
  const R = reparto(modelo, estilo, pal), piezas = built.pieces.map(p => { const V = p.body.vol, sh = p.solid ? V : Math.min(V, (p.check.area - p.check.flat) * .85 + p.check.flat * .7), g = 1.24e-3 * (sh + (V - sh) * .15); return { n: p.name, mm: p.size.map(x => Math.round(x)), g, h: g / (RITMO[p.name] || 26), roles: [...new Set(p.parts.map(q => q.role))], cerrada: p.check.closed, cuerpos: p.check.bodies }; });
  const col = new Map(); built.pieces.forEach(p => p.parts.forEach(q => { const c = R[q.role], k = c.hex + c.fin; if (!col.has(k)) col.set(k, { hex: c.hex, nombre: p.brilla || p.show ? 'blanco' : nombreColor(c.hex), acabado: ACABADO[c.fin] || 'PLA', usos: new Set() }); col.get(k).usos.add(c.n); }));
  return { piezas, gramos: piezas.reduce((s, p) => s + p.g, 0), horas: piezas.reduce((s, p) => s + p.h, 0), colores: [...col.values()].map(c => ({ ...c, usos: [...c.usos] })), cabe: built.pieces.every(p => p.size[0] <= cama && p.size[1] <= cama && p.size[2] <= 250), avisos: built.avisos || [] };
}
