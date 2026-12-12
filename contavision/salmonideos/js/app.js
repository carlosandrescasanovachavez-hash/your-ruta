/* ContaVisión Salmonídeos · PANTALLA PRINCIPAL
 * Une el visor, el conteo, las correcciones y el banco de muestras. No comparte configuración ni datos con
 * ContaVisión General: usa su propia clave de configuración (cvsal_cfg) y su propia base de datos.
 */
import { Visor } from './visor.js';
import { Correcciones, MOTIVOS } from './correcciones.js';
import { METODO, contarClasico } from './conteo-clasico.js';
import * as banco from './banco.js';
import { DETECTORES, cargarRegistro, estadoIA } from './modelo.js';

const $ = s => document.querySelector(s);
const MAXV = 4096;                                   // lado máximo de la foto en pantalla (la original se guarda entera)
const ANCHO = { normal: 1000, alto: 2000 };          // ancho con que se cuenta
const CFG = 'cvsal_cfg';
const cfg = Object.assign({ detalle: 'normal', aplicarAjustes: false, ultimoLote: '' }, leerCfg());
function leerCfg() { try { return JSON.parse(localStorage.getItem(CFG)) || {}; } catch (e) { return {}; } }
function guardarCfg() { try { localStorage.setItem(CFG, JSON.stringify(cfg)); } catch (e) {} }

const E = {
  archivo: null, nombre: '', tipo: '', bytes: 0, W: 0, H: 0, bmp: null, fechaArchivo: null,
  conteo: null,       // resultado congelado del conteo automático (sin los puntos: esos van en corr.auto)
  corr: null,         // Correcciones
  modo: 'agregar',
  muestra: null,      // {id, creada} si la foto viene del banco o ya se guardó
  sucio: false,       // hay cambios sin guardar
  firmaConteo: ''     // ajustes con que se contó (para avisar si cambian)
};

/* ---------- visor ---------- */
const visor = new Visor($('#lienzo'), {
  alTocar: tocar,
  alCambiarRecorte: () => { avisarDesactualizado(); toast('Zona marcada. Toca ✓ Listo y luego ▶ Contar peces'); },
  alCambiarZoom: s => zoomUI(s),
  dibujarEncima: dibujarMarcas,
  alBorrar: borrarCon, alFinBorrar: finBorrar
});
function zoomUI(s = visor.nivel) {
  const z = s > 1.01;
  $('#bZmenos').hidden = !z; $('#bZnivel').hidden = !z;
  $('#bZnivel').textContent = (s < 2 ? s.toFixed(1) : Math.round(s)) + '×';
}
$('#bZmas').onclick = () => visor.acercar();
$('#bZmenos').onclick = () => visor.alejar();
$('#bZnivel').onclick = () => visor.completa();
$('#bMarcas').onclick = () => {
  visor.ocultarMarcas = !visor.ocultarMarcas; visor.dibujar();
  $('#bMarcas').classList.toggle('on', visor.ocultarMarcas); $('#bMarcas').textContent = visor.ocultarMarcas ? '🙈' : '👁';
  toast(visor.ocultarMarcas ? 'Foto sin puntos (toca 🙈 para volver a verlos)' : 'Puntos visibles');
};

/* ---------- pantalla completa ----------
   La foto ocupa toda la pantalla con las herramientas abajo (lápiz, goma, mover, deshacer). El botón «atrás»
   de Android también sale. Si el navegador lo permite, se esconde además la barra del navegador. */
let fsHist = false;
const enFS = () => $('#marco').classList.contains('completa');
function pantallaCompleta(on) {
  const m = $('#marco');
  if (on === enFS()) return;
  m.classList.toggle('completa', on); document.body.classList.toggle('fs', on);
  $('#bAmpliar').classList.toggle('on', on);
  $('#bAmpliar').title = on ? 'Salir de pantalla completa' : 'Ver la foto en pantalla completa';
  if (on) {
    altoBarra();
    try { history.pushState({ cvsFS: 1 }, ''); fsHist = true; } catch (e) {}
    if (m.requestFullscreen && !document.fullscreenElement) m.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    if (E.W > E.H * 1.3 && innerHeight > innerWidth) toast('Consejo: gira el teléfono para ver la foto más grande');
  } else {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (fsHist) { fsHist = false; history.back(); }
  }
  visor._touch(); actualizar();
}
function altoBarra() { if (enFS()) $('#marco').style.setProperty('--altoBarra', $('#barraFS').offsetHeight + 'px'); }
window.addEventListener('resize', altoBarra);
window.addEventListener('popstate', () => { if (fsHist) { fsHist = false; pantallaCompleta(false); } });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && enFS()) pantallaCompleta(false); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && enFS()) pantallaCompleta(false); });
$('#bAmpliar').onclick = () => pantallaCompleta(!enFS());
$('#fsSalir').onclick = () => pantallaCompleta(false);
$('#segModoFS').onclick = e => { const b = e.target.closest('button[data-v]'); if (b) ponerModo(b.dataset.v); };
$('#fsDeshacer').onclick = () => $('#bDeshacer').click();
$('#fsRehacer').onclick = () => $('#bRehacer').click();
$('#fsContar').onclick = () => $('#bContar').click();

