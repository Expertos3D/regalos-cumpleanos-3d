// Estudio de fotografía: luces, suelo, cámara, vista en vivo, miniaturas e imagen final con trazado de rayos.
import * as T from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { bake, free } from './hornear.js';

const lin = c => new T.Color(c);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Ventanas de luz: acimut, altura (grados), semitamaños, fuerza, color
const MOODS = {
  day: { amb: .62, sun: 2.1, sunC: '#fff4e4', at: [-3, 5.5, 4], box: [[-48, 38, 26, 20, 7, '#fff6ea'], [62, 22, 9, 34, 4.2, '#eaf2ff'], [180, 48, 50, 14, 2.6, '#ffffff'], [0, 84, 60, 14, 2.4, '#ffffff']] },
  gala: { amb: .3, sun: 2, sunC: '#ffe9cb', at: [-3.4, 5, 3.2], box: [[-52, 34, 20, 20, 10, '#fff0dc'], [58, 24, 6, 38, 11, '#ffe9d2'], [-120, 20, 5, 34, 6, '#ffffff'], [150, 34, 14, 12, 4, '#dfe8ff'], [0, 80, 40, 10, 3, '#ffffff']] },
  lab: { amb: .55, sun: 1.5, sunC: '#ffffff', at: [-2.5, 6, 3.4], box: [[-40, 44, 34, 9, 8, '#ffffff'], [-40, 18, 34, 4, 6, '#ffffff'], [60, 30, 5, 44, 9, '#e6f0ff'], [120, 30, 5, 44, 6, '#e6f0ff'], [0, 86, 70, 10, 3, '#ffffff']] },
  dusk: { amb: .42, sun: 1.9, sunC: '#ffdcae', at: [-4, 3.6, 3], box: [[-62, 22, 18, 22, 9, '#ffd9ae'], [70, 28, 12, 30, 5, '#cfc4ff'], [170, 40, 40, 14, 3.4, '#b9d9ff'], [0, 84, 50, 12, 1.8, '#ffffff']] },
  window: { amb: .4, sun: 2.5, sunC: '#fff1da', at: [-5, 4.4, 2.6], box: [[-66, 30, 13, 22, 13, '#fff3e0'], [-34, 30, 9, 22, 9, '#fff3e0'], [90, 18, 26, 26, 1.6, '#e2ecff'], [0, 84, 50, 12, 1.4, '#ffffff']] },
  noche: { amb: .3, sun: 1.1, sunC: '#ffe2c0', at: [-4, 5, 3], box: [[-70, 26, 14, 24, 2.2, '#ffd9ae'], [8, 12, 34, 12, 1.5, '#ffe3c2'], [80, 24, 10, 30, .7, '#b9c9ff'], [0, 82, 40, 10, .35, '#ffffff']] },
  neon: { amb: .16, sun: .7, sunC: '#b9b4ff', at: [-3, 5, 3], box: [[-70, 20, 7, 40, 9, 'c'], [72, 20, 7, 40, 9, 'w'], [170, 36, 40, 7, 3, '#8f7bff'], [0, 80, 46, 8, 1.7, '#c9d2ff']] },
};

