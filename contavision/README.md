# 👁️ ContaVisión

Contador de objetos por cámara, foto o video. Funciona en el navegador del celular,
**sin instalar nada y sin cuentas**: la configuración y el historial quedan en el propio teléfono.

## Qué hace

- **Contar objetos en una imagen**: foto, galería, cámara en vivo o un cuadro pausado de un video.
- **Tres formas de reconocer** (en *¿Qué hay en la imagen?*):
  - **🤖 IA · cualquier lugar** (predeterminado): un detector de objetos que corre en el propio teléfono
    (MediaPipe, EfficientDet-Lite2) reconoce 80 tipos comunes: personas, animales, vehículos, sillas,
    mesas, botellas, tazas, frutas, celulares… Muestra un cuadro y el nombre de cada uno, el desglose
    **por tipo** (toca un tipo para contar solo ese) y los **dudosos** con cuadro punteado `?`, que se
    suman con un toque en *✏️ Corregir*. Se descarga la primera vez (unos 20 MB) y luego queda en caché.
  - **📄 Fondo liso**: para piedras, semillas o piezas sobre una hoja blanca; usa la sombra para ignorar
    dibujos y manchas. Si la imagen no tiene un fondo liso, la app lo avisa y ofrece pasar a IA.
  - **🎨 Pintura**: cuenta figuras pintadas, dibujadas, impresas o en pantalla.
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