/* ---------- abrir una foto ---------- */
$('#inCam').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) abrirArchivo(f); };
$('#inGal').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) abrirArchivo(f); };

async function decodificar(blob) {
  let bmp;
  try { bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
  catch (e) {   // respaldo: a través de una imagen
    const url = URL.createObjectURL(blob), im = new Image();
    try { im.src = url; await im.decode(); bmp = im; } finally { setTimeout(() => URL.revokeObjectURL(url), 0); }
  }
  const W = bmp.naturalWidth || bmp.width, H = bmp.naturalHeight || bmp.height;
  if (!W || !H) throw new Error('foto vacía');
  let vista = bmp;
  if (Math.max(W, H) > MAXV) {   // en pantalla basta con 4096 px; la original se guarda completa
    const k = MAXV / Math.max(W, H), c = document.createElement('canvas');
    c.width = Math.round(W * k); c.height = Math.round(H * k);
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(bmp, 0, 0, c.width, c.height);
    vista = c; if (bmp.close) bmp.close();
  }
  return { vista, W, H };
}
async function abrirArchivo(file, muestra = null) {
  if (!muestra && E.sucio && !confirm('Hay un conteo sin guardar. ¿Abrir otra foto igual?')) return;
  if (file.type && !file.type.startsWith('image/')) { toast('Eso no es una foto'); return; }
  ocupado('Abriendo la foto…');
  try {
    const { vista, W, H } = await decodificar(file);
    if (E.bmp && E.bmp.close) E.bmp.close();
    Object.assign(E, { archivo: file, nombre: file.name || (muestra && muestra.foto.nombre) || 'foto', tipo: file.type, bytes: file.size,
      W, H, bmp: vista, fechaArchivo: file.lastModified ? new Date(file.lastModified) : new Date(),
      conteo: null, corr: null, muestra: null, sucio: false, firmaConteo: '' });
    visor.ponerFoto(vista, W, H);
    visor.ponerAjustes({ brillo: 100, contraste: 100 });
    $('#rBrillo').value = 100; $('#rContraste').value = 100; actualizarSalidasAjuste();
    $('#vacio').hidden = true; $('#zoom').hidden = false; $('#herr').hidden = false; $('#pEdit').hidden = true; zoomUI(1);
    $('#infoFoto').textContent = `${E.nombre} · ${W}×${H} px (${(W * H / 1e6).toFixed(1)} MP) · ${(E.bytes / 1048576).toFixed(1)} MB`;
    cerrarPaneles(); $('#pGuardar').hidden = true;
    if (!muestra) { actualizar(); toast('Foto lista. Toca ▶ Contar peces'); }
  } catch (e) {
    console.error(e); toast('No se pudo abrir esa foto');
  } finally { ocupado(null); }
}

/* ---------- recorte y ajustes ---------- */
function cerrarPaneles() { $('#pRecorte').hidden = true; $('#pAjustes').hidden = true; visor.ponerModoRecorte(false); $('#bRecortar').classList.remove('on'); $('#bAjustes').classList.remove('on'); }
$('#bRecortar').onclick = () => {
  const abrir = $('#pRecorte').hidden; cerrarPaneles();
  if (abrir) { $('#pRecorte').hidden = false; $('#bRecortar').classList.add('on'); visor.ponerModoRecorte(true); toast('Arrastra un dedo sobre la foto para marcar la zona'); }
};
$('#bRecListo').onclick = () => cerrarPaneles();
$('#bRecQuitar').onclick = () => { visor.ponerRecorte(null); avisarDesactualizado(); toast('Sin recorte: se cuenta la foto completa'); };
$('#bAjustes').onclick = () => { const abrir = $('#pAjustes').hidden; cerrarPaneles(); if (abrir) { $('#pAjustes').hidden = false; $('#bAjustes').classList.add('on'); } };
$('#bAjListo').onclick = () => cerrarPaneles();
function actualizarSalidasAjuste() { $('#oBrillo').textContent = $('#rBrillo').value + '%'; $('#oContraste').textContent = $('#rContraste').value + '%'; }
for (const id of ['#rBrillo', '#rContraste']) $(id).oninput = () => {
  actualizarSalidasAjuste();
  visor.ponerAjustes({ brillo: +$('#rBrillo').value, contraste: +$('#rContraste').value });
  if (cfg.aplicarAjustes) avisarDesactualizado();
};
$('#bAjReset').onclick = () => { $('#rBrillo').value = 100; $('#rContraste').value = 100; actualizarSalidasAjuste(); visor.ponerAjustes({ brillo: 100, contraste: 100 }); if (cfg.aplicarAjustes) avisarDesactualizado(); };
$('#cAplicar').checked = cfg.aplicarAjustes;
$('#cAplicar').onchange = e => { cfg.aplicarAjustes = e.target.checked; guardarCfg(); avisarDesactualizado(); };
function segDetalleUI() { for (const b of $('#segDetalle').querySelectorAll('button')) b.classList.toggle('on', b.dataset.v === cfg.detalle); }
$('#segDetalle').onclick = e => { const b = e.target.closest('button'); if (!b) return; cfg.detalle = b.dataset.v; guardarCfg(); segDetalleUI(); avisarDesactualizado(); };
segDetalleUI();

/* firma de lo que cambia el conteo: si cambia después de contar, se avisa */
function firma() {
  const r = visor.recorte, a = cfg.aplicarAjustes ? visor.ajustes : null;
  return JSON.stringify([r && [r.x, r.y, r.w, r.h].map(v => +v.toFixed(4)), a && [a.brillo, a.contraste], cfg.detalle]);
}
function avisarDesactualizado() {
  const v = !!E.conteo && firma() !== E.firmaConteo;
  $('#avisoViejo').hidden = !v;
  if (v) $('#avisoViejo').textContent = 'Cambiaste el recorte o los ajustes después de contar. Toca ▶ Contar peces para actualizar el conteo automático.';
}

/* ---------- contar ---------- */
let worker = null, sigId = 1;
const pendientes = new Map();
function contarEnHilo(imagen, opciones) {
  if (!worker && worker !== false) {
    try {
      worker = new Worker(new URL('./conteo-worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = e => { const p = pendientes.get(e.data.id); if (!p) return; pendientes.delete(e.data.id); e.data.ok ? p.ok(e.data.r) : p.mal(new Error(e.data.error)); };
      worker.onerror = e => { e.preventDefault(); worker.terminate(); worker = false; for (const [, p] of pendientes) p.mal(new Error('hilo')); pendientes.clear(); };
    } catch (e) { worker = false; }
  }
  if (!worker) return Promise.resolve(contarClasico(imagen, opciones));   // respaldo: en el hilo principal
  return new Promise((ok, mal) => {
    const id = sigId++; pendientes.set(id, { ok, mal });
    const px = imagen.data.buffer;   // se transfiere (no se copia): después ya no se puede usar aquí
    worker.postMessage({ id, ancho: imagen.width, alto: imagen.height, pixeles: px, opciones }, [px]);
  });
}
/* imagen que se cuenta: la zona recortada (o toda la foto) al ancho elegido, con o sin brillo/contraste */
function imagenParaContar() {
  const r = visor.recorte || { x: 0, y: 0, w: 1, h: 1 }, src = E.bmp;
  const sw = src.width, sh = src.height, rx = r.x * sw, ry = r.y * sh, rw = r.w * sw, rh = r.h * sh;
  const w = Math.max(16, Math.round(Math.min(ANCHO[cfg.detalle] || 1000, rw))), h = Math.max(16, Math.round(rh * w / rw));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  if (cfg.aplicarAjustes) { const f = visor.filtroCSS(); if (f !== 'none') x.filter = f; }
  x.imageSmoothingQuality = 'high';
  x.drawImage(src, rx, ry, rw, rh, 0, 0, w, h);
  return { img: x.getImageData(0, 0, w, h), r };
}
$('#bContar').onclick = async () => {
  if (!E.bmp) return;
  if (E.corr && E.corr.cambios && !confirm(`Volver a contar descarta tus ${E.corr.cambios} correcciones. ¿Seguir?`)) return;
  cerrarPaneles(); ocupado('Contando peces…');
  try {
    await new Promise(r => setTimeout(r, 30));   // deja que se vea «Contando…»
    const { img, r } = imagenParaContar();
    const opciones = { borde: visor.recorte ? 0 : 3 };
    const res = await contarEnHilo(img, opciones)
      .catch(() => contarClasico(imagenParaContar().img, opciones));   // si el hilo aparte falla, se cuenta aquí
    // puntos en coordenadas de la foto completa (0..1)
    const auto = res.puntos.map((p, i) => ({ id: 'a' + (i + 1), x: +(r.x + (p.x + .5) / res.ancho * r.w).toFixed(6), y: +(r.y + (p.y + .5) / res.alto * r.h).toFixed(6), g: p.g, n: p.n }));
    E.conteo = { metodo: { ...METODO }, opciones: res.opciones, detalle: cfg.detalle, anchoAnalisis: res.ancho, altoAnalisis: res.alto,
      ms: res.ms, rango: res.rango, info: res.info, recorte: visor.recorte ? { ...visor.recorte } : null,
      ajustes: { ...visor.ajustes, aplicadosAlConteo: cfg.aplicarAjustes }, fecha: new Date().toISOString() };
    E.corr = new Correcciones(auto); E.firmaConteo = firma(); E.sucio = true;
    $('#pEdit').hidden = false; ponerModo('agregar');
    actualizar();
    toast(`${auto.length} peces detectados. Revisa los puntos y corrige si falta o sobra alguno`);
  } catch (e) { console.error(e); toast('No se pudo contar esta foto'); }
  finally { ocupado(null); }
};

/* ---------- correcciones ---------- */
const AYUDA = {
  'agregar': '<b>Lápiz:</b> toca cada pez que <b>no tenga punto</b> (se suma uno). Si tocas una ✕, ese punto vuelve a contarse.',
  'no-es-pez': '<b>Goma:</b> toca o <b>pasa el dedo</b> sobre los puntos que están en algo que <b>no es un pez</b> (reflejo, sombra, burbuja, partícula, mancha). Con dos dedos acercas y mueves la foto.',
  'duplicado': '<b>Goma de duplicados:</b> toca o pasa el dedo sobre el punto que <b>sobra</b> cuando un mismo pez quedó con dos puntos. Con dos dedos acercas y mueves la foto.',
  'mirar': 'Los toques no cambian nada: acerca y mueve la foto con libertad.'
};
function ponerModo(m) {
  E.modo = m;
  for (const b of document.querySelectorAll('#segModo button, #segModoFS button[data-v]')) b.classList.toggle('on', b.dataset.v === m);
  $('#edAyuda').innerHTML = AYUDA[m] + ' <span class="peq">Para ver mejor, acerca la foto con dos dedos, con ＋ o en pantalla completa ⛶.</span>';
  visor.ponerGoma(m === 'no-es-pez' || m === 'duplicado');
}
/* goma: al pasar el dedo se quitan todos los puntos que toca el círculo; toda la pasada es un solo «deshacer» */
function borrarCon(u, v, inicio) {
  if (!E.corr || visor.ocultarMarcas || visor.modoRecorte) return;
  if (inicio || !E.trazo) E.trazo = { id: 't' + Date.now().toString(36), n: 0 };
  const k = visor.escalaPantalla, rad = visor.radioGoma * k, [px, py] = visor.aCanvas(u, v);
  let algo = false;
  for (const p of E.corr.activos()) {
    const [x, y] = visor.aCanvas(p.x, p.y);
    if (Math.hypot(x - px, y - py) <= rad && E.corr.quitar(p.id, E.modo, E.trazo.id)) { E.trazo.n++; algo = true; }
  }
  if (algo) { E.sucio = true; actualizar(); }
}
function finBorrar() {
  const t = E.trazo; E.trazo = null;
  if (!t) return;
  toast(t.n ? `Goma: −${t.n} · ${MOTIVOS[E.modo].toLowerCase()} (↶ deshace la pasada completa)` : 'La goma no pasó por ningún punto');
}
$('#segModo').onclick = e => { const b = e.target.closest('button'); if (b) ponerModo(b.dataset.v); };
function cercano(u, v, filtro, radioCss = 26) {
  const k = visor.escalaPantalla, rad = radioCss * k; let mejor = null, md = rad;
  const [px, py] = visor.aCanvas(u, v);
  for (const p of E.corr.puntos()) {
    if (!filtro(p)) continue;
    const [x, y] = visor.aCanvas(p.x, p.y), d = Math.hypot(x - px, y - py);
    if (d < md) { md = d; mejor = p; }
  }
  return mejor;
}
function tocar(u, v) {
  if (visor.modoRecorte) return;
  if (!E.corr) { if (E.bmp) toast('Primero toca ▶ Contar peces'); return; }
  if (visor.ocultarMarcas) { $('#bMarcas').click(); return; }
  const m = E.modo;
  if (m === 'mirar') return;
  if (m === 'agregar') {
    const x = cercano(u, v, p => p.estado !== 'activo', 18);
    if (x && !cercano(u, v, p => p.estado === 'activo', 12)) { E.corr.restaurar(x.id); return cambio('Vuelve a contarse ✓'); }
    E.corr.agregar(+u.toFixed(6), +v.toFixed(6)); return cambio('+1 pez');
  }
  const p = cercano(u, v, q => q.estado === 'activo');
  if (!p) { toast('Toca encima del punto'); return; }
  E.corr.quitar(p.id, m);
  cambio(p.origen === 'manual' ? 'Quitado el punto puesto a mano' : `−1 · ${MOTIVOS[m].toLowerCase()}`);
}
function cambio(msg) { E.sucio = true; actualizar(); if (msg) toast(msg); }
$('#bDeshacer').onclick = () => { if (E.corr && E.corr.deshacer()) cambio('Deshecho'); };
$('#bRehacer').onclick = () => { if (E.corr && E.corr.rehacer()) cambio('Rehecho'); };
$('#bBorrarCorr').onclick = () => { if (E.corr && E.corr.cambios && confirm('¿Borrar todas las correcciones? (se puede rehacer)')) { E.corr.borrarTodo(); cambio('Correcciones borradas'); } };
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || /input|textarea|select/i.test(e.target.tagName)) return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); $('#bDeshacer').click(); }
  else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); $('#bRehacer').click(); }
});

