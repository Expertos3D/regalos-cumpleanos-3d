// Letras: contornos planos en milímetros para grabar o incrustar en las piezas.
import opentype from 'opentype';

const CDN = 'https://cdn.jsdelivr.net/npm/@fontsource/';
const FONTS = {
  unbounded: 'unbounded@5/files/unbounded-*-700-normal.woff',
  onest: 'onest@5/files/onest-*-700-normal.woff',
  rubik: 'rubik@5/files/rubik-*-800-normal.woff',
  comfortaa: 'comfortaa@5/files/comfortaa-*-700-normal.woff',
  josefin: 'josefin-sans@5/files/josefin-sans-*-700-normal.woff',
  bitter: 'bitter@5/files/bitter-*-800-normal.woff',
  bree: 'bree-serif@5/files/bree-serif-*-400-normal.woff',
  philosopher: 'philosopher@5/files/philosopher-*-700-normal.woff',
  russo: 'russo-one@5/files/russo-one-*-400-normal.woff',
};
const loaded = new Map();

export function loadFont(name) {
  if (!loaded.has(name)) {
    const p = Promise.all(['latin', 'latin-ext'].map(async s => {
      const r = await fetch(CDN + FONTS[name].replace('*', s));
      if (!r.ok && s !== 'latin') return null; if (!r.ok) throw new Error('No se ha podido cargar la tipografía. Revisa la conexión y vuelve a intentarlo.');
      return opentype.parse(await r.arrayBuffer());
    })).then(all => { const parts = all.filter(Boolean);
      const cap = parts[0].charToGlyph('H').getBoundingBox().y2 / parts[0].unitsPerEm;
      return { name, parts, cap };
    });
    p.catch(() => loaded.delete(name));
    loaded.set(name, p);
  }
  return loaded.get(name);
}
const pick = (font, ch) => font.parts.find(f => f.charToGlyphIndex(ch) > 0);
/** Signos que la tipografía no tiene: se avisa en vez de dejar un hueco. */
export const missing = (font, str) => [...new Set([...str].filter(c => c.trim() && !pick(font, c)))];

const area = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
function contours(font, ch) {
  const f = pick(font, ch); if (!f) return null;
  const k = 1 / (f.unitsPerEm * font.cap), g = f.charToGlyph(ch), out = []; let cur = null, x = 0, y = 0;
  const N = 7, add = (a, b) => { const l = cur[cur.length - 1]; if (!l || Math.hypot(l[0] - a, l[1] - b) > 1e-4) cur.push([a, b]); };
  for (const c of g.path.commands) {
    const X = c.x * k, Y = c.y * k;
    if (c.type === 'M') { cur = []; out.push(cur); add(X, Y); }
    else if (c.type === 'L') add(X, Y);
    else if (c.type === 'Q') for (let i = 1; i <= N; i++) { const t = i / N, u = 1 - t; add(u * u * x + 2 * u * t * c.x1 * k + t * t * X, u * u * y + 2 * u * t * c.y1 * k + t * t * Y); }
    else if (c.type === 'C') for (let i = 1; i <= N; i++) { const t = i / N, u = 1 - t; add(u ** 3 * x + 3 * u * u * t * c.x1 * k + 3 * u * t * t * c.x2 * k + t ** 3 * X, u ** 3 * y + 3 * u * u * t * c.y1 * k + 3 * u * t * t * c.y2 * k + t ** 3 * Y); }
    if (c.type !== 'Z') { x = X; y = Y; }
  }
  const list = out.map(p => { const a = p[0], b = p[p.length - 1]; if (p.length > 1 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4) p.pop(); return p; }).filter(p => p.length > 2 && Math.abs(area(p)) > 1e-5);
  return { list, adv: g.advanceWidth * k };
}

/** Contorno plano de una línea, en milímetros, centrado en x = 0. */
export function flat(font, str, size = 10, { track = .04 } = {}) {
  const glyphs = []; let x = 0;
  for (const ch of str) {
    if (ch === ' ') { x += .34 * size; continue; }
    const c = contours(font, ch); if (!c) continue;
    const polys = c.list.map(p => p.map(v => [v[0] * size, v[1] * size])), adv = c.adv * size;
    glyphs.push({ ch, polys, x, adv }); x += adv + track * size;
  }
  const w = Math.max(0, x - track * size); glyphs.forEach(g => { g.x -= w / 2; });
  return { glyphs, w, polys: glyphs.flatMap(g => g.polys.map(p => p.map(([a, b]) => [a + g.x, b]))) };
}
export const flatFit = (font, str, width, max, o) => Math.min(max, width / Math.max(.01, flat(font, str, 1, o).w));
