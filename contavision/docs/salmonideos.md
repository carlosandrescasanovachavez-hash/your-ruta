# ContaVisión Salmonídeos · arquitectura y formato de datos

Módulo independiente de ContaVisión para contar alevines, smolt y juveniles a partir de una foto
(bandeja, balde o estanque), con corrección del operario y un banco de muestras para entrenar y
validar a futuro una IA especializada.

- Página: `contavision/salmonideos/index.html` (pestaña **🐟 Salmonídeos** en ContaVisión General).
- Sin instalar nada, sin cuentas y sin servidor: todo corre y se guarda en el propio teléfono o computador.
- Funciona sin señal una vez abierto con señal (mismo service worker `contavision/sw.js`).

## 1. Separación respecto de ContaVisión General

| | General (`contavision/index.html`) | Salmonídeos (`contavision/salmonideos/`) |
|---|---|---|
| Código | un solo archivo HTML | módulos JS separados (abajo) |
| Colores | azul oscuro | verde (fondo, cabecera y pantalla completa) |
| Algoritmo de peces | el suyo, sin cambios | **copia aislada** en `js/conteo-clasico.js` |
| Configuración | `localStorage` propio de General | `localStorage` clave `cvsal_cfg` |
| Muestras | historial de General | IndexedDB `contavision-salmonideos` |
| IA | D-FINE COCO (80 clases, no conoce peces) | ninguna todavía: «pendiente de entrenamiento» |

Lo único que se tocó de General: dos pestañas de navegación arriba de la página (enlaces, sin lógica)
y el service worker, para que también guarde el módulo Salmonídeos para uso sin señal.
Mejorar el conteo de Salmonídeos no cambia los conteos de General, y al revés.

La copia del algoritmo se verificó contra General (commit `79e1a31`): mismas 20 fotos de prueba ×
2 ajustes → **40/40 conteos idénticos**.

## 2. Archivos

```
contavision/salmonideos/
├── index.html             interfaz (pestañas, foto, herramientas, resultado, guardar, IA, historial)
├── css/sal.css            identidad visual propia (claro, alto contraste, botones grandes)
├── js/app.js              orquesta la página: estado, eventos, guardar/abrir muestras, CSV, imagen anotada
├── js/visor.js            lienzo de la foto: zoom con dos dedos / ＋ － / rueda, arrastre, toques,
│                          recorte, brillo/contraste; convierte coordenadas pantalla ⇄ foto (0..1)
├── js/conteo-clasico.js   conteo por procesamiento de imagen (copia aislada del método de peces de General)
├── js/conteo-worker.js    ejecuta el conteo en un hilo aparte (la pantalla no se congela)
├── js/correcciones.js     correcciones del operario con deshacer/rehacer; el automático queda congelado
├── js/banco.js            banco de muestras en IndexedDB (foto original intacta + huella SHA-256)
├── js/modelo.js           detectores disponibles y estado de la IA (lee modelos/registro.json)
└── modelos/
    ├── registro.json      modelos de IA registrados (vacío: no hay ninguno validado)
    └── README.md          arquitectura prevista de la IA, licencias y cómo registrar un modelo
```

## 3. Flujo

1. **Foto**: *Tomar foto* (cámara trasera) o *Elegir foto* (galería o archivo del computador).
   El archivo original se guarda tal cual (bytes idénticos). Para verla se usa una copia de hasta 4096 px
   con la orientación EXIF corregida.
2. **Preparar** (opcional): *Recortar* la zona de la bandeja; *Ajustes* de brillo y contraste
   (por defecto solo para ver mejor; se pueden aplicar también al conteo) y *Detalle del conteo*
   (Normal = 1000 px de ancho, Alto = 2000 px).
3. **▶ Contar peces**: el conteo corre en un hilo aparte. Cada pez recibe un punto
   (verde = suelto, naranjo = en un grupo, con posición estimada).
4. **Corregir**: *✏️ Lápiz · falta un pez* (toque = +1), *🧽 Goma · no es pez* y *⧉ Goma · duplicado*
   (tocar un punto o **pasar el dedo** sobre varios los quita; con dos dedos se acerca y mueve la foto; una
   pasada completa se deshace de una vez), *✋ Solo mover* (los toques no cambian nada). Deshacer/Rehacer
   (también Ctrl+Z / Ctrl+Y) y *Borrar correcciones*. Los puntos se mantienen en su lugar con cualquier zoom o arrastre.
   **⛶ Pantalla completa**: la foto ocupa toda la pantalla con el total y las herramientas abajo
   (lápiz, goma, duplicado, mover, deshacer, rehacer); se sale con ✕ o con «atrás» de Android.
5. **Resultado**: *Conteo final (corregido por el operario)* y, aparte, *Conteo automático original*,
   con el desglose (+ agregados, − no es pez, − duplicados), grupos y rango probable.
6. **Guardar muestra** (identificador, lote/estanque, etapa, fecha de captura, notas) o descargar la
   **imagen anotada**. Las muestras se pueden volver a abrir y seguir corrigiendo; exportación a CSV.

Si después de contar se cambia el recorte, el detalle o (cuando se aplican al conteo) el brillo/contraste,
la app avisa que el conteo quedó desactualizado. Volver a contar con correcciones pide confirmación.