/* ---------- marcas sobre la foto ---------- */
const COL = { solo: '#22e07a', grupo: '#ffb020', manual: '#a78bfa', malo: '#ff4d4f', dup: '#c3ccd1' };
function dibujarMarcas(ctx, v) {
  if (!E.corr) return;
  const T = v.T, dpr = T.dpr, pts = E.corr.puntos();
  const dentro = (x, y) => x > -20 && y > -20 && x < T.cw + 20 && y < T.ch + 20;
  const vis = pts.filter(p => p.estado === 'activo' && dentro(...v.aCanvas(p.x, p.y))).length;
  const numeros = vis <= 140;
  const r = 4.2 * dpr, fs = Math.round(11.5 * dpr);
  ctx.save(); ctx.lineJoin = 'round';
  ctx.font = `800 ${fs}px system-ui,sans-serif`; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
  let n = 0;
  for (const p of pts) {
    const [x, y] = v.aCanvas(p.x, p.y);
    if (p.estado === 'activo') n++;
    if (!dentro(x, y)) continue;
    if (p.estado !== 'activo') {   // quitados: ✕ rojo (no es pez) o ⧉ gris (duplicado)
      const t = p.estado === 'duplicado' ? '⧉' : '✕';
      ctx.font = `900 ${Math.round(fs * 1.25)}px system-ui,sans-serif`; ctx.textAlign = 'center';
      ctx.lineWidth = 3 * dpr; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(t, x, y);
      ctx.fillStyle = p.estado === 'duplicado' ? COL.dup : COL.malo; ctx.fillText(t, x, y);
      ctx.font = `800 ${fs}px system-ui,sans-serif`; ctx.textAlign = 'left';
      continue;
    }
    const col = p.origen === 'manual' ? COL.manual : p.n > 1 ? COL.grupo : COL.solo;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
    ctx.lineWidth = 1.4 * dpr; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.stroke();
    if (numeros) {
      const t = p.origen === 'manual' ? '+' + n : String(n);
      ctx.lineWidth = 3 * dpr; ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.strokeText(t, x + 5.5 * dpr, y - 6 * dpr);
      ctx.fillStyle = p.origen === 'manual' ? '#e9ddff' : '#ffe95c'; ctx.fillText(t, x + 5.5 * dpr, y - 6 * dpr);
    }
  }
  ctx.restore();
}

