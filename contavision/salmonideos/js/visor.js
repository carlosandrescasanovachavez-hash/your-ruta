/* ContaVisión Salmonídeos · VISOR DE FOTOS
 *
 * Muestra la foto en alta resolución con zoom (dos dedos, rueda del mouse o botones), desplazamiento (un dedo
 * con la foto ampliada), brillo/contraste y recorte. Las marcas se dibujan con la misma transformación que la foto,
 * así quedan en su lugar al ampliar o mover. Todas las posiciones que entrega son relativas a la foto completa
 * (0..1), independientes de la resolución con que se muestre o se cuente.
 *
 * Modo goma: con un dedo, arrastrar va borrando los puntos por donde pasa (alBorrar); con dos dedos se acerca
 * y se mueve la foto como siempre.
 *
 * La foto original nunca se modifica: brillo, contraste y recorte son solo parámetros de dibujo.
 */
const ZMAX = 12;
const TAP_MOV = 10;     // px de pantalla: más que esto ya es arrastre
const TAP_MS = 700;

export class Visor {
  constructor(canvas, { alTocar, alCambiarRecorte, alCambiarZoom, dibujarEncima, alBorrar, alFinBorrar } = {}) {
    this.alBorrar = alBorrar || (() => {}); this.alFinBorrar = alFinBorrar || (() => {});
    this.goma = false; this.radioGoma = 24;  // px CSS
    this.gomaPos = null;
    this.cv = canvas; this.ctx = canvas.getContext('2d');
    this.alTocar = alTocar || (() => {}); this.alCambiarRecorte = alCambiarRecorte || (() => {});
    this.alCambiarZoom = alCambiarZoom || (() => {}); this.dibujarEncima = dibujarEncima || (() => {});
    this.img = null; this.W = 0; this.H = 0;        // W×H: tamaño de la foto original (las coordenadas 0..1 se refieren a ella)
    this.z = { s: 1, cx: .5, cy: .5 };               // zoom y punto de la foto al centro del visor
    this.ajustes = { brillo: 100, contraste: 100 };
    this.recorte = null;                             // {x, y, w, h} en 0..1
    this.modoRecorte = false; this.borrador = null;  // rectángulo mientras se dibuja
    this.ocultarMarcas = false;
    this.T = null; this._pend = false;
    this._filtroOK = 'filter' in this.ctx;
    this._ptr = new Map(); this._g = null;
    this._eventos();
    new ResizeObserver(() => this.dibujar()).observe(canvas);
  }
  /* img: ImageBitmap/canvas (puede ser más chico que la original), W×H: tamaño de la original */
  ponerFoto(img, W, H) {
    this.img = img; this.W = W; this.H = H; this.z = { s: 1, cx: .5, cy: .5 };
    this.recorte = null; this.borrador = null;
    const marco = this.cv.parentElement; if (marco) marco.style.aspectRatio = `${W} / ${H}`;
    this._touch(); this.dibujar(); this.alCambiarZoom(this.z.s);
  }
  quitarFoto() { this.img = null; this.dibujar(); }
  ponerAjustes(a) { this.ajustes = { ...this.ajustes, ...a }; this.dibujar(); }
  filtroCSS() { const { brillo, contraste } = this.ajustes; return brillo === 100 && contraste === 100 ? 'none' : `brightness(${brillo}%) contrast(${contraste}%)`; }
  ponerRecorte(r) { this.recorte = r; this.dibujar(); }
  ponerGoma(on) { this.goma = !!on; this.gomaPos = null; this._touch(); this.dibujar(); }
  ponerModoRecorte(on) { this.modoRecorte = on; this.borrador = null; this._touch(); this.dibujar(); }

  /* ---------- zoom ---------- */
  get nivel() { return this.z.s; }
  zoomEn(s1, px, py) {   // px,py: punto del canvas que queda fijo
    if (!this.img || !this.T) return;
    const T = this.T, u = (px - T.ox) / T.dw, v = (py - T.oy) / T.dh, s = Math.max(1, Math.min(ZMAX, s1));
    const dw = this.W * T.sc0 * s, dh = this.H * T.sc0 * s;
    this.z = s === 1 ? { s: 1, cx: .5, cy: .5 } : { s, cx: (T.cw / 2 - (px - u * dw)) / dw, cy: (T.ch / 2 - (py - v * dh)) / dh };
    this._touch(); this.dibujar(); this.alCambiarZoom(this.z.s);
  }
  acercar() { if (this.T) this.zoomEn(this.z.s * 1.6, this.T.cw / 2, this.T.ch / 2); }
  alejar() { if (this.T) this.zoomEn(this.z.s / 1.6, this.T.cw / 2, this.T.ch / 2); }
  completa() { this.z = { s: 1, cx: .5, cy: .5 }; this._touch(); this.dibujar(); this.alCambiarZoom(1); }
  _touch() { this.cv.style.touchAction = this.z.s > 1.01 || this.modoRecorte || this.goma || this.cv.closest('.completa') ? 'none' : 'pan-y'; }

