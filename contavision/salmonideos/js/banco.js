/* ContaVisión Salmonídeos · BANCO DE MUESTRAS (en el teléfono o computador, con IndexedDB)
 *
 * Cada muestra guarda la foto ORIGINAL tal como llegó (el mismo archivo, sin recomprimir), una foto anotada,
 * el conteo automático congelado, las correcciones del operario y los datos de la muestra.
 * Formato: ver docs/salmonideos.md («Formato de una muestra»). Versión del formato: FORMATO.
 */
export const FORMATO = 1;
const DB = 'contavision-salmonideos', TIENDA = 'muestras';
let _db = null;

function abrir() {
  if (_db) return _db;
  _db = new Promise((ok, mal) => {
    const rq = indexedDB.open(DB, 1);
    rq.onupgradeneeded = () => {
      const db = rq.result;
      if (!db.objectStoreNames.contains(TIENDA)) {
        const t = db.createObjectStore(TIENDA, { keyPath: 'id' });
        t.createIndex('creada', 'creada');
      }
    };
    rq.onsuccess = () => ok(rq.result);
    rq.onerror = () => { _db = null; mal(rq.error); };
  });
  return _db;
}
async function tx(modo, fn) {
  const db = await abrir();
  return new Promise((ok, mal) => {
    const t = db.transaction(TIENDA, modo), s = t.objectStore(TIENDA);
    let r; const rq = fn(s); if (rq) rq.onsuccess = () => { r = rq.result; };
    t.oncomplete = () => ok(r); t.onerror = () => mal(t.error); t.onabort = () => mal(t.error);
  });
}
export const guardarMuestra = m => tx('readwrite', s => s.put({ ...m, formato: FORMATO, modificada: new Date().toISOString() }));
export const leerMuestra = id => tx('readonly', s => s.get(id));
export const borrarMuestra = id => tx('readwrite', s => s.delete(id));
export const listarMuestras = async () => (await tx('readonly', s => s.getAll()) || []).sort((a, b) => (b.creada || '').localeCompare(a.creada || ''));

/* Pide al navegador que no borre el banco cuando falte espacio (útil en terreno) */
export async function pedirPersistencia() {
  try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) {}
  return false;
}
export async function espacio() {
  try { if (navigator.storage && navigator.storage.estimate) return await navigator.storage.estimate(); } catch (e) {}
  return null;
}
/* Identificador legible y único: M-AAAAMMDD-HHMMSS (+ letra si ya existe) */
export async function nuevoId(fecha = new Date()) {
  const p = n => String(n).padStart(2, '0');
  const base = `M-${fecha.getFullYear()}${p(fecha.getMonth() + 1)}${p(fecha.getDate())}-${p(fecha.getHours())}${p(fecha.getMinutes())}${p(fecha.getSeconds())}`;
  let id = base, k = 0;
  while (await leerMuestra(id)) id = base + String.fromCharCode(97 + k++);
  return id;
}
/* Huella SHA-256 de un archivo: sirve para comprobar que la foto guardada es idéntica a la original */
export async function huella(blob) {
  const h = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return [...new Uint8Array(h)].map(b => b.toString(16).padStart(2, '0')).join('');
}