/* ---------- resultado ---------- */
function actualizar() {
  visor.dibujar();
  const c = E.corr, t = c ? c.totales() : null;
  $('#nFinal').textContent = t ? t.final : '—';
  $('#nAuto').textContent = t ? t.auto : '—';
  const L = [];
  if (t) {
    if (t.agregados) L.push(`<li class="mas">+${t.agregados} agregado${t.agregados > 1 ? 's' : ''} a mano</li>`);
    if (t.noPez) L.push(`<li class="menos">−${t.noPez} no ${t.noPez > 1 ? 'eran peces' : 'era pez'}</li>`);
    if (t.duplicados) L.push(`<li class="menos">−${t.duplicados} duplicado${t.duplicados > 1 ? 's' : ''}</li>`);
    const gr = E.conteo.info.grupos || 0;
    if (gr) L.push(`<li>${gr} grupo${gr > 1 ? 's' : ''} encimado${gr > 1 ? 's' : ''} (puntos estimados)</li>`);
    if (E.conteo.rango.lo !== E.conteo.rango.hi) L.push(`<li>Rango probable automático: ${E.conteo.rango.lo}–${E.conteo.rango.hi}</li>`);
  }
  $('#desglose').innerHTML = L.join('');
  if (E.conteo) {
    const k = E.conteo;
    $('#metodo').innerHTML = `Método: <b>${k.metodo.nombre} ${k.metodo.version}</b> — ${k.metodo.tipo}. ` +
      `Analizada a ${k.anchoAnalisis}×${k.altoAnalisis} px${k.recorte ? ' (solo la zona recortada)' : ''} en ${(k.ms / 1000).toFixed(1)} s` +
      `${k.ajustes.aplicadosAlConteo && (k.ajustes.brillo !== 100 || k.ajustes.contraste !== 100) ? ', con brillo y contraste ajustados' : ''}.` +
      `${k.info.water ? ' Agua de color: separé los peces por su tono.' : ''}`;
  } else $('#metodo').innerHTML = E.bmp ? 'Toca <b>▶ Contar peces</b>. Antes puedes recortar la zona o ajustar brillo y contraste.' : 'Toma o elige una foto y toca <b>▶ Contar peces</b>.';
  $('#accRes').hidden = !E.conteo;
  $('#bDeshacer').disabled = !(c && c.puedeDeshacer()); $('#bRehacer').disabled = !(c && c.puedeRehacer());
  $('#bBorrarCorr').disabled = !(c && c.cambios);
  // barra de pantalla completa
  $('#fsDeshacer').disabled = $('#bDeshacer').disabled; $('#fsRehacer').disabled = $('#bRehacer').disabled;
  for (const b of $('#segModoFS').querySelectorAll('button[data-v], #fsDeshacer, #fsRehacer')) b.hidden = !c;
  $('#fsContar').hidden = !!c || !E.bmp;
  $('#fsTotal').innerHTML = t ? `<b>${t.final}</b> peces · automático ${t.auto}` +
      `${t.agregados ? ' · +' + t.agregados : ''}${t.noPez + t.duplicados ? ' · −' + (t.noPez + t.duplicados) : ''}`
    : E.bmp ? 'Toca ▶ Contar para marcar los peces' : '';
  altoBarra();
  avisarDesactualizado();
}

