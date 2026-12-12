/* ContaVisión Salmonídeos · DETECTORES DISPONIBLES
 *
 * Punto único donde se declara con qué se puede contar. Hoy hay uno solo funcionando: el conteo clásico
 * (procesamiento de imagen). La IA especializada en salmónidos se declara aquí, pero queda en
 * «pendiente de entrenamiento» hasta que exista un modelo entrenado con fotos reales y validado:
 * NUNCA se muestran resultados simulados como si fueran de ese modelo.
 *
 * Cuando exista el modelo (Fase 4), se registrará en modelos/registro.json con su versión, licencia y métricas,
 * y se ejecutará en el teléfono (onnxruntime-web, sin servidor). Ver modelos/README.md.
 */
import { METODO } from './conteo-clasico.js';

export const DETECTORES = [
  { ...METODO, estado: 'disponible', detalle: 'Separa los peces del fondo y estima cuántos hay en cada grupo. No es inteligencia artificial.' },
  { id: 'ia-salmonidos', nombre: 'IA especializada en salmónidos', tipo: 'Modelo de detección entrenado con fotos de pisciculturas',
    estado: 'pendiente-entrenamiento', version: null,
    detalle: 'Pendiente de entrenamiento: todavía no existe un modelo entrenado y validado con fotos reales de alevines, smolt y juveniles.' }
];

/* Lee modelos/registro.json si existe. Un modelo solo se habilita si el registro lo declara «validado». */
export async function cargarRegistro() {
  try {
    const r = await fetch(new URL('../modelos/registro.json', import.meta.url), { cache: 'no-cache' });
    if (!r.ok) return [];
    const j = await r.json();
    return Array.isArray(j.modelos) ? j.modelos : [];
  } catch (e) { return []; }
}
export function estadoIA(registro) {
  const m = registro.find(x => x.tarea === 'salmonidos' && x.estado === 'validado');
  return m ? { estado: 'validado', modelo: m } : { estado: 'pendiente-entrenamiento', modelo: null };
}
