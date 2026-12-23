// Cinco regalos que nacen de un recuerdo: foto, lugar, voz, cielo y retrato. Milímetros, listos para imprimir y sin soportes.
import * as T from 'three';
import { MF, CS, scope, nz, rect, ngon, cyl, box, lathe, slab, wrapText, wrapCurva, ringText, piece, seg, icon } from './solido.js';
import { flat, flatFit } from './texto.js';
import { chart } from './cielo.js';

const TAU = Math.PI * 2, at = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z), rot = (x, y = 0, z = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(x * Math.PI / 180, y * Math.PI / 180, z * Math.PI / 180));
const own = (v, t) => new MF(new (MF.cube([1, 1, 1]).getMesh().constructor)({ numProp: 3, vertProperties: v, triVerts: t instanceof Uint32Array ? t : new Uint32Array(t) })).translate(0, 0, 0);
export const MIN_LETRA = 3;

/** Una línea de texto, con silueta opcional a la izquierda, ajustada a un ancho. */
function rotulo(o, text, width, max, sil) {
  const track = .1, s0 = sil ? 1.55 : 0, i1 = sil ? icon(sil, 1) : null, free = (width - (i1 ? 0 : 0)), one = flat(o.font, text || ' ', 1, { track }).w, extra = i1 ? i1.w * s0 + .75 : 0, size = Math.min(max, free / Math.max(.01, one + (text ? extra : 0))), f = flat(o.font, text || ' ', size, { track });
  if (!i1) return { polys: f.polys, w: f.w, size }; const ic = icon(sil, size * s0), iw = ic.w, gap = text ? size * .75 : 0, total = iw + gap + (text ? f.w : 0), dx = total / 2 - (text ? f.w : 0) / 2, ix = -total / 2 + iw / 2;
  return { polys: [...(text ? f.polys.map(p => p.map(([x, y]) => [x + dx, y])) : []), ...ic.cs.translate(ix, -size * (s0 - 1) / 2).toPolygons()], w: total, size };
}
/** Texto recto en la cara frontal de un cuerpo: y = plano del frente. */
const frente = (r, y, z, out = .7, sink = .6) => nz(r.polys).offset(.05, 'Miter', 2).extrude(out + sink).rotate(90, 0, 0).translate(0, y + sink, z);
const silueta = (forma, R) => forma === 'cuadrado' ? rect(2 * R, 2 * R, R * .14) : forma === 'hexagono' ? nz([ngon(6, R - 4)]).offset(4 * .97, 'Round', 2, 40) : CS.circle(R, 220);
const suelo = (forma, R) => forma === 'hexagono' ? (R - 4) * .866 + 3.9 : R;
/** Soporte con ranura y una o dos líneas al frente. */
function soporte(o, { w, d, h, cut, lines }) {
  const L = lines.filter(l => l[0] || l[1]).map(([t, s, m]) => rotulo(o, t, w - 16, m, s)), body = slab(rect(w, d, 9), h, 1.6).subtract(cut), tot = L.reduce((s, l) => s + l.size, 0) + (L.length - 1) * 2.4; let z = (h - .6) / 2 + tot / 2; const txt = L.map(l => { z -= l.size; const m = frente(l, -d / 2, z); z -= 2.4; return m; });
  return { body, txt: txt.length ? MF.union(txt) : null, min: Math.min(9, ...L.map(l => l.size)) };
}
const avisoLetra = m => m < MIN_LETRA ? ['El texto es largo: las letras quedan de ' + m.toFixed(1).replace('.', ',') + ' mm y pueden perderse al imprimir. Acórtalo o elige un tamaño mayor.'] : [];

