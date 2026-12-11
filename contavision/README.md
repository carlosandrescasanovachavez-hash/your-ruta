# 👁️ ContaVisión

Contador de objetos por cámara, foto o video. Funciona en el navegador del celular,
**sin instalar nada y sin cuentas**: la configuración y el historial quedan en el propio teléfono.

## Qué hace

- **Contar objetos en una imagen**: foto, galería, cámara en vivo o un cuadro pausado de un video.
- **Objetos reales o pintura/dibujo**: con *Objetos reales* la app usa la sombra para ignorar dibujos
  y manchas; con *🎨 Pintura o dibujo* cuenta figuras pintadas, dibujadas, impresas o en pantalla.
  Si la app detecta que es una pintura, ofrece cambiar de modo con un botón.
- **Formato de conteo**:
  - números en orden de lectura (filas de arriba a abajo, de izquierda a derecha); un cúmulo muestra
    los números que abarca (p. ej. `5–7`);
  - contador grande sobre la imagen, que también queda en el video grabado;
  - **desglose por color** (Rojo 6 · Azul 4 · Amarillo 3…);
  - desglose *Automático + agregados a mano − quitados = total*.
- **✏️ Corregir a mano** (foto o imagen congelada): tocar un objeto lo quita, tocar un espacio vacío
  agrega uno, tocar un `✕ plano` lo incluye. Tiene *Deshacer* y *Borrar correcciones*.
- **Video**:
  - **🎥 Video**: graba con la cámara del teléfono y la app cuenta sobre ese video;
  - **🖼️ Galería**: abre fotos **o videos**;
  - **⏺ Grabar**: graba lo que se ve (imagen + marcas + contador) y lo descarga como MP4/WebM;
  - **Cruce de línea**: cuenta lo que cruza una línea, en vivo o en un video de la galería.
- **Historial** con miniatura, desglose por color y correcciones; exportación a CSV.

## Uso

Abre `contavision/index.html` desde un link **https** (por ejemplo GitHub Pages). La cámara en vivo
y la grabación necesitan https; si no hay, la app abre la cámara de video del teléfono.
