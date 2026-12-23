// Lo que se puede saber de verdad de cada recuerdo: colores de la foto, golpes de la voz, edificios del mapa, estrellas de la fecha.
import * as T from 'three';
import { COLORES, nombreColor, lab } from './estilos.js';
import { lienzo } from './foto.js';
import { ciudad, solarHour, sidereal } from './cielo.js';

export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const D = Math.PI / 180, num = (x, d = 0) => x.toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: 'always' });
const lum = h => { const c = { h: 0, s: 0, l: 0 }; new T.Color(h).getHSL(c, T.SRGBColorSpace); return c; };
const PALETA = Object.entries(COLORES).map(([n, h]) => [n, h, lab(h)]);
const hex = (r, g, b) => '#' + [r, g, b].map(v => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');

/** Color que más manda en la foto y cuatro filamentos, de oscuro a claro, sacados de sus sombras y sus luces. */
export function hechosFoto(f) {
  const c = lienzo(96, Math.max(24, Math.round(96 * f.height / f.width))), g = c.getContext('2d'); g.drawImage(f, 0, 0, c.width, c.height); const a = g.getImageData(0, 0, c.width, c.height).data, px = []; for (let i = 0; i < a.length; i += 4) px.push([a[i], a[i + 1], a[i + 2], (.299 * a[i] + .587 * a[i + 1] + .114 * a[i + 2]) / 255]);
  const cubo = new Map(); for (const [r, gg, b] of px) { const M = Math.max(r, gg, b), m = Math.min(r, gg, b), s = M ? (M - m) / M : 0; if (s < .22 || M < 46) continue; const h = lum(hex(r, gg, b)).h, k = Math.floor(h * 18), q = cubo.get(k) || [0, 0, 0, 0]; const w = s ** 1.8 * (.4 + M / 425); q[0] += r * w; q[1] += gg * w; q[2] += b * w; q[3] += w; cubo.set(k, q); }
  const l = [...cubo.values()].sort((x, y) => y[3] - x[3]), total = px.length, de = q => { const n = nombreColor(hex(q[0] / q[3], q[1] / q[3], q[2] / q[3])); return { nombre: n, hex: COLORES[n] }; }, vivos = l.filter(q => q[3] > total * .006).map(de).filter((x, i, m) => !/blanco|negro|crema|gris/.test(x.nombre) && m.findIndex(y => y.nombre === x.nombre) === i);
  const orden = px.map(p => p[3]).sort((x, y) => x - y), corte = [.27, .53, .79].map(q => orden[orden.length * q | 0]), usados = new Set(); let previo = -1;
  const tonos = [0, 1, 2, 3].map(i => { const s = [0, 0, 0, 0]; for (const p of px) if ((i === 0 || p[3] >= corte[i - 1]) && (i === 3 || p[3] < corte[i])) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; s[3]++; } const n = s[3] || 1, Q = lab(hex(s[0] / n, s[1] / n, s[2] / n)), meta = [14, 40, 66, 92][i] * .6 + Q[0] * .4;
    const e = PALETA.filter(([k, , P]) => !usados.has(k) && P[0] > previo + 13 && P[0] < [38, 64, 84, 101][i]).map(([k, h, P]) => [k, h, Math.abs(P[0] - meta) * .7 + Math.hypot(P[1] - Q[1], P[2] - Q[2]), P[0]]).sort((x, y) => x[2] - y[2])[0]; if (!e) return null; usados.add(e[0]); previo = e[3]; return e[1]; });
  return { acento: vivos[0] || null, vivos: vivos.slice(0, 3), tonos: tonos.every(Boolean) ? tonos : null, alta: f.height > f.width * 1.08, ancha: f.width > f.height * 1.08, oscura: orden[orden.length >> 1] < .3 };
}
/** Golpes de voz: máximos claros de la onda. */
export function hechosVoz(w, seg) {
  let n = 0, top = 0, pos = 0, valle = 0, sube = true, pico = 0; for (let i = 0; i < w.length; i++) { const v = w[i]; if (v > top) { top = v; pos = i; } if (sube) { if (v > pico) pico = v; else if (v < pico * .62) { if (pico > .22) n++; sube = false; valle = v; } } else { if (v < valle) valle = v; else if (v > valle + .14) { sube = true; pico = v; } } } if (sube && pico > .22) n++;
  const p = pos / w.length; return { segundos: num(seg, 1), golpes: Math.max(1, n), fuerte: p < .3 ? 'al principio' : p > .7 ? 'al final' : 'hacia la mitad' };
}
/** Qué hay alrededor del punto. */
export function hechosLugar(m, l, radio) {
  const n = m.b.length, sitio = (l.corto || '').split('   ')[0] || 'ese punto'; return { sitio, zona: (l.corto || '').split('   ')[1] || '', edificios: n, cuantos: num(n), ancho: radio * 2 >= 1000 ? num(radio * 2 / 1000, 1) + ' km' : radio * 2 + ' m', mar: !!m.c.length, agua: !!m.w.length, verde: m.g.length };
}
const BRILLANTES = [['Sirio', 101.287, -16.716], ['Canopo', 95.988, -52.696], ['Arturo', 213.915, 19.182], ['Vega', 279.235, 38.784], ['Capella', 79.172, 45.998], ['Rigel', 78.634, -8.202], ['Proción', 114.826, 5.225], ['Betelgeuse', 88.793, 7.407], ['Achernar', 24.429, -57.237], ['Altair', 297.696, 8.868], ['Aldebarán', 68.98, 16.509], ['Antares', 247.352, -26.432], ['Espiga', 201.298, -11.161], ['Pólux', 116.329, 28.026], ['Fomalhaut', 344.413, -29.622], ['Deneb', 310.358, 45.28], ['Régulo', 152.093, 11.967]];
/** Día de la semana, luna, si era de día y la estrella brillante más alta. */
export function hechosCielo(c) {
  const q = ciudad(c.ciudad), [y, m, d] = c.fecha.split('-').map(Number), [h, mi] = (c.hora || '22:00').split(':').map(Number), t = Date.UTC(y, m - 1, d), dia = new Date(t).toLocaleDateString('es-ES', { weekday: 'long', timeZone: 'UTC' }), solar = solarHour(c.fecha, h + mi / 60, q[3], q[2]), st = sidereal(c.fecha, solar, q[2]), alto = (ra, dec) => Math.asin(Math.sin(dec * D) * Math.sin(q[1] * D) + Math.cos(dec * D) * Math.cos(q[1] * D) * Math.cos((st - ra) * D)) / D;
  const [estrella, altura] = BRILLANTES.map(([n, ra, dec]) => [n, alto(ra, dec)]).sort((a, b) => b[1] - a[1])[0], jd = t / 864e5 + 2440587.5 + (solar - q[2] / 15) / 24, edad = (((jd - 2451550.1) / 29.530588853) % 1 + 1) % 1 * 29.53, luna = edad < 1.5 || edad > 28 ? 'luna nueva' : edad < 13.3 ? 'luna creciente' : edad < 16.3 ? 'luna llena' : 'luna menguante', n = (t - Date.UTC(y, 0, 1)) / 864e5 + 1, ds = -23.44 * Math.cos(2 * Math.PI * (n + 10) / 365.25), sol = Math.asin(Math.sin(q[1] * D) * Math.sin(ds * D) + Math.cos(q[1] * D) * Math.cos(ds * D) * Math.cos(15 * (solar - 12) * D)) / D;
  return { ciudad: q[0], dia, fecha: `${d} de ${MESES[m - 1]} de ${y}`, corta: `${d} de ${MESES[m - 1]}`, hora: c.hora || '', luna, dedia: !!c.hora && sol > -4, estrella, altura: altura > 65 ? 'casi en lo más alto' : altura > 35 ? 'a media altura' : 'baja, cerca del horizonte' };
}
/** Fecha válida o el motivo por el que no lo es. */
export function fechaDe({ dia, mes, anio }) {
  if (!dia || !mes || !anio) return { falta: [!dia && 'el día', !mes && 'el mes', !anio && 'el año'].filter(Boolean) }; const [d, m, y] = [+dia, +mes, +anio]; if (!(y >= 1900 && y <= 2099)) return { error: 'Escribe el año con cuatro cifras, por ejemplo 1988.' }; const t = new Date(Date.UTC(y, m - 1, d)); if (!(d >= 1) || t.getUTCMonth() !== m - 1) return { error: `${MESES[m - 1][0].toUpperCase() + MESES[m - 1].slice(1)} de ${y} no tiene día ${d}.` };
  return { fecha: [y, String(m).padStart(2, '0'), String(d).padStart(2, '0')].join('-') };
}
/** Año de nacimiento a partir de los años que cumple: usa el cumpleaños más cercano (hasta 45 días atrás). */
export function anioPorEdad(dia, mes, edad, hoy = new Date()) { if (!dia || !mes || !(edad >= 1 && edad <= 120)) return null; const lim = new Date(hoy.getTime() - 45 * 864e5); let y = lim.getFullYear(); if (new Date(y, mes - 1, dia) < lim) y++; return y - edad; }
