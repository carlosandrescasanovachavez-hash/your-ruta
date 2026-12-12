/* ContaVisión Salmonídeos · CORRECCIONES DEL OPERARIO
 *
 * El conteo automático original queda CONGELADO (no se modifica nunca). Las correcciones se guardan aparte,
 * como una lista de operaciones, y el conteo final se calcula a partir de ambos:
 *   final = automáticos − «no es pez» − «duplicado» + agregados a mano
 *
 * Operaciones:
 *   {t:'agregar', id:'m1', x, y}                  falta un pez (x, y: 0..1 sobre la foto completa)
 *   {t:'quitar', ref:'a12'|'m1', motivo}          motivo: 'no-es-pez' | 'duplicado'
 *   {t:'restaurar', ref:'a12'}                    un punto quitado vuelve a contarse
 * Quitar un punto puesto a mano es solo deshacer un error del operario: no cuenta como falso positivo.
 */
export const MOTIVOS = Object.freeze({ 'no-es-pez': 'No es pez', 'duplicado': 'Duplicado' });

export class Correcciones {
  /* auto: [{id:'a1', x, y, g, n}] */
  constructor(auto = [], ops = []) {
    this.auto = Object.freeze(auto.map(p => Object.freeze({ ...p })));
    this.ops = ops.map(o => ({ ...o }));
    this.rehacerPila = [];
    this.sig = 1 + Math.max(0, ...this.ops.filter(o => o.t === 'agregar').map(o => +o.id.slice(1) || 0));
  }
  get cambios() { return this.ops.length; }
  agregar(x, y) {
    const op = { t: 'agregar', id: 'm' + this.sig++, x, y };
    this._hacer(op); return op;
  }
  quitar(ref, motivo = 'no-es-pez') {
    if (!MOTIVOS[motivo]) throw new Error('motivo desconocido: ' + motivo);
    if (this._quitados().has(ref)) return null;
    const op = { t: 'quitar', ref, motivo };
    this._hacer(op); return op;
  }
  restaurar(ref) {
    if (!this._quitados().has(ref)) return null;
    const op = { t: 'restaurar', ref };
    this._hacer(op); return op;
  }
  _hacer(op) { this.ops.push(op); this.rehacerPila = []; }
  puedeDeshacer() { return this.ops.length > 0; }
  puedeRehacer() { return this.rehacerPila.length > 0; }
  deshacer() { const op = this.ops.pop(); if (op) this.rehacerPila.push(op); return op || null; }
  rehacer() { const op = this.rehacerPila.pop(); if (op) this.ops.push(op); return op || null; }
  borrarTodo() { if (this.ops.length) { this.rehacerPila = [...this.ops].reverse(); this.ops = []; } }

  _quitados() {
    const m = new Map();
    for (const o of this.ops) { if (o.t === 'quitar') m.set(o.ref, o.motivo); else if (o.t === 'restaurar') m.delete(o.ref); }
    return m;
  }
  /* Todos los puntos para dibujar, con su estado: 'activo' | 'no-es-pez' | 'duplicado'.
     Los agregados a mano y luego quitados no aparecen. */
  puntos() {
    const q = this._quitados(), out = [];
    for (const p of this.auto) out.push({ ...p, origen: 'auto', estado: q.get(p.id) || 'activo' });
    for (const o of this.ops) if (o.t === 'agregar' && !q.has(o.id)) out.push({ id: o.id, x: o.x, y: o.y, n: 1, origen: 'manual', estado: 'activo' });
    return out;
  }
  activos() { return this.puntos().filter(p => p.estado === 'activo'); }
  totales() {
    const q = this._quitados();
    let noPez = 0, duplicados = 0;
    for (const p of this.auto) { const m = q.get(p.id); if (m === 'no-es-pez') noPez++; else if (m === 'duplicado') duplicados++; }
    const agregados = this.ops.filter(o => o.t === 'agregar' && !q.has(o.id)).length;
    const auto = this.auto.length;
    return { auto, final: auto - noPez - duplicados + agregados, agregados, noPez, duplicados };
  }
  aJSON() { return { ops: this.ops.map(o => ({ ...o })) }; }
}
