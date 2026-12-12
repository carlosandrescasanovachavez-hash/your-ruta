/* Cuenta en un hilo aparte para que la pantalla no se congele con fotos grandes. */
import { contarClasico } from './conteo-clasico.js';

self.onmessage = e => {
  const { id, ancho, alto, pixeles, opciones } = e.data;
  try {
    const r = contarClasico({ width: ancho, height: alto, data: new Uint8ClampedArray(pixeles) }, opciones);
    self.postMessage({ id, ok: true, r });
  } catch (err) {
    self.postMessage({ id, ok: false, error: String((err && err.message) || err) });
  }
};