/* ---------- imagen anotada ---------- */
async function imagenAnotada(max = 2048) {
  const k = Math.min(1, max / Math.max(E.W, E.H)), w = Math.round(E.W * k), h = Math.round(E.H * k), cab = Math.round(Math.max(40, w * .045));
  const c = document.createElement('canvas'); c.width = w; c.height = h + cab;
  const x = c.getContext('2d');
  x.fillStyle = '#0b4f5c'; x.fillRect(0, 0, w, cab);
  x.drawImage(E.bmp, 0, cab, w, h);
  // marcas con la misma lógica del visor, sobre un "visor" fijo sin zoom
  const vv = { T: { ox: 0, oy: cab, dw: w, dh: h, cw: w, ch: h + cab, dpr: Math.max(1, w / 1000) }, aCanvas: (u, v) => [u * w, cab + v * h] };
  dibujarMarcas(x, vv);
  const t = E.corr.totales(), id = E.muestra ? E.muestra.id : '';
  x.fillStyle = '#fff'; x.font = `700 ${Math.round(cab * .42)}px system-ui,sans-serif`; x.textBaseline = 'middle';
  x.fillText(`ContaVisión Salmonídeos ${id ? '· ' + id + ' ' : ''}· Final ${t.final} (automático ${t.auto}${t.agregados ? ' +' + t.agregados : ''}${t.noPez + t.duplicados ? ' −' + (t.noPez + t.duplicados) : ''})`, cab * .3, cab / 2);
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', .9));
}
function descargar(blob, nombre) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
$('#bDescargar').onclick = async () => { if (E.corr) descargar(await imagenAnotada(), `${E.muestra ? E.muestra.id : 'conteo'}_anotada.jpg`); };