## 4. Reglas que cumple el código

- **El conteo automático original nunca se modifica.** Las correcciones son una lista de operaciones
  aparte (`js/correcciones.js`):
  `final = automáticos − «no es pez» − «duplicado» + agregados a mano`.
- **No hay resultados simulados.** La IA especializada aparece como *Pendiente de entrenamiento* hasta
  que `modelos/registro.json` declare un modelo `"tarea": "salmonidos"` con `"estado": "validado"`.
  Cada conteo guarda qué método lo hizo (`conteo.metodo`).
- **Las correcciones no entran solas al entrenamiento.** Una muestra guardada queda como
  `automatica` o `corregida`; para usarla en entrenamiento o validación deberá pasar por una revisión
  explícita (Fase 2: estado `verificada`, con conteo real y quién la verificó).
- **La foto original no se altera**: recorte, brillo y contraste se guardan como parámetros.

## 5. Coordenadas

Todos los puntos guardados están en **fracción de la foto original completa** (`x`, `y` entre 0 y 1;
0,0 = esquina superior izquierda, sin importar el recorte ni el zoom). Para pasar a píxeles de la foto
original: `px = x × foto.ancho`, `py = y × foto.alto`. El recorte (`conteo.recorte`) usa las mismas
unidades: `{x, y, w, h}`.

## 6. Formato de una muestra (IndexedDB, `formato: 1`)

Base de datos `contavision-salmonideos`, almacén `muestras`, clave `id`, índice `creada`.

```js
{
  formato: 1,
  id: 'M-20261212-030807',          // editable; por defecto M-AAAAMMDD-HHMMSS
  creada: '2026-12-12T03:08:07Z',   // ISO
  modificada: '…',                  // ISO, la pone banco.js al guardar
  lote: 'Estanque 3',               // lote, estanque, jaula o bandeja
  etapa: 'alevin',                  // 'alevin' | 'smolt' | 'juvenil' | 'otro'
  fechaCaptura: '…',                // ISO (por defecto, la fecha del archivo)
  notas: '',
  foto: { blob, nombre, tipo, bytes, ancho, alto, sha256 },   // original, bytes idénticos
  anotada: Blob,                    // JPEG con puntos y totales (hasta 2048 px)
  miniatura: 'data:image/jpeg;…',   // 160 px, para el historial
  conteo: {                         // CONTEO AUTOMÁTICO ORIGINAL (congelado)
    metodo: { id: 'clasico', nombre, version: '1.0', tipo, origen },
    opciones, detalle: 'normal' | 'alto', anchoAnalisis, altoAnalisis, ms,
    rango: { lo, hi },              // rango probable automático
    info,                           // diagnóstico del método (agua de color, manchas, grupos…)
    recorte: null | { x, y, w, h }, // 0..1
    ajustes: { brillo, contraste, aplicadosAlConteo },
    fecha,
    puntos: [ { id: 'a1', x, y, g, n } ]   // g = mancha a la que pertenece; n = peces estimados en esa mancha
  },
  correcciones: { ops: [
    { t: 'agregar', id: 'm1', x, y },
    { t: 'quitar', ref: 'a12', motivo: 'no-es-pez' | 'duplicado', trazo?: 't…' },   // trazo: misma pasada de goma
    { t: 'restaurar', ref: 'a12' }
  ] },
  totales: { auto, final, agregados, noPez, duplicados },
  verificacion: { estado: 'automatica' | 'corregida', cantidadReal: null, verificadaPor: null, fecha: null }
}
```

El CSV (separado por `;`, con BOM para Excel) tiene una fila por muestra: id, fecha de captura, lote,
etapa, conteo automático, conteo final, agregados, no es pez, duplicados, rango, método y versión,
detalle, recorte, brillo, contraste, si se aplicaron al conteo, foto, ancho, alto, SHA-256, estado y notas.

## 7. Uso sin señal

`contavision/sw.js` (caché `cv-app-2`) guarda General y todos los archivos de `salmonideos/` la primera
vez que cualquiera de las dos páginas se abre con señal (por https). Sin señal, una página de
`salmonideos/` que no esté guardada abre `salmonideos/index.html`. Las muestras quedan en el teléfono; la app
pide al navegador que no las borre (`navigator.storage.persist`) y muestra el espacio usado.

## 8. Pendiente (próximas fases)

- **Fase 2 · Banco de imágenes**: estado *verificada* con conteo real contado a mano, quién y cuándo;
  exportar un ZIP con fotos originales y anotaciones por punto (JSON tipo COCO); división
  entrenamiento/validación/prueba **por lote** y detección de fotos casi duplicadas (huella perceptual)
  para que no queden en grupos distintos.
- **Fase 3 · Métricas de precisión**, solo sobre muestras verificadas una por una: conteo real, automático,
  diferencia absoluta, % de error, falsos positivos, falsos negativos y error después de corregir.
- **Fase 4 · IA**: interfaz de detector común, ejecución en el teléfono (onnxruntime-web), guía de
  entrenamiento; ver `salmonideos/modelos/README.md`.
- **Fase 5 · Validación** en terreno y reporte final.
