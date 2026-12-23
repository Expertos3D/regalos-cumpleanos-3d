// Lugares reales: buscador Nominatim y datos de OpenStreetMap por Overpass. Solo se envía el texto buscado y las coordenadas.
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
const RELEVO = 20000, TOPE = 90000; let last = 0;
/** Pide el mapa a un servidor y, si falla o no contesta en 20 s, también al otro. Vale el primero que responda; al minuto y medio se rinde. */
async function pedirMapa(q, signal) {
  const ac = new AbortController(), fin = () => ac.abort(); let tarde = false, sigue; signal?.addEventListener('abort', fin); const tope = setTimeout(() => { tarde = true; fin(); }, TOPE);
  const uno = async u => { const r = await fetch(u, { method: 'POST', body: new URLSearchParams({ data: q }), signal: ac.signal }); if (!r.ok) throw new Error('HTTP ' + r.status); const d = await r.json(); if (/error|timed out/i.test(d.remark || '')) throw new Error(d.remark); return d; };
  const relevo = new Promise(r => { sigue = r; }), t2 = setTimeout(sigue, RELEVO);
  try { const a = uno(OVERPASS[0]); a.catch(sigue); return await Promise.any([a, relevo.then(() => { ac.signal.throwIfAborted(); return uno(OVERPASS[1]); })]); }
  catch { if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError'); throw new Error(tarde ? 'El servidor de mapas no ha contestado en minuto y medio. Vuelve a intentarlo ahora o dentro de un rato.' : 'El servidor de mapas está ocupado ahora mismo. Espera un minuto y vuelve a intentarlo.'); }
  finally { clearTimeout(tope); clearTimeout(t2); sigue(); signal?.removeEventListener('abort', fin); fin(); }
}
/** Busca un sitio. Una petición por segundo como máximo: es la norma del servicio. */
export async function buscar(q, signal) {
  q = q.trim(); if (q.length < 3) throw new Error('Escribe al menos tres letras: una calle, un pueblo o un sitio conocido.');
  const m = q.match(/^\s*(-?\d{1,2}[.,]\d+)\s*[;,\s]\s*(-?\d{1,3}[.,]\d+)\s*$/); if (m) { const [a, b] = [m[1], m[2]].map(x => +x.replace(',', '.')); return [{ nombre: a.toFixed(4) + ', ' + b.toFixed(4), corto: '', lat: a, lon: b }]; }
  const wait = 1100 - (Date.now() - last); if (wait > 0) await new Promise(r => setTimeout(r, wait)); last = Date.now();
  let r; try { r = await fetch('https://nominatim.openstreetmap.org/search?' + new URLSearchParams({ q, format: 'jsonv2', limit: 5, 'accept-language': 'es', addressdetails: 1 }), { signal: signal || AbortSignal.timeout(20000) }); } catch (e) { if (e.name === 'AbortError') throw e; throw new Error('No hay conexión con el buscador de lugares. Inténtalo de nuevo.'); }
  if (!r.ok) throw new Error('El buscador de lugares no responde ahora. Prueba en un minuto o escribe las coordenadas.'); const d = await r.json(); if (!d.length) throw new Error('No encuentro ese lugar. Añade la ciudad o prueba con un sitio cercano.');
  return d.map(x => { const a = x.address || {}, ciudad = a.city || a.town || a.village || a.municipality || a.county || '', sitio = x.name || a.road || ciudad; return { nombre: x.display_name, corto: [sitio, sitio === ciudad ? '' : ciudad].filter(Boolean).join('   '), lat: +x.lat, lon: +x.lon }; });
}
const cl = g => g.map(p => [+p.lon.toFixed(6), +p.lat.toFixed(6)]), same = (a, b) => a[0] === b[0] && a[1] === b[1];
/** Une tramos sueltos de un multipolígono hasta cerrar anillos. */
function anillos(list) { const open = list.map(m => cl(m.geometry)), out = []; while (open.length) { let r = open.pop(), go = true; while (go && !same(r[0], r[r.length - 1])) { go = false; for (let i = 0; i < open.length; i++) { const o = open[i], e = r[r.length - 1]; if (same(o[0], e)) r = r.concat(o.slice(1)); else if (same(o[o.length - 1], e)) r = r.concat([...o].reverse().slice(1)); else continue; open.splice(i, 1); go = true; break; } } if (r.length > 3 && same(r[0], r[r.length - 1])) out.push(r.slice(0, -1)); } return out; }
const memo = new Map();
export async function bajarMapa(lat, lon, radius, signal) {
  const key = [lat.toFixed(5), lon.toFixed(5), radius].join(); if (memo.has(key)) return memo.get(key);
  const dy = radius * 1.05 / 110540, dx = radius * 1.05 / (111320 * Math.cos(lat * Math.PI / 180)), bb = [lat - dy, lon - dx, lat + dy, lon + dx].map(x => x.toFixed(6)).join(), q = `[out:json][timeout:40];(way["building"](${bb});relation["building"](${bb});way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|pedestrian|living_street|unclassified|raceway|track)$"](${bb});way["leisure"~"^(park|garden|pitch|golf_course)$"](${bb});relation["leisure"="park"](${bb});way["landuse"~"^(forest|grass|orchard|vineyard|meadow)$"](${bb});way["natural"~"^(wood|water|beach|coastline)$"](${bb});relation["natural"="water"](${bb}););out geom;`;
  const d = await pedirMapa(q, signal);
  const m = convertir(d.elements); if (m.b.length + m.r.length < 3) throw new Error('En ese punto casi no hay nada dibujado en OpenStreetMap. Amplía la zona o elige un sitio cercano.'); memo.set(key, m); return m;
}
export function convertir(list) {
  const out = { b: [], r: [], g: [], w: [], c: [], p: [] }; for (const e of list) { const t = e.tags || {}, mem = e.members?.filter(m => m.geometry) || [], ext = mem.length ? anillos(mem.filter(m => m.role !== 'inner')) : null, int = mem.length ? anillos(mem.filter(m => m.role === 'inner')) : [], ring = e.geometry ? cl(e.geometry) : null, cerrado = ring && ring.length > 3 && same(ring[0], ring[ring.length - 1]) ? [ring.slice(0, -1)] : [];
    if (t.building) { let h = parseFloat(t.height) || (parseFloat(t['building:levels']) * 3.3) || 0; const n = t.name || ''; if (/cathedral|catedral|torre|tower|castillo|castle/i.test(n + t.building + (t.historic || ''))) h = Math.max(h, 34); else if (/church|chapel/.test(t.building) || t.amenity === 'place_of_worship') h = Math.max(h, 24); (ext || cerrado).forEach((r, i) => out.b.push(i || !int.length ? [h || 12, r] : [h || 12, r, int])); }
    else if (t.highway && ring) out.r.push([t.highway, ring]); else if (t.natural === 'coastline' && ring) out.c.push(ring); else (ext || cerrado).forEach(r => out[t.natural === 'water' ? 'w' : t.natural === 'beach' ? 'p' : 'g'].push(r)); } return out;
}
export const EJEMPLO = { center: [39.4766, -.3757], radius: 400, corto: 'PLAZA DE LA VIRGEN   VALENCIA' };
/** Desempaqueta el mapa de ejemplo: diferencias en millonésimas de grado, varint y base64. */
export async function mapaEjemplo() {
  const { DATOS, TIPOS } = await import('./muestra.js'), B = Uint8Array.from(atob(DATOS), c => c.charCodeAt(0)); let i = 0, x = 0, y = 0;
  const u = () => { let n = 0, s = 1, b; do { b = B[i++]; n += (b & 127) * s; s *= 128; } while (b > 127); return n; }, z = () => { const n = u(); return n % 2 ? -(n + 1) / 2 : n / 2; }, veces = f => Array.from({ length: u() }, f), linea = () => veces(() => [(x += z()) / 1e6, (y += z()) / 1e6]);
  const m = {}; m.b = veces(() => { const h = u() / 10, n = u(), r = linea(), d = Array.from({ length: n }, linea); return n ? [h, r, d] : [h, r]; }); m.r = veces(() => [TIPOS[u()], linea()]); for (const k of 'gwcp') m[k] = veces(linea); return m;
}