function environment(p, mood) {
  const L = MOODS[mood], W = 512, H = 256, d = new Float32Array(W * H * 4), sky = lin(p.sky), gr = lin(p.ground);
  const boxes = L.box.map(([az, el, w, h, i, c]) => ({ az, el, w, h, i, c: lin(p[c] || c) }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const el = (y + .5) / H * 180 - 90, az = ((x + .5) / W) * 360 - 180, t = smooth(-20, 60, el);
    let r = (gr.r + (sky.r - gr.r) * t) * L.amb + L.amb * .25, g = (gr.g + (sky.g - gr.g) * t) * L.amb + L.amb * .25, b = (gr.b + (sky.b - gr.b) * t) * L.amb + L.amb * .25;
    for (const q of boxes) { let da = Math.abs(az - q.az); if (da > 180) da = 360 - da; const k = Math.max(.12, Math.cos(q.el * Math.PI / 180));
      const v = q.i * (1 - smooth(q.w * .82, q.w * 1.12, da * k)) * (1 - smooth(q.h * .82, q.h * 1.12, Math.abs(el - q.el))); r += q.c.r * v; g += q.c.g * v; b += q.c.b * v; }
    const o = (y * W + ((x + W / 4) % W)) * 4; d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 1;
  }
  return equirect(d, W, H);
}
function equirect(d, W, H) {
  const t = new T.DataTexture(d, W, H, T.RGBAFormat, T.FloatType); t.mapping = T.EquirectangularReflectionMapping; t.wrapS = T.RepeatWrapping;
  t.minFilter = t.magFilter = T.LinearFilter; t.colorSpace = T.LinearSRGBColorSpace; t.needsUpdate = true; return t;
}
function backdrop(p) {
  const W = 8, H = 256, d = new Float32Array(W * H * 4), a = lin(p.ground), b = lin(p.sky);
  for (let y = 0; y < H; y++) { const el = (y + .5) / H * 180 - 90, t = smooth(-6, 34, el); for (let x = 0; x < W; x++) { const o = (y * W + x) * 4; d[o] = a.r + (b.r - a.r) * t; d[o + 1] = a.g + (b.g - a.g) * t; d[o + 2] = a.b + (b.b - a.b) * t; d[o + 3] = 1; } }
  return equirect(d, W, H);
}
const fade = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), q = g.createRadialGradient(256, 256, 60, 256, 256, 254);
  q.addColorStop(0, '#fff'); q.addColorStop(.35, '#cfcfcf'); q.addColorStop(.7, '#3a3a3a'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 512, 512); t = new T.CanvasTexture(c); return t; }; })();