  /* ---------- coordenadas ---------- */
  aCanvas(xn, yn) { const T = this.T; return [T.ox + xn * T.dw, T.oy + yn * T.dh]; }
  aFoto(px, py) { const T = this.T; return [(px - T.ox) / T.dw, (py - T.oy) / T.dh]; }
  _px(e) { const r = this.cv.getBoundingClientRect(), k = this.cv.width / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }
  get escalaPantalla() { const r = this.cv.getBoundingClientRect(); return r.width ? this.cv.width / r.width : 1; }   // px de canvas por px CSS

  /* ---------- dibujo ---------- */
  dibujar() {
    if (this._pend) return; this._pend = true;
    requestAnimationFrame(() => { this._pend = false; this._dibujarYa(); });
  }
  _dibujarYa() {
    const cv = this.cv, ctx = this.ctx, dpr = Math.min(3, window.devicePixelRatio || 1);
    const cw = Math.max(1, Math.round(cv.clientWidth * dpr)), ch = Math.max(1, Math.round(cv.clientHeight * dpr));
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cw, ch);
    if (!this.img) { this.T = null; return; }
    const sc0 = Math.min(cw / this.W, ch / this.H), s = this.z.s, dw = this.W * sc0 * s, dh = this.H * sc0 * s;
    // con zoom la foto llena el visor y no se puede arrastrar más allá de sus bordes
    const pos = (c, dd, f) => dd <= c + .5 ? (c - dd) / 2 : Math.min(0, Math.max(c - dd, c / 2 - f * dd));
    const ox = pos(cw, dw, this.z.cx), oy = pos(ch, dh, this.z.cy);
    if (s > 1) { this.z.cx = (cw / 2 - ox) / dw; this.z.cy = (ch / 2 - oy) / dh; }
    this.T = { ox, oy, dw, dh, sc0, cw, ch, dpr };
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    const f = this.filtroCSS();
    if (f !== 'none' && this._filtroOK) ctx.filter = f;
    ctx.drawImage(this.img, ox, oy, dw, dh);
    ctx.filter = 'none';
    if (f !== 'none' && !this._filtroOK) this._ajusteManual(f);
    // recorte: se oscurece lo que queda afuera
    const r = this.borrador || this.recorte;
    if (r) {
      const [x0, y0] = this.aCanvas(r.x, r.y), [x1, y1] = this.aCanvas(r.x + r.w, r.y + r.h);
      ctx.fillStyle = this.borrador ? 'rgba(0,0,0,.35)' : 'rgba(0,0,0,.5)';
      ctx.fillRect(0, 0, cw, y0); ctx.fillRect(0, y1, cw, ch - y1); ctx.fillRect(0, y0, x0, y1 - y0); ctx.fillRect(x1, y0, cw - x1, y1 - y0);
      ctx.setLineDash([8 * dpr, 6 * dpr]); ctx.lineWidth = 2 * dpr; ctx.strokeStyle = this.borrador ? '#ffd166' : '#fff';
      ctx.strokeRect(x0, y0, x1 - x0, y1 - y0); ctx.setLineDash([]);
    }
    if (!this.ocultarMarcas) this.dibujarEncima(ctx, this);
    if (this.gomaPos) {   // círculo de la goma bajo el dedo
      const r = this.radioGoma * this.escalaPantalla;
      ctx.beginPath(); ctx.arc(this.gomaPos[0], this.gomaPos[1], r, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255,77,79,.18)'; ctx.fill(); ctx.lineWidth = 2 * dpr; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
  }
  /* Navegadores sin ctx.filter: brillo/contraste píxel a píxel solo sobre lo visible */
  _ajusteManual() {
    const { cw, ch } = this.T, ctx = this.ctx, b = this.ajustes.brillo / 100, c = this.ajustes.contraste / 100;
    try {
      const im = ctx.getImageData(0, 0, cw, ch), p = im.data;
      for (let i = 0; i < p.length; i += 4) for (let k = 0; k < 3; k++) p[i + k] = ((p[i + k] * b) - 128) * c + 128;
      ctx.putImageData(im, 0, 0);
    } catch (e) { /* lienzo no legible: se deja sin ajuste */ }
  }