/* ---------- guardar muestra ---------- */
const aLocal = d => { const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
$('#bAbrirGuardar').onclick = async () => {
  $('#pGuardar').hidden = false;
  if (!E.muestra) {
    // primero lo inmediato, para no pisar lo que el operario alcance a escribir mientras se genera el identificador
    $('#fId').value = ''; $('#fLote').value = cfg.ultimoLote || ''; $('#fNotas').value = '';
    $('#fFecha').value = aLocal(E.fechaArchivo || new Date());
    const id = await banco.nuevoId(); if (!$('#fId').value) $('#fId').value = id;
  }
  $('#pGuardar').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); $('#fLote').focus();
};
$('#bCancelarGuardar').onclick = () => { $('#pGuardar').hidden = true; };
$('#bGuardar').onclick = async () => {
  const id = $('#fId').value.trim();
  if (!id) { toast('Falta el identificador'); return; }
  if ((!E.muestra || E.muestra.id !== id) && await banco.leerMuestra(id) && !confirm(`Ya existe una muestra «${id}». ¿Reemplazarla?`)) return;
  ocupado('Guardando…');
  try {
    if (E.muestra && E.muestra.id !== id) E.muestra = { id, creada: new Date().toISOString() };
    if (!E.muestra) E.muestra = { id, creada: new Date().toISOString() };
    const t = E.corr.totales(), anotada = await imagenAnotada(), mini = await miniatura();
    const fecha = $('#fFecha').value ? new Date($('#fFecha').value).toISOString() : null;
    const m = {
      id, creada: E.muestra.creada,
      lote: $('#fLote').value.trim(), etapa: $('#fEtapa').value, fechaCaptura: fecha, notas: $('#fNotas').value.trim(),
      foto: { blob: E.archivo, nombre: E.nombre, tipo: E.tipo, bytes: E.bytes, ancho: E.W, alto: E.H, sha256: await banco.huella(E.archivo) },
      anotada, miniatura: mini,
      conteo: { ...E.conteo, puntos: E.corr.auto.map(p => ({ ...p })) },
      correcciones: E.corr.aJSON(),
      totales: t,
      verificacion: { estado: E.corr.cambios ? 'corregida' : 'automatica', cantidadReal: null, verificadaPor: null, fecha: null }
    };
    await banco.guardarMuestra(m);
    cfg.ultimoLote = m.lote; guardarCfg();
    E.sucio = false; $('#pGuardar').hidden = true;
    toast(`Muestra ${id} guardada ✓`); await pintarHistorial(); banco.pedirPersistencia();
  } catch (e) { console.error(e); toast('No se pudo guardar: ' + (e.message || e)); }
  finally { ocupado(null); }
};
async function miniatura() {
  const w = 160, h = Math.round(160 * E.H / E.W), c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d').drawImage(E.bmp, 0, 0, w, h); return c.toDataURL('image/jpeg', .7);
}