export class Studio {
  constructor(canvas) {
    this.canvas = canvas;
    this.ren = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
    this.ren.toneMapping = T.NeutralToneMapping; this.ren.toneMappingExposure = 1;
    this.ren.shadowMap.enabled = true; this.ren.shadowMap.type = T.PCFSoftShadowMap;
    this.pmrem = new T.PMREMGenerator(this.ren);
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(26, 1, .1, 80);
    this.ctl = new OrbitControls(this.cam, canvas); Object.assign(this.ctl, { enableDamping: true, dampingFactor: .06, enablePan: false, minPolarAngle: .25, maxPolarAngle: 1.52, autoRotateSpeed: .7 });
    this.sun = new T.DirectionalLight('#fff', 2); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.radius = 7; this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .018;
    Object.assign(this.sun.shadow.camera, { left: -3.4, right: 3.4, top: 3.8, bottom: -2.6, near: .5, far: 20 }); this.scene.add(this.sun, this.sun.target);
    this.floor = new T.Mesh(new T.CircleGeometry(9, 64).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ transparent: true, alphaMap: fade(), depthWrite: false })); this.floor.receiveShadow = true; this.floor.renderOrder = -1; this.scene.add(this.floor);
    this.area = { x: 0, y: 0, w: 1, h: 1 }; this.time = 0; this.still = matchMedia('(prefers-reduced-motion: reduce)').matches; this.pop = 1;
    canvas.addEventListener('webglcontextrestored', () => setTimeout(() => { this.envKey = null; this.pmrem = new T.PMREMGenerator(this.ren); if (this.gift) this.dress(this.gift); }, 0)); // si el sistema reinicia la gráfica, el entorno se vuelve a calcular
    this.onUser = null; this.ctl.addEventListener('start', () => { this.ctl.autoRotate = false; this.onUser?.(); });
    this.running = true; let last = 0; const loop = t => { requestAnimationFrame(loop); if (!this.running) return; const dt = Math.min(.05, (t - last) / 1e3); last = t; this.frame(dt); }; requestAnimationFrame(loop);
  }
  frame(dt) {
    this.time += dt; if (this.pop < 1) { this.pop = Math.min(1, this.pop + dt * 1.9); const k = 1 - (1 - this.pop) ** 3; this.gift?.group.scale.setScalar(.86 + .14 * k); this.gift && (this.gift.group.rotation.y = (1 - k) * -.55); }
    if (!this.still) this.gift?.tick?.(this.time);
    this.ctl.update(dt); this.ren.render(this.scene, this.cam);
  }
  /** Coloca el regalo: la luz, el fondo y el suelo salen de su estilo. */
  set(gift, { keepView = false, animate = true } = {}) {
    if (this.gift) this.scene.remove(this.gift.group);
    const old = this.gift; this.gift = gift; this.scene.add(gift.group); this.dress(gift);
    if (!keepView) this.view(gift.view);
    else this.frameUp();
    if (animate && !this.still) { this.pop = 0; } else { this.pop = 1; gift.group.scale.setScalar(1); gift.group.rotation.y = 0; }
    return old;
  }
  dress({ pal, mood, gloss }) {
    const key = JSON.stringify(pal) + mood;
    if (key !== this.envKey) { this.envKey = key; this.envMap?.dispose(); this.bg?.dispose(); this.pre?.dispose();
      this.envMap = environment(pal, mood); this.bg = backdrop(pal); this.pre = this.pmrem.fromEquirectangular(this.envMap); }
    this.scene.environment = this.pre.texture; this.scene.background = this.bg;
    const L = MOODS[mood]; this.sun.color.set(L.sunC); this.sun.intensity = L.sun; this.sun.position.set(...L.at);
    this.floor.material.color.copy(lin(pal.ground)).multiplyScalar(mood === 'neon' ? 1.6 : 1); this.floor.material.roughness = Math.max(.08, gloss); this.floor.material.clearcoat = gloss < .35 ? .6 : 0;
  }
  view(v = {}) {
    const a = { az: 18, el: 14, r: 2, y: 1, ...v }; this.fit = a;
    this.ctl.target.set(0, a.y, 0); this.frameUp(a.az * Math.PI / 180, a.el * Math.PI / 180);
  }
  /** Distancia a la que el regalo cabe en la zona libre de paneles. */
  distance(aspect) { const f = T.MathUtils.degToRad(this.cam.fov) / 2, r = (this.fit?.r || 2) * 1.12; return r / Math.sin(Math.min(f, Math.atan(Math.tan(f) * aspect))); }
  frameUp(az, el) {
    const s = new T.Spherical().setFromVector3(this.cam.position.clone().sub(this.ctl.target)); if (az === undefined) { az = s.theta; el = Math.PI / 2 - s.phi; }
    const { w, h } = this.area, W = this.W || 1, H = this.H || 1, k = H / h, dist = this.distance(w / h) * k;
    this.ctl.minDistance = dist * .45; this.ctl.maxDistance = dist * 1.5;
    this.cam.position.setFromSphericalCoords(dist, Math.PI / 2 - el, az).add(this.ctl.target);
    const cx = this.area.x + w / 2 - W / 2, cy = this.area.y + h / 2 - H / 2; this.cam.setViewOffset(W, H, -cx, -cy, W, H); this.cam.lookAt(this.ctl.target); this.ctl.update();
  }
  /** Tamaño del lienzo y zona libre (px CSS) donde va el regalo. */
  resize(W, H, area) {
    this.W = W; this.H = H; this.area = area; this.ren.setPixelRatio(Math.min(2, devicePixelRatio || 1)); this.ren.setSize(W, H, false);
    this.cam.aspect = W / H; this.cam.updateProjectionMatrix(); if (this.fit) this.frameUp();
  }
  /** Foto rápida para miniaturas. */
  shot(gift, w, h, { view, quality = .86 } = {}) {
    const prev = this.gift, cam = this.cam, S = this.snapCam ||= new T.PerspectiveCamera(26, 1, .1, 80), v = { az: 18, el: 14, r: 2, y: 1, ...gift.view, ...view };
        if (prev) this.scene.remove(prev.group); this.scene.add(gift.group); this.dress(gift);
    S.aspect = w / h; S.updateProjectionMatrix(); const keep = this.fit; this.fit = v; const dist = this.distance(w / h); this.fit = keep;
    S.position.setFromSphericalCoords(dist, Math.PI / 2 - v.el * Math.PI / 180, v.az * Math.PI / 180); S.position.y += v.y; S.lookAt(0, v.y, 0);
    const pr = this.ren.getPixelRatio(); this.ren.setPixelRatio(1); this.ren.setSize(w * 2, h * 2, false); this.ren.render(this.scene, S);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(this.canvas, 0, 0, w, h);
    this.ren.setPixelRatio(pr); this.ren.setSize(this.W, this.H, false);
    this.scene.remove(gift.group); if (prev) { this.scene.add(prev.group); this.dress(prev); } this.ren.render(this.scene, cam);
    return quality ? c.toDataURL('image/jpeg', quality) : c;
  }
  get angles() { const s = new T.Spherical().setFromVector3(this.cam.position.clone().sub(this.ctl.target)); return { az: s.theta, el: Math.PI / 2 - s.phi, zoom: s.radius / (this.distance(this.area.w / this.area.h) * this.H / this.area.h) }; }
}