  /* ---------- gestos ---------- */
  _eventos() {
    const cv = this.cv, P = this._ptr;
    cv.addEventListener('pointerdown', e => {
      if (!this.img) return;
      try { cv.setPointerCapture(e.pointerId); } catch (_) {}
      P.set(e.pointerId, this._px(e));
      if (P.size === 2) {
        const [a, b] = [...P.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        this.borrador = null;
        if (this._g && this._g.borrando) this.alFinBorrar();
        this.gomaPos = null;
        this._g = { pinch: true, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, s: this.z.s, u: (m[0] - this.T.ox) / this.T.dw, v: (m[1] - this.T.oy) / this.T.dh, multi: true };
      } else if (P.size === 1) {
        const p = this._px(e);
        this._g = { p0: p, t0: performance.now(), cx: this.z.cx, cy: this.z.cy, mov: false, multi: false };
        if (this.modoRecorte) { const [u, v] = this.aFoto(p[0], p[1]); this._g.rec = [clamp01(u), clamp01(v)]; }
        else if (this.goma) this._g.goma = true;
      }
    });
    cv.addEventListener('pointermove', e => {
      if (!P.has(e.pointerId) || !this._g) return;
      const p = this._px(e); P.set(e.pointerId, p);
      const g = this._g, T = this.T;
      if (g.pinch && P.size >= 2) {
        const [a, b] = [...P.values()], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const s = Math.max(1, Math.min(ZMAX, g.s * Math.hypot(a[0] - b[0], a[1] - b[1]) / g.d));
        const dw = this.W * T.sc0 * s, dh = this.H * T.sc0 * s;   // el punto entre los dedos los sigue
        this.z = { s, cx: (T.cw / 2 - (m[0] - g.u * dw)) / dw, cy: (T.ch / 2 - (m[1] - g.v * dh)) / dh };
        this._touch(); this.dibujar(); this.alCambiarZoom(s); e.preventDefault(); return;
      }
      if (g.pinch) return;
      const dx = p[0] - g.p0[0], dy = p[1] - g.p0[1];
      if (!g.mov && Math.hypot(dx, dy) < TAP_MOV * this.escalaPantalla) return;
      g.mov = true;
      if (g.goma) {   // goma: borra a lo largo del recorrido (con pasos cortos para no saltarse puntos)
        const prev = g.ult || g.p0, paso = this.radioGoma * this.escalaPantalla * .5;
        const n = Math.max(1, Math.ceil(Math.hypot(p[0] - prev[0], p[1] - prev[1]) / paso));
        for (let i = 1; i <= n; i++) { const q = [prev[0] + (p[0] - prev[0]) * i / n, prev[1] + (p[1] - prev[1]) * i / n]; this.alBorrar(...this.aFoto(q[0], q[1]), !g.borrando); g.borrando = true; }
        g.ult = p; this.gomaPos = p; this.dibujar(); e.preventDefault(); return;
      }
      if (g.rec) {   // dibujando el recorte
        const [u, v] = this.aFoto(p[0], p[1]), x = Math.min(g.rec[0], clamp01(u)), y = Math.min(g.rec[1], clamp01(v));
        this.borrador = { x, y, w: Math.abs(clamp01(u) - g.rec[0]), h: Math.abs(clamp01(v) - g.rec[1]) };
        this.dibujar(); return;
      }
      if (this.z.s > 1) { this.z.cx = g.cx - dx / T.dw; this.z.cy = g.cy - dy / T.dh; this.dibujar(); }
    });
    const fin = e => {
      if (!P.has(e.pointerId)) return;
      const g = this._g; P.delete(e.pointerId);
      if (g && g.pinch) {   // queda un dedo: sigue moviendo, nunca es un toque
        if (P.size === 1) { const q = [...P.values()][0]; this._g = { p0: q, t0: 0, cx: this.z.cx, cy: this.z.cy, mov: true, multi: true }; }
        else this._g = null;
        return;
      }
      if (!g) return;
      this._g = P.size ? this._g : null;
      if (g.goma && (g.borrando || g.mov)) { this.gomaPos = null; this.dibujar(); if (g.borrando) this.alFinBorrar(); return; }
      if (e.type === 'pointercancel') { this.borrador = null; this.dibujar(); return; }
      if (g.rec) {
        const r = this.borrador; this.borrador = null;
        if (r && r.w > .02 && r.h > .02) { this.recorte = r; this.alCambiarRecorte(r); }
        this.dibujar(); return;
      }
      if (!g.mov && !g.multi && performance.now() - g.t0 < TAP_MS) {
        const [u, v] = this.aFoto(...this._px(e));
        if (u >= 0 && v >= 0 && u <= 1 && v <= 1) this.alTocar(u, v, e);
      }
    };
    cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', e => {
      if (!this.img || !this.T) return; e.preventDefault();
      const [px, py] = this._px(e); this.zoomEn(this.z.s * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0015)), px, py);
    }, { passive: false });
  }
}
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