/** Luminosidad 0…1 de un lienzo reducido a w × h, con el contraste estirado. */
function tonos(photo, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(photo, 0, 0, w, h); const d = g.getImageData(0, 0, w, h).data, L = new Float32Array(w * h); for (let i = 0; i < L.length; i++) L[i] = (.2126 * d[i * 4] + .7152 * d[i * 4 + 1] + .0722 * d[i * 4 + 2]) / 255;
  const s = L.slice().sort(), lo = s[s.length * .01 | 0], hi = s[s.length * .99 | 0]; for (let i = 0; i < L.length; i++) L[i] = Math.min(1, Math.max(0, (L[i] - lo) / (hi - lo || 1))); return L;
}
/** Contorno cerrado con N puntos a distancias iguales; el frente cae en N / 2. */
function curva(forma, R, N) {
  const M = 4096, P = [], n = 4.5; for (let i = 0; i <= M; i++) { const a = i / M * TAU - Math.PI, s = Math.sin(a), c = Math.cos(a), r = forma === 'cuadrado' ? R * .93 / (Math.abs(s) ** n + Math.abs(c) ** n) ** (1 / n) : R; P.push([r * s, -r * c]); }
  const L = [0]; for (let i = 1; i <= M; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const out = [], tot = L[M]; for (let i = 0, k = 0; i < N; i++) { const t = i / N * tot; while (L[k + 1] < t) k++; const f = (t - L[k]) / (L[k + 1] - L[k] || 1); out.push([P[k][0] + (P[k + 1][0] - P[k][0]) * f, P[k][1] + (P[k + 1][1] - P[k][1]) * f]); }
  const nrm = out.map((_, i) => { const a = out[(i + N - 1) % N], b = out[(i + 1) % N], x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; }); return { pts: out, nrm, len: tot };
}

let pantalla0 = {}; // al cambiar solo el texto se aprovecha la pantalla ya calculada
export const FORMATO_LAMPARA = a => Math.min(1.75, Math.max(.78, a));
/** Lámpara de foto: la imagen está en el grosor de la pantalla blanca y aparece al encender la luz. */
export function lampara(o) {
  const k = o.k || 1, R = 46 * k, H = 118 * k, px = o.draft ? 1.2 : .5, min = .8, max = 3, probe = curva(o.forma, R - 3, 64).len, NT = Math.round(probe * 1.05 / px / 4) * 4, clave = o.clave && [o.clave, k, o.forma, o.draft].join(), NZ = Math.round(H / px), C = curva(o.forma, R - 3, NT), asp = FORMATO_LAMPARA(o.photo.width / o.photo.height), pw = Math.min(Math.round(NT * .7), Math.round(asp * H / (C.len / NT))), L = tonos(o.photo, pw, NZ), x0 = Math.round((NT - pw) / 2), th = new Float32Array(NT * (NZ + 1)), edge = NT * .05, lista = clave && pantalla0.clave === clave ? pantalla0.s : null, s = lista || tubo();
  function tubo() { for (let j = 0; j <= NZ; j++) for (let i = 0; i < NT; i++) { const x = i - x0, y = Math.min(NZ - 1, NZ - j), e = Math.min(1, Math.max(0, Math.min(x, pw - 1 - x) / edge)), v = x >= 0 && x < pw ? L[y * pw + x] : .72, l = v * e + .72 * (1 - e); th[j * NT + i] = j * px < 3 || (NZ - j) * px < 2.4 ? 2.2 : min + (max - min) * (1 - l); }
  const N = NT * (NZ + 1), v = new Float32Array(N * 6), t = new Uint32Array(NT * NZ * 12 + NT * 12), tex = new Uint8Array(N * 4); let q = 0;
  for (let j = 0; j <= NZ; j++) for (let i = 0; i < NT; i++) { const a = j * NT + i, [x, y] = C.pts[i], [nx, ny] = C.nrm[i], z = j / NZ * H; v.set([x + nx * th[a], y + ny * th[a], z], a * 3); v.set([x, y, z], (N + a) * 3); const b = Math.exp(-.92 * (th[a] - min)); tex.set([255 * b, 255 * b * (.62 + .3 * b), 255 * b * (.3 + .42 * b), 255], a * 4); }
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NT; i++) { const a = j * NT + i, b = j * NT + (i + 1) % NT, d = a + NT, e = b + NT; t.set([a, b, e, a, e, d, N + a, N + e, N + b, N + a, N + d, N + e], q); q += 12; } for (let i = 0; i < NT; i++) { const a = i, b = (i + 1) % NT, d = NZ * NT + i, e = NZ * NT + b; t.set([a, N + a, N + b, a, N + b, b, d, e, N + e, d, N + e, N + d], q); q += 12; }
  const p0 = piece('Pantalla', [['pantalla', own(v, t)]], { pose: at(0, 0, 20), probe: false }), P = [], U = [], I = []; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NT; i++) { const a = (j * NT + i % NT) * 3; P.push(v[a], v[a + 1], v[a + 2]); U.push((i + .5) / NT, (j + .5) / (NZ + 1)); } for (let j = 0; j < NZ; j++) for (let i = 0; i < NT; i++) { const a = j * (NT + 1) + i; I.push(a, a + 1, a + NT + 2, a, a + NT + 2, a + NT + 1); }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals(); const map = new T.DataTexture(tex, NT, NZ + 1); map.colorSpace = T.SRGBColorSpace; map.wrapS = T.RepeatWrapping; map.minFilter = map.magFilter = T.LinearFilter; map.needsUpdate = true; p0.show = geo.toNonIndexed(); p0.glow = map; p0.solid = true; return p0; }
  if (clave) pantalla0 = { clave, s };
  const in2 = nz([curva(o.forma, R - 3, 160).pts]), out2 = in2.offset(8, 'Round', 2, 80), base = slab(out2, 24, 2).subtract(in2.offset(max + .35, 'Round', 2, 80).extrude(8).translate(0, 0, 20)).subtract(in2.offset(-3, 'Round', 2, 80).extrude(30).translate(0, 0, 3)).subtract(box(9, 60, 6).translate(0, R - 6, 3)), plano = o.forma === 'cuadrado', r = rotulo(o, o.text, plano ? R * 1.42 : R * 1.78, 6.4 * Math.min(1.1, k), o.icono), K = plano ? curva(o.forma, R - 3, 720) : null, name = r.w > .5 ? (plano ? wrapCurva(r.polys, K.pts.map(([x, y], i) => [x + 8 * K.nrm[i][0], y + 8 * K.nrm[i][1]]), K.nrm, 11.5 - r.size / 2, .8, .7) : wrapText({ polys: r.polys }, R + 5, 11.5 - r.size / 2, .8, .7)) : null;
  return { pieces: [s, piece('Base', [['base', base], ...(name ? [['letras', name]] : [])], {})], view: { az: 0, el: 7 }, luz: true, avisos: avisoLetra(r.size) };
}

