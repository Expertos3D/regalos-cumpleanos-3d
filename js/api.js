// Conexión opcional con un servidor propio (server.py): ideas con Claude e imagen con IA. Sin servidor todo funciona igual y no se simula nada.
const base = () => window.REGALOS_API ?? null; // sin servidor propio no hay funciones de IA
let st; export const estado = () => st ||= (async () => { const no = { ideas: { ready: false }, image: { ready: false } }; if (base() === null) return no; try { const r = await fetch(base() + '/api/status', { signal: AbortSignal.timeout(6000) }); return r.ok ? await r.json() : no; } catch { return no; } })();
async function pedir(ruta, body, signal) { let r; try { r = await fetch(base() + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal }); } catch (e) { if (e.name === 'AbortError') throw e; throw new Error('No hay conexión con el servidor de IA.'); } const d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'El servidor de IA ha respondido con un error ' + r.status + '.'); return d; }
export const ideasIA = (body, signal) => pedir('/api/ideas', body, signal);
export const imagenIA = (body, signal) => pedir('/api/image', body, signal);