/** Imagen final con trazado de rayos en otro lienzo. El progreso es real: pasadas de luz hechas. */
/** Cede el turno hasta que la gráfica acaba la pasada. Con mensajes en vez de temporizadores: así no se frena si la pestaña queda detrás. */
const canal = new MessageChannel(), cola = []; canal.port1.onmessage = () => cola.shift()?.(); const ceder = () => new Promise(r => { cola.push(r); canal.port2.postMessage(0); });
async function turnoGrafica(gl) { const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); const t = performance.now(); do await ceder(); while (f && performance.now() - t < 2000 && gl.clientWaitSync(f, 0, 0) === gl.TIMEOUT_EXPIRED); if (f) gl.deleteSync(f); }
export async function finalRender(studio, { w = 1440, h = 1800, samples = 160, signal, onProgress }) {
  const { WebGLPathTracer, PhysicalCamera, DenoiseMaterial } = await import('three-gpu-pathtracer');
  const c = document.createElement('canvas'), ren = new T.WebGLRenderer({ canvas: c, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  if (!ren.extensions.get('EXT_color_buffer_float')) { ren.dispose(); throw new Error('Tu tarjeta gráfica no admite la imagen final. La vista 3D y los archivos sí funcionan.'); }
  ren.setPixelRatio(1); ren.setSize(w, h, false); ren.toneMapping = T.NeutralToneMapping;
  const { gift, ctl, fit } = studio, scene = new T.Scene(); studio.pop = 1; gift.group.scale.setScalar(1); gift.group.rotation.y = 0;
  const root = bake(gift.group); scene.add(root);
  // El barniz (clearcoat) sale negro en el primer cálculo de un navegador sin caché de sombreadores: aquí se imita con menos rugosidad.
  const sinBarniz = m => { const q = m.clone(); if (q.clearcoat) { q.roughness += (q.clearcoatRoughness - q.roughness) * q.clearcoat * .5; q.clearcoat = 0; } return q; }, propios = new Map(); root.traverse(o => { if (o.isMesh && o.material.clearcoat) { if (!propios.has(o.material)) propios.set(o.material, sinBarniz(o.material)); o.material = propios.get(o.material); } });
  const fm = studio.floor.material.clone(); fm.clearcoat = 0; fm.depthWrite = true; const floor = new T.Mesh(studio.floor.geometry, fm); scene.add(floor);
  scene.environment = studio.envMap; scene.background = studio.bg;
  const cam = new PhysicalCamera(26, w / h, .1, 80), A = studio.angles, dist = studio.distance(w / h) * Math.min(1.25, Math.max(.6, A.zoom));
  cam.position.setFromSphericalCoords(dist, Math.PI / 2 - A.el, A.az).add(ctl.target); cam.lookAt(ctl.target); cam.updateMatrixWorld();
  cam.focusDistance = dist - (fit?.r || 2) * .42; cam.fStop = 5.6; cam.apertureBlades = 0; cam.bokehSize = 26 / 5.6 * 1.0;
  const pt = new WebGLPathTracer(ren); pt.renderScale = 1; pt.tiles.set(2, 2); pt.bounces = 7; pt.transmissiveBounces = 8; pt.filterGlossyFactor = .5; pt.multipleImportanceSampling = true; pt.rasterizeScene = false; pt.fadeDuration = 0; pt.minSamples = 1; pt.renderDelay = 0; pt.dynamicLowRes = false; pt.textureSize.set(1024, 1024);
  const stop = () => { try { pt.dispose?.(); } catch { /* ya liberado */ } fm.dispose(); propios.forEach(m => m.dispose()); free(root); ren.dispose(); ren.forceContextLoss(); };
  let lost = false; c.addEventListener('webglcontextlost', () => { lost = true; });
  try {
    onProgress?.({ stage: 'scene', done: 0, total: samples, canvas: c });
    await new Promise(r => setTimeout(r, 30));
    pt.setScene(scene, cam);
    let shown = -1, tm = [], t0 = performance.now();
    while (pt.samples < samples) {
      if (signal?.aborted) throw new DOMException('Cancelado', 'AbortError');
      if (lost) throw new Error('La tarjeta gráfica ha interrumpido la imagen. Cierra otras pestañas y vuelve a intentarlo.');
      pt.renderSample(); const n = Math.floor(pt.samples);
      if (n !== shown) { shown = n; onProgress?.({ stage: 'light', done: n, total: samples, canvas: c, ms: performance.now() - t0 }); }
      const q0 = performance.now(); await turnoGrafica(ren.getContext()); if (n >= 1) tm.push(performance.now() - q0);
      if (tm.length === 4 && pt.tiles.x < 6 && tm.slice().sort((a, b) => a - b)[2] > 220) { pt.tiles.set(6, 6); pt.reset(); t0 = performance.now(); continue; } // gráfica lenta: trozos más pequeños para no bloquear el equipo
      if (n >= 2 && n < 6 && (performance.now() - t0) / n > 4500) throw new Error('Esta gráfica es lenta para calcular la luz rayo a rayo.');
      const ms = performance.now() - t0; if ((ms > 45e3 && n >= 40) || ms > 3e5) break; // en equipos lentos basta con menos pasadas: después se limpia el ruido
    }
    onProgress?.({ stage: 'finish', done: samples, total: samples, canvas: c });
    const dn = new DenoiseMaterial({ map: pt.target.texture, sigma: 2.4, threshold: .035, kSigma: 1 }), quad = new FullScreenQuad(dn); ren.setRenderTarget(null); quad.render(ren); quad.dispose(); dn.dispose();
    const out = document.createElement('canvas'); out.width = w; out.height = h; const g2 = out.getContext('2d', { willReadFrequently: true }); g2.drawImage(c, 0, 0);
    if (lost || ren.getContext().isContextLost() || g2.getImageData(w >> 1, 4, 1, 1).data[3] < 250) throw new Error('La tarjeta gráfica ha interrumpido la imagen.'); // nunca entregar una imagen vacía
    return grade(out, studio.gift.mood);
  } finally { stop(); }
}

/** Resplandor suave en las luces y viñeta leve. */
export function grade(c, mood) {
  const W = c.width, H = c.height, g = c.getContext('2d'), s = document.createElement('canvas'), k = 8; s.width = W / k | 0; s.height = H / k | 0; const q = s.getContext('2d', { willReadFrequently: true });
  q.drawImage(c, 0, 0, s.width, s.height); const d = q.getImageData(0, 0, s.width, s.height), a = d.data, cut = mood === 'neon' ? 150 : 232;
  for (let i = 0; i < a.length; i += 4) { const m = Math.max(a[i], a[i + 1], a[i + 2]), sat = m - Math.min(a[i], a[i + 1], a[i + 2]), v = Math.max(0, (m - cut) / (255 - cut)) * (mood === 'neon' ? 1 : .35 + .65 * sat / 255); a[i] *= v; a[i + 1] *= v; a[i + 2] *= v; } q.putImageData(d, 0, 0);
  let cur = s; for (let i = 0; i < 3; i++) { const n = document.createElement('canvas'); n.width = Math.max(2, cur.width / 2 | 0); n.height = Math.max(2, cur.height / 2 | 0); const x = n.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(cur, 0, 0, n.width, n.height); cur = n; g.save(); g.globalCompositeOperation = 'screen'; g.globalAlpha = mood === 'neon' ? .5 : .28; g.imageSmoothingQuality = 'high'; g.drawImage(cur, 0, 0, W, H); g.restore(); }
  const v = g.createRadialGradient(W / 2, H * .5, H * .38, W / 2, H * .5, H * .82); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(10,8,20,.13)'); g.fillStyle = v; g.fillRect(0, 0, W, H); return c;
}
