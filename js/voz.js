// Grabación o archivo de audio convertidos en una onda de 150 valores. El sonido no sale del navegador.
import { rnd } from './estilos.js';
const N = 150; let ctx; const AC = () => ctx ||= new (window.AudioContext || window.webkitAudioContext)();
export async function onda(buf) {
  let a; try { a = await AC().decodeAudioData(buf.slice(0)); } catch { throw new Error('No puedo leer ese audio. Prueba con MP3, M4A, WAV u OGG.'); }
  const ch = a.getChannelData(0), W = Math.max(1, Math.round(a.sampleRate * .02)), e = []; for (let i = 0; i + W <= ch.length; i += W) { let s = 0; for (let k = 0; k < W; k++) s += ch[i + k] ** 2; e.push(Math.sqrt(s / W)); } if (e.length < 15) throw new Error('El audio es demasiado corto: hace falta al menos medio segundo.');
  const top = [...e].sort((p, q) => p - q)[e.length * .97 | 0] || 0; if (top < .004) throw new Error('No se oye nada en la grabación. Acércate al micrófono y repite.');
  const on = e.map(v => v > top * .09), i0 = Math.max(0, on.indexOf(true) - 2), i1 = Math.min(e.length, on.lastIndexOf(true) + 3), cut = e.slice(i0, i1), w = new Float32Array(N); for (let i = 0; i < N; i++) { const p = i / N * cut.length, q = Math.max(p + 1, (i + 1) / N * cut.length); let m = 0; for (let k = Math.floor(p); k < Math.min(cut.length, Math.ceil(q)); k++) m = Math.max(m, cut[k]); w[i] = Math.min(1, m / top) ** .8; }
  return { wave: w, segundos: cut.length * .02 };
}
/** Graba con el micrófono. Devuelve stop(); nivel(v) recibe el volumen en directo. */
export async function grabar({ nivel, max = 15, fin }) {
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw new Error('Este navegador no deja grabar aquí. Sube un archivo de audio.'); let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { throw new Error(e.name === 'NotAllowedError' ? 'No hay permiso para usar el micrófono. Actívalo en el navegador o sube un audio.' : 'No encuentro ningún micrófono. Sube un archivo de audio.'); }
  await AC().resume(); const src = AC().createMediaStreamSource(st), an = AC().createAnalyser(); an.fftSize = 1024; src.connect(an); const d = new Float32Array(1024), rec = new MediaRecorder(st), parts = [], t0 = performance.now(); let raf, done = false; rec.ondataavailable = e => e.data.size && parts.push(e.data);
  const loop = () => { an.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; const t = (performance.now() - t0) / 1e3; nivel?.(Math.min(1, Math.sqrt(s / 1024) * 5), t); if (t > max) stop(); else raf = requestAnimationFrame(loop); }, stop = () => { if (done) return; done = true; cancelAnimationFrame(raf); if (rec.state !== 'inactive') rec.stop(); };
  rec.onstop = () => { st.getTracks().forEach(t => t.stop()); src.disconnect(); fin(new Blob(parts, { type: rec.mimeType })); }; rec.start(); loop(); return stop;
}
/** Onda de ejemplo: sílabas y pausas inventadas. */
export function ondaEjemplo(seed = 5) { const r = rnd(seed), out = new Float32Array(N); for (const [p, k] of [[6, 3], [24, 5], [55, 2], [70, 4], [96, 6], [128, 3]]) for (let j = 0; j < k; j++) { const s = p + j * 4.6 + r() * 1.2, a = (.42 + r() * .58) * (j === k - 1 ? .7 : 1), w = 1.15 + r() * .7; for (let i = 0; i < N; i++) out[i] = Math.max(out[i], a * Math.exp(-(((i - s) / w) ** 2))); } return out; }