/* ---------- historial ---------- */
const fmt = iso => iso ? new Date(iso).toLocaleString('es-CL', { dateStyle: 'short', timeStyle: 'short' }) : '—';
const ETAPA = { alevin: 'Alevín', smolt: 'Smolt', juvenil: 'Juvenil', otro: 'Otra' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let lista = [];
async function pintarHistorial() {
  try { lista = await banco.listarMuestras(); } catch (e) { lista = []; $('#historial').innerHTML = '<li class="vacia">No se pudo abrir el banco de muestras en este navegador.</li>'; return; }
  $('#bCsv').disabled = !lista.length;
  $('#lLotes').innerHTML = [...new Set(lista.map(m => m.lote).filter(Boolean))].map(l => `<option value="${esc(l)}">`).join('');
  $('#historial').innerHTML = lista.length ? lista.map(m => `<li>
      <img src="${m.miniatura || ''}" alt="">
      <div><div class="t">${esc(m.id)}</div>
        <div class="d">${esc(m.lote || 'Sin lote')} · ${ETAPA[m.etapa] || ''} · ${fmt(m.fechaCaptura || m.creada)}</div>
        <div class="n">Automático <b>${m.totales.auto}</b> → final <b>${m.totales.final}</b></div></div>
      <div class="acc"><button class="btn" data-abrir="${esc(m.id)}">Abrir</button><button class="btn suave" data-borrar="${esc(m.id)}">Borrar</button></div>
    </li>`).join('') : '<li class="vacia">Aún no hay muestras guardadas en este equipo.</li>';
  const es = await banco.espacio();
  $('#espacio').textContent = es && es.quota ? `Espacio usado en este equipo: ${(es.usage / 1048576).toFixed(1)} MB de ${(es.quota / 1073741824).toFixed(1)} GB disponibles.` : '';
}
$('#historial').onclick = async e => {
  const a = e.target.closest('[data-abrir]'), b = e.target.closest('[data-borrar]');
  if (a) abrirMuestra(a.dataset.abrir);
  if (b && confirm(`¿Borrar la muestra ${b.dataset.borrar}? Se borra la foto guardada y sus correcciones.`)) {
    await banco.borrarMuestra(b.dataset.borrar);
    if (E.muestra && E.muestra.id === b.dataset.borrar) E.muestra = null;
    toast('Muestra borrada'); pintarHistorial();
  }
};
async function abrirMuestra(id) {
  if (E.sucio && !confirm('Hay un conteo sin guardar. ¿Abrir la muestra igual?')) return;
  const m = await banco.leerMuestra(id); if (!m) { toast('No encontré esa muestra'); return; }
  await abrirArchivo(m.foto.blob, m);
  Object.assign(E, { nombre: m.foto.nombre, tipo: m.foto.tipo, bytes: m.foto.bytes });
  const k = m.conteo;
  visor.ponerRecorte(k.recorte || null);
  $('#rBrillo').value = k.ajustes.brillo; $('#rContraste').value = k.ajustes.contraste; actualizarSalidasAjuste();
  visor.ponerAjustes({ brillo: k.ajustes.brillo, contraste: k.ajustes.contraste });
  cfg.aplicarAjustes = !!k.ajustes.aplicadosAlConteo; $('#cAplicar').checked = cfg.aplicarAjustes;
  cfg.detalle = k.detalle || 'normal'; segDetalleUI(); guardarCfg();
  const { puntos, ...resto } = k;
  E.conteo = resto; E.corr = new Correcciones(puntos, m.correcciones.ops); E.firmaConteo = firma();
  E.muestra = { id: m.id, creada: m.creada }; E.sucio = false;
  $('#fId').value = m.id; $('#fLote').value = m.lote || ''; $('#fEtapa').value = m.etapa || 'alevin';
  $('#fFecha').value = m.fechaCaptura ? aLocal(new Date(m.fechaCaptura)) : ''; $('#fNotas').value = m.notas || '';
  $('#infoFoto').textContent = `${m.id} · ${m.foto.nombre} · ${m.foto.ancho}×${m.foto.alto} px · ${(m.foto.bytes / 1048576).toFixed(1)} MB · foto original guardada sin cambios`;
  $('#pEdit').hidden = false; ponerModo('agregar'); actualizar();
  $('#pFoto').scrollIntoView({ behavior: 'smooth', block: 'start' });
  toast(`Muestra ${m.id} abierta: puedes seguir corrigiéndola`);
}
$('#bCsv').onclick = () => {
  const cols = ['id', 'fecha_captura', 'lote', 'etapa', 'conteo_automatico', 'conteo_final', 'agregados', 'no_es_pez', 'duplicados',
    'rango_auto_min', 'rango_auto_max', 'metodo', 'version', 'detalle', 'recorte', 'brillo', 'contraste', 'ajustes_al_conteo',
    'foto', 'ancho', 'alto', 'sha256', 'estado', 'notas'];
  const q = v => { const s = String(v ?? ''); return /[",;\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const filas = lista.map(m => [m.id, m.fechaCaptura || '', m.lote, ETAPA[m.etapa] || m.etapa, m.totales.auto, m.totales.final, m.totales.agregados,
    m.totales.noPez, m.totales.duplicados, m.conteo.rango.lo, m.conteo.rango.hi, m.conteo.metodo.nombre, m.conteo.metodo.version, m.conteo.detalle,
    m.conteo.recorte ? 'sí' : 'no', m.conteo.ajustes.brillo, m.conteo.ajustes.contraste, m.conteo.ajustes.aplicadosAlConteo ? 'sí' : 'no',
    m.foto.nombre, m.foto.ancho, m.foto.alto, m.foto.sha256, m.verificacion.estado, m.notas].map(q).join(';'));
  descargar(new Blob(['﻿' + [cols.join(';'), ...filas].join('\r\n')], { type: 'text/csv;charset=utf-8' }), `salmonideos_muestras_${new Date().toISOString().slice(0, 10)}.csv`);
};

/* ---------- utilidades de pantalla ---------- */
function ocupado(txt) { $('#ocupado').hidden = !txt; if (txt) $('#ocupadoTxt').textContent = txt; }
let tt = 0;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('ver'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('ver'), 2600); }
window.addEventListener('beforeunload', e => { if (E.sucio) { e.preventDefault(); e.returnValue = ''; } });

/* IA especializada: estado real según el registro de modelos (hoy vacío → pendiente de entrenamiento) */
cargarRegistro().then(reg => {
  const st = estadoIA(reg);
  if (st.estado === 'validado') {   // aún no ocurre: solo se habilitará con un modelo entrenado y validado (Fase 4)
    $('#estadoIA').innerHTML = `<span class="badge listo">Modelo validado: ${esc(st.modelo.nombre)} ${esc(st.modelo.version)}</span>`;
    $('#detalleIA').textContent = 'El uso del modelo se habilitará en la Fase 4.';
  }
});

/* modo sin señal: la misma app guardada que General (un solo service worker para la carpeta contavision) */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || /[?&]sw=1/.test(location.search))) {
  navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(() => {});
}
const red = () => { $('#chipRed').hidden = navigator.onLine; $('#chipRed').textContent = '📴 Sin señal: todo funciona igual'; };
addEventListener('online', red); addEventListener('offline', red); red();

// para pruebas automáticas y diagnóstico
window.CVS = { E, visor, banco, DETECTORES };
pintarHistorial(); actualizar();
