// «Mis regalos»: se guardan en este navegador con IndexedDB (la foto incluida). Nada sale del equipo.
let db; const abrir = () => db ||= new Promise((ok, no) => { const r = indexedDB.open('regalos3d', 1); r.onupgradeneeded = () => r.result.createObjectStore('regalos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }).catch(e => { db = null; throw e; });
const hacer = (modo, f) => abrir().then(d => new Promise((ok, no) => { const t = d.transaction('regalos', modo), q = f(t.objectStore('regalos')); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }));
const claro = e => { throw new Error(e?.name === 'QuotaExceededError' ? 'No queda espacio en el navegador. Borra algún regalo guardado.' : 'Este navegador no deja guardar (¿modo privado?). Descarga los archivos para no perderlos.'); };
export const guardar = x => hacer('readwrite', s => s.put(x)).catch(claro);
export const lista = () => hacer('readonly', s => s.getAll()).then(l => l.sort((a, b) => b.fecha - a.fecha)).catch(() => []);
export const borrar = id => hacer('readwrite', s => s.delete(id)).catch(claro);
