// Estilos: tipografía, luz y paletas. Cada acabado existe como filamento real.
import * as T from 'three';

// a: color principal, b: claro, m: textos y detalles, d: oscuro; t: cuatro tonos del retrato en capas, de oscuro a claro.
const pal = (name, sky, ground, a, b, m, d, t, fin) => ({ name, sky, ground, a, b, m, d, t: t.split(' '), fin });
export const ESTILOS = {
  luxury: { es: 'Lujo', font: 'josefin', mood: 'gala', gloss: .3, fin: { a: 'satin', b: 'stone', m: 'silk', d: 'satin' }, pals: [
    pal('Esmeralda y latón', '#cfc8b8', '#bdb5a2', '#0f4f41', '#e9dfca', '#dba94a', '#14211d', '#12241f #2c6b58 #cfa14c #f3e6c8'), pal('Medianoche y oro', '#5b678c', '#4c5778', '#27397a', '#e6dcc8', '#e3b053', '#10162c', '#10162c #34478a #c99b4e #f4e7c9'), pal('Granate y cobre', '#dcc7be', '#cbb2a8', '#74162e', '#efe0d6', '#d98a5f', '#2a1117', '#2a1117 #7d1c34 #d98a5f #f6e3d3')] },
  cute: { es: 'Tierno', font: 'comfortaa', verde: '#a9c79a', mood: 'day', gloss: .6, fin: { a: 'matte', b: 'matte', m: 'matte', d: 'matte' }, pals: [
    pal('Rosa empolvado y salvia', '#f3dcd8', '#eccdc8', '#e08f93', '#f7ebe1', '#f3c9a5', '#6d4c55', '#6d4c55 #d9828a #f0b9ac #fbeee4'), pal('Pistacho y nata', '#dfe9d8', '#d1dfc8', '#8fb080', '#fbf3e2', '#ec8a66', '#47594a', '#47594a #86a878 #f0b48c #fbf3e2'), pal('Lavanda y miel', '#e6e0f0', '#d8d0e6', '#9a84c6', '#fbf5ea', '#eeb34c', '#524a70', '#524a70 #9a84c6 #f0c07e #fbf5ea')] },
  futuristic: { es: 'Futurista', font: 'unbounded', mood: 'lab', gloss: .14, fin: { a: 'gloss', b: 'gloss', m: 'silk', d: 'gloss' }, pals: [
    pal('Base lunar', '#d7dde6', '#c5cdd9', '#2b63ff', '#f2f4f7', '#a9bad3', '#1a2233', '#1a2233 #2b56d6 #93acd6 #f2f4f7'), pal('Aurora polar', '#5d7488', '#4d6276', '#17857a', '#e6eef4', '#3fe0c5', '#101b2c', '#101b2c #1d6f7c #4ed3bd #eaf6f2'), pal('Vela solar', '#eadccf', '#dccab9', '#ff5a2b', '#f6f1ea', '#ffb27d', '#2e2420', '#2e2420 #d9481f #ffa566 #f9efe2')] },
  minimalism: { es: 'Minimalista', font: 'onest', verde: '#a9b59a', mood: 'window', gloss: .85, fin: { a: 'matte', b: 'matte', m: 'matte', d: 'matte' }, pals: [
    pal('Yeso y bermellón', '#e0dcd6', '#d4cfc7', '#d8d2c7', '#f3f0ea', '#d63f26', '#3a3733', '#3a3733 #8c857b #cfc7ba #f5f1ea'), pal('Niebla y cobalto', '#dbe1e6', '#cdd5dc', '#b7c3cd', '#eef1f3', '#1f45cf', '#2b343d', '#2b343d #6b7f92 #b9c6d2 #f1f4f6'), pal('Arena y oliva', '#e7dcca', '#dbcdb6', '#7c8650', '#f0e6d4', '#e8c98d', '#3b352a', '#3b352a #7c8650 #cbb98e #f3ead8')] },
  fantasy: { es: 'Fantasía', font: 'philosopher', mood: 'dusk', gloss: .35, fin: { a: 'silk', b: 'matte', m: 'silk', d: 'matte' }, pals: [
    pal('Bosque de luciérnagas', '#6f8f8d', '#5e7d7b', '#2f7a72', '#dfe6d6', '#f0c25e', '#13252a', '#13252a #2f7a72 #dcb75d #f6edcb'), pal('Amanecer lila', '#dccbe4', '#ccb8d7', '#7d63b8', '#f5e2dc', '#e8bd7b', '#33254d', '#33254d #7d63b8 #e6a5a0 #fbe7cf'), pal('Laguna de coral', '#b5d8dc', '#9fc8cd', '#21808d', '#f6e6d6', '#f5795b', '#113a43', '#113a43 #21808d #f5896b #fbe6cd')] },
  cyberpunk: { es: 'Cyberpunk', font: 'russo', mood: 'neon', gloss: .1, fin: { a: 'silk', b: 'satin', m: 'fluo', d: 'gloss' }, pals: [
    pal('Lluvia en el cruce', '#1a1436', '#120d28', '#5a48ad', '#d9e6f5', '#ff2e88', '#15102b', '#15102b #5a2fa0 #ff2e88 #7fe9ff'), pal('Sector ámbar', '#231914', '#19110d', '#8a5c3e', '#f0dcc4', '#ff7a1a', '#1a110b', '#1a110b #7a3414 #ff7a1a #ffe2b0'), pal('Puerto ácido', '#0f2723', '#0a1b18', '#2a8070', '#d5f2e6', '#e14dff', '#0b1a17', '#0b1a17 #1f7a68 #d64df2 #d8ffe9')] },
  cartoon: { es: 'Cómic', font: 'rubik', verde: '#7dbb6b', mood: 'day', gloss: .45, fin: { a: 'gloss', b: 'gloss', m: 'gloss', d: 'gloss' }, pals: [
    pal('Cartel', '#f0dfbd', '#e4cea4', '#e23d28', '#f6efe0', '#ffc63a', '#1a1c2b', '#1a1c2b #e23d28 #ffb52e #fdf3dc'), pal('Piscina', '#bfe3ee', '#a9d6e5', '#1d8ab5', '#fff4dd', '#ff6b4a', '#173449', '#173449 #1d8ab5 #ff8a63 #fff4dd'), pal('Sicilia', '#fbe2a8', '#f4d48a', '#d6402b', '#fff6e3', '#f2a71b', '#24463f', '#24463f #d6402b #f2a71b #fff6e3')] },
  realistic: { es: 'Natural', font: 'bitter', verde: '#7f9a78', mood: 'window', gloss: .45, fin: { a: 'wood', b: 'matte', m: 'silk', d: 'matte' }, pals: [
    pal('Nogal y bronce', '#d9d2c5', '#c9c0b0', '#6e452b', '#f1ebdf', '#d8a457', '#2b2a2c', '#26284a #a8566a #eea16a #fbe8bf'), pal('Arenisca y grafito', '#cfd2cf', '#bec2be', '#a98a63', '#ece6da', '#c9964a', '#2c3338', '#2c3338 #76706a #cdb491 #f3ebdc'), pal('Roble oscuro y acero', '#c9d1d7', '#b6c0c8', '#4c3426', '#e9edf0', '#c2c8ce', '#1d2a35', '#1d2a35 #4f6b80 #a9bcc9 #eef2f4')] },
  artistic: { es: 'Artístico', font: 'bree', verde: '#8a9a5b', mood: 'window', gloss: .75, fin: { a: 'matte', b: 'stone', m: 'matte', d: 'matte' }, pals: [
    pal('Taller de cerámica', '#e2d8cf', '#d4c7bb', '#c4633f', '#efe4d4', '#f0cf9b', '#2a2f45', '#2a2f45 #c4633f #e8b27a #f7ead6'), pal('Barro azul', '#d4dce6', '#c3cedb', '#2c5591', '#efe7da', '#e6b04f', '#18253c', '#18253c #2c5591 #dfa648 #f6ecd9'), pal('Fresco de verano', '#dbe3d4', '#cad5c2', '#2b7d73', '#f3e9d6', '#e3b04d', '#2b3a33', '#2b3a33 #2b7d73 #e3b04d #f6edda')] },
};
export const CLAVES = Object.keys(ESTILOS);
export const ACABADO = { matte: 'PLA mate', satin: 'PLA', gloss: 'PLA brillante', silk: 'PLA seda', stone: 'PLA efecto piedra', wood: 'PLA con madera', fluo: 'PLA flúor' };
export const rnd = seed => { let s = (seed >>> 0) || 1; return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

export const lab = h => { const c = new T.Color(h), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((.4124 * c.r + .3576 * c.g + .1805 * c.b) / .9505), y = f(.2126 * c.r + .7152 * c.g + .0722 * c.b), z = f((.0193 * c.r + .1192 * c.g + .9505 * c.b) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; };
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
export const COLORES = { blanco: '#f6f5f2', 'blanco roto': '#efe6d6', crema: '#f7ecd6', arena: '#cbb896', beige: '#dcc9b2', 'gris claro': '#c9ccd0', gris: '#8d8f92', grafito: '#34383c', negro: '#17181c', 'azul noche': '#16223f', azul: '#2247b5', cobalto: '#1f45cf', celeste: '#7fb4dc', 'azul grisáceo': '#8fa3b8', turquesa: '#1f8c99', menta: '#7fd6c0', 'verde oscuro': '#14453a', verde: '#3f8a55', salvia: '#8fa98a', oliva: '#6d7540', amarillo: '#ffc63a', miel: '#e6ae4b', dorado: '#d9a546', naranja: '#f5792b', coral: '#f5795b', terracota: '#c4633f', rojo: '#d63a28', granate: '#74162e', rosa: '#e08f93', fucsia: '#ff2e88', lila: '#a893d0', morado: '#5f45a5', 'marrón': '#7a4b2d', 'marrón oscuro': '#3a261b', bronce: '#b08442', cobre: '#d98a5f' };
const LABS = Object.entries(COLORES).map(([n, h]) => [n, lab(h)]);
export const nombreColor = h => { const q = lab(h); return LABS.reduce((b, [n, l]) => { const d = dist(q, l); return d < b[1] ? [n, d] : b; }, ['', 1e9])[0]; };
/** De una lista, el primer color que se lee bien sobre el fondo. */
const legible = (fondo, list) => { const l = lab(fondo); return list.find(c => Math.abs(lab(c)[0] - l[0]) > 32) || [...list].sort((a, b) => dist(lab(b), l) - dist(lab(a), l))[0]; };

/** Qué color y acabado lleva cada parte de cada modelo. */
export function reparto(modelo, estilo, p) {
  const f = k => p.fin?.[k] || ESTILOS[estilo].fin[k], C = (k, n) => ({ hex: p[k], fin: f(k), n }), txt = (sobre, n) => { const hex = legible(sobre, [p.m, p.b, p.d]); return { hex, fin: hex === p.m ? f('m') : hex === p.b ? 'matte' : f('d'), n }; }, tono = (i, n) => ({ hex: p.t[i], fin: 'matte', n });
  return { lampara: { pantalla: { hex: '#f6f3ec', fin: 'luz', n: 'pantalla' }, base: C('a', 'base'), letras: txt(p.a, 'letras') }, lugar: { fondo: C('d', 'calles y marco'), casas: { ...C('b', 'edificios'), fin: 'matte' }, verde: { hex: ESTILOS[estilo].verde || p.a, fin: ESTILOS[estilo].verde ? 'matte' : f('a'), n: 'zonas verdes' }, letras: txt(p.d, 'letras y marcador') }, voz: { florero: C('a', 'florero'), pie: C('d', 'pie'), letras: txt(p.d, 'letras') },
    cielo: { caja: C('d', 'cielo'), lineas: { hex: legible(p.d, [p.b, p.m]), fin: 'matte', n: 'constelaciones y nombre' }, difusor: { hex: '#fff6e4', fin: 'lampara', n: 'difusor' }, soporte: C('a', 'soporte'), letras: txt(p.a, 'letras del soporte') }, capas: { t0: tono(0, 'fondo'), t1: tono(1, 'capa 2'), t2: tono(2, 'capa 3'), t3: tono(3, 'capa 4'), marco: C('a', 'marco y soporte'), letras: txt(p.a, 'letras') } }[modelo];
}
export const mezcla = (a, b, t) => '#' + new T.Color(a).lerp(new T.Color(b), t).getHexString();
const tex = (size, draw) => { const c = document.createElement('canvas'); c.width = c.height = size; draw(c.getContext('2d'), size); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.colorSpace = T.SRGBColorSpace; return t; };
const speckle = base => tex(1024, (g, s) => { const r = rnd(23), lum = lab(base)[0]; g.fillStyle = base; g.fillRect(0, 0, s, s); for (let i = 0; i < 5200; i++) { const q = .8 + r() ** 3 * 3.4; g.globalAlpha = .25 + r() * .5; g.fillStyle = r() < .72 ? mezcla(base, '#1b1a18', lum > 50 ? .5 : .5) : mezcla(base, '#ffffff', .6); g.beginPath(); g.ellipse(r() * s, r() * s, q, q * (.5 + r() * .5), r() * 3, 0, 7); g.fill(); } });
const timber = base => tex(1024, (g, s) => { const r = rnd(11); g.fillStyle = base; g.fillRect(0, 0, s, s); for (let i = 0; i < 520; i++) { const y = r() * s; g.globalAlpha = .06 + r() * .16; g.strokeStyle = r() < .7 ? mezcla(base, '#140b05', .7) : mezcla(base, '#ffe9c9', .5); g.lineWidth = .8 + r() * 4; g.beginPath(); for (let x = 0; x <= s; x += 32) g.lineTo(x, y + Math.sin(x / s * 6.283 * 2 + i) * 3); g.stroke(); } });
const phys = o => new T.MeshPhysicalMaterial(o), HAZ = {
  matte: c => phys({ color: c, roughness: .8, sheen: .22, sheenRoughness: .7 }), satin: c => phys({ color: c, roughness: .5, clearcoat: .18, clearcoatRoughness: .4 }), gloss: c => phys({ color: c, roughness: .34, clearcoat: .55, clearcoatRoughness: .18 }), silk: c => phys({ color: c, metalness: .6, roughness: .34, clearcoat: .3, clearcoatRoughness: .25 }),
  stone: c => phys({ map: speckle(c), roughness: .85 }), wood: c => phys({ map: timber(c), roughness: .62 }), fluo: c => phys({ color: c, roughness: .5, emissive: c, emissiveIntensity: .55 }), luz: c => phys({ color: c, roughness: .75 }), lampara: c => new T.MeshStandardMaterial({ color: c, emissive: '#ffd79a', emissiveIntensity: 0, roughness: .8 }) };
/** Materiales del regalo: M('base'), M('letras')… Se crean una vez y se liberan con M.dispose(). */
export function materiales(modelo, estilo, p) {
  const R = reparto(modelo, estilo, p), bag = new Map(), M = k => { const c = R[k] || { hex: '#999', fin: 'matte' }; if (!bag.has(k)) { const m = HAZ[c.fin](c.hex); m.name = k; bag.set(k, m); } return bag.get(k); };
  M.reparto = R; M.dispose = () => { bag.forEach(m => { m.map?.dispose(); m.dispose(); }); bag.clear(); }; return M;
}
/** Luz y fondo: la lámpara se fotografía a oscuras, el resto con la luz de su estilo. */
export function escena(modelo, estilo, p, luz) {
  const S = ESTILOS[estilo]; if (modelo === 'lampara' && luz) return { mood: 'noche', gloss: .3, sky: mezcla(p.d, '#4a4454', .72), ground: mezcla(p.d, '#403a46', .72) };
  if (modelo === 'cielo' && luz) return { mood: S.mood === 'neon' ? 'neon' : 'window', gloss: .4, sky: mezcla(p.sky, p.d, .5), ground: mezcla(p.ground, p.d, .52) }; return { mood: S.mood, gloss: S.gloss, sky: p.sky, ground: p.ground };
}