const dir = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) > 0, ccw = p => dir(p) ? p : [...p].reverse(), cw = p => dir(p) ? [...p].reverse() : p;
const ANCHO = { motorway: 1.9, trunk: 1.8, primary: 1.7, secondary: 1.5, tertiary: 1.2, residential: .85, unclassified: .85, living_street: .7, pedestrian: .6, raceway: 2.2, track: .5, footway: .4 };
/** Relieve de un lugar real con datos de OpenStreetMap (ODbL). */
/** Polígonos de mar a partir de la línea de costa de OSM (tierra a la izquierda, agua a la derecha), dentro de un cuadrado de lado 2H. */
function mar(lineas, H) {
  const L = lineas.map(l => [...l]), eq = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6; for (let i = 0; i < L.length; i++) for (let j = 0; j < L.length; j++) if (i !== j && L[i] && L[j] && eq(L[i][L[i].length - 1], L[j][0]) && !eq(L[i][0], L[i][L[i].length - 1])) { L[i] = L[i].concat(L[j].slice(1)); L[j] = null; j = -1; }
  const per = ([x, y]) => Math.abs(y - H) < 1e-6 ? x + H : Math.abs(x - H) < 1e-6 ? 2 * H + H - y : Math.abs(y + H) < 1e-6 ? 4 * H + H - x : 6 * H + y + H, esq = [[H, H], [H, -H], [-H, -H], [-H, H]], T = [], islas = [];
  for (const l of L.filter(Boolean)) { if (eq(l[0], l[l.length - 1]) && l.every(([x, y]) => Math.max(Math.abs(x), Math.abs(y)) < H)) { islas.push(ccw(l.slice(0, -1))); continue; } let t = null;
    for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]], d = [b[0] - a[0], b[1] - a[1]]; let u = 0, v = 1; for (const [p, q] of [[-d[0], a[0] + H], [d[0], H - a[0]], [-d[1], a[1] + H], [d[1], H - a[1]]]) { if (!p) { if (q < 0) u = 2; } else if (p < 0) u = Math.max(u, q / p); else v = Math.min(v, q / p); } if (u >= v) continue; const at = k => [a[0] + d[0] * k, a[1] + d[1] * k]; if (u > 0) t = [at(u)]; else if (!t) t = i === 1 ? null : [a]; if (!t) continue; t.push(at(v)); if (v < 1) { if (t.length > 1) T.push({ p: t, a: per(t[0]), b: per(at(v)) }); t = null; } } }
  const R = []; while (T.length) { const s = T.shift(), r = [...s.p]; let b = s.b; for (let n = 0; n < 200; n++) { const c = [s, ...T].map(q => ({ q, d: ((q.a - b) % (8 * H) + 8 * H) % (8 * H) })).sort((x, y) => x.d - y.d)[0]; esq.map((e, i) => ({ e, d: ((2 * H * (i + 1) - b) % (8 * H) + 8 * H) % (8 * H) })).filter(x => x.d < c.d).sort((x, y) => x.d - y.d).forEach(x => r.push(x.e)); if (c.q === s) break; r.push(...c.q.p); b = c.q.b; T.splice(T.indexOf(c.q), 1); } R.push(ccw(r)); }
  if (!R.length && !islas.length) return null; let m = R.length ? nz(R) : CS.square([2 * H, 2 * H], true); if (islas.length) m = m.subtract(nz(islas)); return m;
}
export function lugar(o) {
  const kk = o.k || 1, R = 66 * kk, rim = 9, IN = R - rim, [lat, lon] = o.center, k = IN / o.radius, kx = 111320 * Math.cos(lat * Math.PI / 180) * k, ky = 110540 * k, P = r => r.map(([x, y]) => [(x - lon) * kx, (y - lat) * ky]), S = silueta(o.forma, R), inn = S.offset(-rim, 'Round', 2, 60), clip = inn.offset(-.3, 'Round', 2, 60), reach = IN * 1.42, groups = new Map(), redondo = !o.forma || o.forma === 'disco';
  for (const [h, r, holes] of o.map.b) { const p = P(r); if (p.every(([x, y]) => Math.hypot(x, y) > reach)) continue; const q = Math.max(1.6, Math.min(13, Math.round((h * k * 2.6 - .8) / .4) * .4)); if (!groups.has(q)) groups.set(q, []); groups.get(q).push(ccw(p), ...(holes || []).map(x => cw(P(x)))); }
  const quads = []; for (const [t, l] of o.map.r) { const w = (ANCHO[t] || .6) / 2, p = P(l); for (let i = 1; i < p.length; i++) { const [a, b] = [p[i - 1], p[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < .02 || Math.min(Math.hypot(...a), Math.hypot(...b)) > reach + 3) continue; const ux = (b[0] - a[0]) / d * w, uy = (b[1] - a[1]) / d * w; quads.push([[a[0] - ux + uy, a[1] - uy - ux], [b[0] + ux + uy, b[1] + uy - ux], [b[0] + ux - uy, b[1] + uy + ux], [a[0] - ux - uy, a[1] - uy + ux]]); } }
  const streets = quads.length ? nz(quads) : CS.circle(.01), plantas = [...groups].map(([h, l]) => [h, nz(l).offset(.08, 'Miter', 2).subtract(streets).offset(-.2, 'Miter', 2).offset(.2, 'Miter', 2).intersect(clip).simplify(.04)]).filter(x => !x[1].isEmpty()), blocks = plantas.map(([h, c]) => c.extrude(h + .6).translate(0, 0, 2.4)), G0 = o.map.g.length ? nz(o.map.g.map(P).map(ccw)).subtract(streets).intersect(clip) : null, costa = o.map.c?.length ? mar(o.map.c.map(P), IN * 1.05) : null, aguas = [...(o.map.w.length ? [nz(o.map.w.map(P).map(ccw))] : []), ...(costa ? [costa] : [])], playa = o.map.p?.length ? nz(o.map.p.map(P).map(ccw)).subtract(streets).intersect(clip) : null, H = icon(o.pin || 'heart', 9), pie = H.cs.translate(0, -4.5), calles = quads.length && blocks.length < 3, // debajo de casas, playa, puentes y marcador no hay agua: todo lo que sobresale se apoya entero en el disco
    firme = [pie.offset(.6, 'Round', 2, 24), ...plantas.map(x => x[1]), ...(playa ? [playa] : []), ...(calles ? [streets.intersect(clip)] : [])], A = aguas.length ? CS.union(aguas).intersect(clip).subtract(CS.union(firme)).offset(-.2, 'Round', 2, 24).offset(.2, 'Round', 2, 24).subtract(CS.union(firme)) : null, G = G0 && A ? G0.subtract(A) : G0;
  let olas = null, disc = S.extrude(3).add(S.subtract(inn).extrude(5.4)); if (A && !A.isEmpty()) { disc = disc.subtract(A.extrude(3).translate(0, 0, 2)); // el agua queda hundida un milímetro, con ondas paralelas a la orilla como en los mapas grabados
    const T = CS.square([IN * 2.2, IN * 2.2], true).subtract(A.add(S.subtract(clip))), O = []; for (let d = 1.3, s = 1.7; d < IN * 2; d += s, s *= 1.16) { const w = T.offset(d + .8, 'Round', 2, 24).subtract(T.offset(d, 'Round', 2, 24)).intersect(A); if (!w.isEmpty()) O.push(w); } if (O.length) { const w = CS.union(O); disc = disc.add(w.extrude(.6).translate(0, 0, 1.9)); olas = w.extrude(.7).translate(0, 0, 2.4); } }
  const abiertas = calles ? streets.intersect(clip).extrude(1.4).translate(0, 0, 2.6) : null; // sin edificios, las calles van en relieve
  const mid = R - rim / 2, pin = pie.extrude(o.alto || 12).translate(0, 0, 2.6), ring = (t, max, where, d) => t ? ringText(flat(o.font, t, Math.min(max, flatFit(o.font, t, (R - 6) * 2.3, max, { track: .18 })), { track: .18 }), mid + d, { at: where }) : null, top = redondo ? ring(o.text, 4.6, 'top', -2.3) : null, letras = [pin, ...[top].filter(Boolean).map(c => c.extrude(1.2).translate(0, 0, 5))];
  const B = suelo(o.forma, R), tilt = 12, yc = B * Math.sin(tilt * Math.PI / 180) - 5, cz = B + 4.2 + (redondo ? 0 : 5), h = redondo ? (o.sub ? 15 : 12) : 19, cut = S.offset(.3, 'Round', 2, 60).extrude(5.9).translate(0, 0, -2.95).rotate(90 - tilt, 0, 0).translate(0, yc, cz), sop = soporte(o, { w: redondo ? Math.max(74 * kk, Math.min(108 * kk, o.sub ? flat(o.font, o.sub, 3.6).w + 19 : 0)) : Math.max(84, R * 1.45), d: 46, h, cut, lines: redondo ? [[o.sub, null, 4]] : [[o.text, null, 4.6], [o.sub, null, 3.4]] });
  const m = redondo ? Math.min(sop.min || 9, o.text ? flatFit(o.font, o.text, (R - 6) * 2.3, 4.6, { track: .18 }) : 9) : sop.min;
  return { pieces: [piece('Plano', [['fondo', disc], ...(G && !G.isEmpty() ? [['verde', G.extrude(1).translate(0, 0, 2.4)]] : []), ...(olas ? [['casas', olas]] : []), ...(playa && !playa.isEmpty() ? [['casas', playa.extrude(.9).translate(0, 0, 2.4)]] : []), ...(blocks.length ? [['casas', MF.union(blocks)]] : []), ...(abiertas ? [['casas', abiertas]] : []), ['letras', MF.union(letras)]], { pose: at(0, yc, cz).multiply(rot(90 - tilt)).multiply(at(0, 0, -2.7)), probe: false }), piece('Soporte', [['fondo', sop.body], ...(sop.txt ? [['letras', sop.txt]] : [])], {})], view: { az: 20, el: 15 }, edificios: o.map.b.length, avisos: avisoLetra(m) };
}

/** Florero de voz: el perfil es la onda de una grabación. Dentro cabe un tubo de ensayo con agua. */
export function voz(o) {
  const k = o.k || 1, H = 176 * k, n = 220, w = o.wave, pts = []; for (let i = 0; i <= n; i++) { const a = i / n * (w.length - 1), j = Math.floor(a), f = a - j; pts.push((w[j] || 0) * (1 - f) + (w[Math.min(w.length - 1, j + 1)] || 0) * f); }
  const rad = pts.map((v, i) => { const z = i / n, env = Math.min(1, z * 9 + .15) * Math.min(1, (1 - z) * 12 + .15); return 12.4 + 21 * k * v * env + 14 * Math.exp(-z * 24); }), dz = H / n; for (let i = 1; i <= n; i++) rad[i] = Math.min(rad[i], rad[i - 1] + dz * 1.05); for (let i = n - 1; i >= 0; i--) rad[i] = Math.min(rad[i], rad[i + 1] + dz * 1.6); // voladizo de 46° como máximo
  let body = lathe(rad.map((r, i) => [r, i * dz]), o.forma === 'facetas' ? 10 : 180); if (o.forma === 'torsion') body = body.warp(v => { const z = v[2] / H, a = Math.atan2(v[1], v[0]), q = Math.min(1, z * 8) * Math.min(1, (1 - z) * 10), s = 1 + .13 * q * Math.cos(5 * a + z * TAU * .8); v[0] *= s; v[1] *= s; });
  const R = 32 * Math.max(1, k * .96), foot = slab(CS.circle(R, 160), 13, 1.6), r = rotulo(o, o.text, R * 1.78, 5.4, o.icono), txt = r.w > .5 ? wrapText({ polys: r.polys }, R, 6 - r.size / 2, .8, .7) : null;
  return { pieces: [piece('Florero', [['pie', foot], ['florero', body.translate(0, 0, 12.5).subtract(cyl(H, 8.6, undefined, 96).translate(0, 0, 36))], ...(txt ? [['letras', txt]] : [])], { crease: o.forma === 'facetas' ? 20 : 32, probe: false })], view: { az: 10, el: 8 }, tallos: 12.5 + H, avisos: avisoLetra(r.size) };
}

/** Cielo encendido: cada estrella es un orificio y una tira LED la enciende. */
export function cielo(o) {
  const k = o.k || 1, R = 78 * k, D = 26, wall = 2.4, B = suelo(o.forma, R), IN = (o.forma === 'hexagono' ? B : R) - 11, S = silueta(o.forma, R), { stars, lines } = chart({ ...o, hour: o.solar }, 3.9), holes = [], web = [], hole = (x, y, q) => holes.push(cyl(wall + 2, q * .92, q * .92 + .9, seg(q)).rotate(180, 0, 0).translate(x, y, D + .6)); for (const s of stars) hole(s.x * IN, s.y * IN, Math.max(.45, 2.05 - .42 * s.mag));
  if (o.lineas !== false) { const seen = stars.map(s => [s.x * IN, s.y * IN]); for (const p of lines.flat()) { const x = p.x * IN, y = p.y * IN; if (seen.some(q => Math.hypot(q[0] - x, q[1] - y) < 1.1)) continue; seen.push([x, y]); hole(x, y, .46); }
    for (const [a, b] of lines) { const x0 = a.x * IN, y0 = a.y * IN, x1 = b.x * IN, y1 = b.y * IN, l = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / l, uy = (y1 - y0) / l, g = .42; if (l > 6) web.push([[x0 + ux * 2 - uy * g, y0 + uy * 2 + ux * g], [x0 + ux * 2 + uy * g, y0 + uy * 2 - ux * g], [x1 - ux * 2 + uy * g, y1 - uy * 2 - ux * g], [x1 - ux * 2 - uy * g, y1 - uy * 2 + ux * g]]); } }
  const shell = S.extrude(D).subtract(S.offset(-2.4, 'Round', 2, 60).extrude(D - wall)).subtract(MF.union(holes)), redondo = !o.forma || o.forma === 'disco', arriba = redondo && o.text ? ringText(flat(o.font, o.text, Math.min(5, flatFit(o.font, o.text, R * 1.5, 5, { track: .24 })), { track: .24 }), R - 9) : null, planos = [...(web.length ? [nz(web)] : []), ...(arriba ? [arriba] : [])], inlay = planos.length ? CS.union(planos).extrude(.6).translate(0, 0, D - .6).subtract(MF.union(holes)) : null;
  const dep = D + 22, cz = B + 4, cut = S.offset(.3, 'Round', 2, 60).extrude(D + .5).translate(0, 0, -D / 2 - .25).rotate(90, 0, 0).translate(0, 0, cz), sop = soporte(o, { w: Math.max(88, R * 1.12, Math.min(R * 1.75, o.sub ? flat(o.font, o.sub, 3.8).w + (redondo && o.icono ? 27 : 19) : 0)), d: dep, h: redondo ? 14 : 19, cut, lines: redondo ? [[o.sub, o.icono, 4.8]] : [[o.text, o.icono, 5], [o.sub, null, 3.6]] });
  const pose = at(0, D / 2, cz).multiply(rot(90)).multiply(at(0, 0, D)).multiply(rot(180)), diff = piece('Difusor', [['difusor', S.offset(-2.8, 'Round', 2, 60).extrude(.8)]], { pose: at(0, D / 2, cz).multiply(rot(90)).multiply(at(0, 0, D - wall - 1.2)), probe: false }); diff.brilla = true;
  return { pieces: [piece('Caja del cielo', [['caja', (inlay ? shell.subtract(inlay) : shell).rotate(180, 0, 0)], ...(inlay ? [['lineas', inlay.rotate(180, 0, 0)]] : [])], { pose, probe: false }), diff, piece('Soporte', [['soporte', sop.body], ...(sop.txt ? [['letras', sop.txt]] : [])], {})], view: { az: 18, el: 8 }, luz: true, estrellas: stars.length, avisos: avisoLetra(sop.min) };
}

/** Curvas de nivel de una rejilla (marching squares), cerradas y listas para extruir. */
function nivel(L, w, h, t, sx, sy) {
  const g = (i, j) => i < 0 || j < 0 || i >= w || j >= h ? -1 : L[j * w + i] - t, next = new Map(), pt = new Map(), key = (i, j, v) => (j + 1) * (w + 3) * 2 + (i + 1) * 2 + v, P = (i, j, v) => { const q = key(i, j, v); if (!pt.has(q)) { const a = g(i, j), b = v ? g(i, j + 1) : g(i + 1, j), f = a / (a - b); pt.set(q, [Math.min(w - 1, Math.max(0, i + (v ? 0 : f))) * sx, Math.min(h - 1, Math.max(0, j + (v ? f : 0))) * sy]); } return q; }, add = (a, b) => next.set(a, [...(next.get(a) || []), b]);
  for (let j = -1; j < h; j++) for (let i = -1; i < w; i++) { const a = g(i, j) > 0, b = g(i + 1, j) > 0, c = g(i + 1, j + 1) > 0, d = g(i, j + 1) > 0, n = a + 2 * b + 4 * c + 8 * d; if (n === 0 || n === 15) continue; const N = () => P(i, j, 0), E = () => P(i + 1, j, 1), S = () => P(i, j + 1, 0), O = () => P(i, j, 1); ({ 1: () => add(N(), O()), 2: () => add(E(), N()), 3: () => add(E(), O()), 4: () => add(S(), E()), 5: () => { add(N(), O()); add(S(), E()); }, 6: () => add(S(), N()), 7: () => add(S(), O()), 8: () => add(O(), S()), 9: () => add(N(), S()), 10: () => { add(E(), N()); add(O(), S()); }, 11: () => add(E(), S()), 12: () => add(O(), E()), 13: () => add(N(), E()), 14: () => add(O(), N()) })[n](); }
  const out = []; for (const s of next.keys()) { while (next.get(s)?.length) { const p = []; let c = s; for (let i = 0; i < 1e5; i++) { const l = next.get(c); if (!l?.length) break; p.push(pt.get(c)); c = l.pop(); if (c === s) break; } if (p.length > 2) out.push(p); } } return out;
}
export const FORMATOS = { vertical: [104, 128], horizontal: [136, 102], cuadrado: [116, 116] };
/** Retrato en capas: cuatro filamentos apilados forman la imagen. */
export function capas(o) {
  const k = o.k || 1, [W, H] = FORMATOS[o.formato || 'vertical'].map(x => x * k), g = o.draft ? .9 : .5, w = Math.round(W / g) + 1, h = Math.round(H / g) + 1, blur = a => { const b = new Float32Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let s = 0, n = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const u = x + i, v = y + j; if (u >= 0 && v >= 0 && u < w && v < h) { s += a[v * w + u]; n++; } } b[y * w + x] = s / n; } return b; }; let L = tonos(o.photo, w, h); for (let i = 0; i < (o.draft ? 1 : 3); i++) L = blur(L);
  // Umbrales: mitad niveles fijos, mitad reparto de la propia foto, para que ningún color se coma la imagen.
  const s = L.slice().sort(), q = f => s[Math.min(s.length - 1, s.length * f | 0)], mv = (o.sombra || 0) * .16, cut = [[.24, .27], [.47, .53], [.72, .79]].map(([a, b]) => Math.min(.95, Math.max(.05, a * .64 + q(b) * .36 + mv)));
  const lay = cut.map((t, i) => { const P = nivel(L, w, h, t, W / (w - 1), H / (h - 1)); if (!P.length) return null; const cs = CS.evenOdd(P).mirror([0, 1]).translate(-W / 2, H / 2).offset(.32, 'Round', 2, 12).offset(-.64, 'Round', 2, 12).offset(.32, 'Round', 2, 12).simplify(.03); return cs.isEmpty() ? null : cs.extrude(.65).translate(0, 0, 1.6 + i * .6 - .05); });
  const F = 7, frame = slab(rect(W + 2 * F, H + 2 * F, 3), 6, 1).subtract(rect(W - 1, H - 1).extrude(20).translate(0, 0, -5)).subtract(rect(W + .5, H + .5).extrude(4).translate(0, 0, -.6)), hs = o.text || o.icono ? 16 : 13, tilt = at(0, 0, hs - 3).multiply(rot(90 - 12)).multiply(at(0, H / 2 + F, 0)), sop = soporte(o, { w: Math.max(80, W * .84), d: 48, h: hs, cut: box(W + 40, 6.6, 40).rotate(12, 0, 0).translate(0, -1.2, hs - 6), lines: [[o.text, o.icono, 5]] });
  return { pieces: [piece('Retrato', [['t0', rect(W, H).extrude(1.6)], ...lay.map((m, i) => ['t' + (i + 1), m]).filter(x => x[1])], { pose: tilt, probe: false }), piece('Marco', [['marco', frame]], { pose: tilt }), piece('Soporte', [['marco', sop.body], ...(sop.txt ? [['letras', sop.txt]] : [])], {})], view: { az: 20, el: 7 }, avisos: avisoLetra(sop.min) };
}

export const MODELOS = {
  lampara: { es: 'Lámpara de foto', corto: 'Lámpara', haz: lampara, pide: 'foto', formas: { disco: 'Redonda', cuadrado: 'Cuadrada' } },
  lugar: { es: 'Mapa en relieve', corto: 'Mapa', haz: lugar, pide: 'lugar', formas: { disco: 'Redondo', cuadrado: 'Cuadrado', hexagono: 'Hexagonal' } },
  voz: { es: 'Florero de voz', corto: 'Voz', haz: voz, pide: 'voz', formas: { torno: 'Torneado', facetas: 'Facetado', torsion: 'En espiral' } },
  cielo: { es: 'Cielo encendido', corto: 'Cielo', haz: cielo, pide: 'cielo', formas: { disco: 'Redondo', cuadrado: 'Cuadrado', hexagono: 'Hexagonal' } },
  capas: { es: 'Retrato en capas', corto: 'Retrato', haz: capas, pide: 'foto', formas: { vertical: 'Vertical', horizontal: 'Horizontal', cuadrado: 'Cuadrado' } },
};
export const construir = (id, o) => scope(() => MODELOS[id].haz(o));
