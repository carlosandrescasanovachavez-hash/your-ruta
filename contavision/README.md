# 👁️ ContaVisión

Contador de objetos por cámara, foto o video. Funciona en el navegador del celular,
**sin instalar nada y sin cuentas**: la configuración y el historial quedan en el propio teléfono.

## Módulos

- **ContaVisión General** (`index.html`): pelotas, personas, objetos, piedras, pinturas, peces… (todo lo de abajo).
- **🐟 ContaVisión Salmonídeos** (`salmonideos/index.html`): módulo **independiente** para contar alevines,
  smolt y juveniles en una foto, con corrección del operario (✏️ lápiz para los que faltan, 🧽 goma que se
  pasa con el dedo para los que sobran, deshacer/rehacer, pantalla completa), **conteo automático original** separado del **conteo final corregido**, zoom, recorte,
  brillo/contraste y un banco de muestras en el teléfono (foto original intacta, imagen anotada, CSV).
  No comparte configuración ni historial con General. La IA especializada en salmónidos está
  **pendiente de entrenamiento**: mientras tanto cuenta con el método clásico (sin IA) y lo dice.
  Detalles: [`docs/salmonideos.md`](docs/salmonideos.md) y [`salmonideos/modelos/README.md`](salmonideos/modelos/README.md).

Las dos páginas tienen pestañas arriba para pasar de una a otra.

## Qué hace (General)

- **Contar objetos en una imagen**: foto, galería, cámara en vivo o un cuadro pausado de un video.
- **Cuatro formas de reconocer** (en *¿Qué hay en la imagen?*):
  - **🤖 IA · cualquier lugar** (predeterminado): un detector de objetos que corre en el propio teléfono
    (D-FINE, licencia Apache 2.0, con transformers.js) reconoce 80 tipos comunes: personas, animales,
    vehículos, sillas, mesas, botellas, tazas, frutas, celulares… Muestra un cuadro y el nombre de cada uno,
    el desglose **por tipo** (toca un tipo para contar solo ese) y los **dudosos** con cuadro punteado `?`,
    que se suman con un toque en *✏️ Corregir*. Se descarga la primera vez (unos 15 MB) y luego queda en caché.
    - **Rango probable y confianza**: la app vuelve a contar con un poco más y un poco menos de exigencia.
      Si el número casi no cambia, la confianza es alta; si cambia mucho, es baja y se muestra el rango
      (por ejemplo *18–21 · lo más probable 20*).
    - **Exigencia de la IA** (60 % por defecto): más alta cuenta solo lo seguro; más baja cuenta más.
    - **Peces con IA** (🐠 Salmones o 🐟 Alevines + 🤖 IA): la IA general no conoce peces y a cada uno le
      pone el nombre de lo más parecido que sabe (persona, pájaro, tabla de surf…). En este modo se ignora
      ese nombre: todo lo que encuentra es un **pez**, con punto y número, sin contarlo dos veces aunque le
      dé dos nombres y sin contar cuadros grandes que encierran a varios peces. Usa una exigencia más baja
      (20 %) y busca también en recortes. Si con *Objetos* la foto parece de peces, la app lo avisa y ofrece
      *Contarlos como peces*. Para la cuenta más exacta de peces sigue siendo mejor **📄 Fondo liso**
      (por tono y forma): en la foto de prueba de la piscina, IA 17 + 6 dudosos; Fondo liso 21 de 21.
  - **⚪ Redondos · montón**: para pelotas, frutas, monedas o tapas amontonadas, aunque se toquen y el
    fondo sea desordenado. Busca formas circulares de un mismo tamaño (sin IA, funciona sin internet).
    **Toca una** para enseñarle el tamaño exacto; *↺ Tamaño automático* vuelve a calcularlo solo.
    Si se abre una foto de un montón de cosas redondas (pelotas, **canicas**, frutas) con 🤖 IA (que las
    confunde con "donas" o "bol") o con 📄 Fondo liso (donde, como se tocan, se ven como una sola mancha
    gigante), la app cambia sola a este modo, solo para esa foto, con un botón para volver. Se decide por la
    fuerza típica de los círculos (en un montón casi todos son claros; en una escena común, como una
    bicicleta, solo unos pocos), así que no se cambia en fotos de personas, animales o vehículos.
    Los círculos "fantasma" que se forman en el hueco entre dos objetos que se tocan se descartan.
    En la foto de 28 canicas: IA → 28, Fondo liso → 28, Redondos → 28 (antes: 19 "donas", 1 y 31).
  - **📄 Fondo liso**: para piedras, semillas o piezas sobre una hoja blanca; usa la sombra para ignorar
    dibujos y manchas. Si la imagen no tiene un fondo liso, la app lo avisa y ofrece pasar a IA. Si muchos
    objetos se tocan y forman una mancha enorme, avisa (*Confianza baja*) en vez de dar un número falso.
    - **🐟 Alevines**: para alevines en una bandeja blanca con poca agua (no exige sombra). Detecta cuerpos
      delgados y transparentes; los grupos encimados se estiman por superficie y por la cantidad de ojos
      (que casi no se tapan) y se muestran en naranjo con números como `5–7`, más un **rango probable**.
      **Toca un alevín suelto** para enseñarle el tamaño de uno. Para más precisión, cuenta a mano los de
      una foto y usa **🎯 Calibrar**: la app aprende cuánto se enciman en tu bandeja y lo aplica a las fotos
      siguientes. También sirve con **Cruce de línea** para alevines que pasan por un canal.
    - **🐠 Salmones**: para peces vistos de costado en un estanque claro. Si los peces se ven de tamaños
      distintos (unos más cerca que otros), el tamaño no sirve para saber cuántos hay en un grupo; la app
      los separa por **forma** (dos encimados se ven más gruesos para su largo; uno detrás de otro, más
      largos y delgados) y, si la foto está nítida, por sus **ojos** (de costado cada pez muestra uno).
      Los casos dudosos entran en el rango probable. **🎯 Calibrar** con un conteo a mano ajusta cuándo
      una mancha vale más de un pez en tu estanque.
    - **💧 Agua de color** (piscina azul, estanque verde; Salmones o Alevines con detección *Auto*): la app
      lo reconoce sola y separa los peces por su **tono** distinto al del agua, no por lo oscuro, así que no
      cuenta reflejos del sol, sombras de los peces ni juntas de baldosas. Sirve para fotos desde arriba y en
      ángulo: cada pez se compara con sus vecinos (los lejanos se ven más chicos), y solo se cuenta como grupo
      una mancha más grande **y** más gruesa que sus vecinas (o dos peces cruzados en X).
    - **Vista desde arriba o de costado**: con Salmones la app mira hacia dónde apuntan los peces. Si casi
      todos están horizontales, es una foto de costado (separa por forma y ojos); si apuntan para todos
      lados, es desde arriba (compara cada pez con sus vecinos, como en el agua de color).
    - **Mismo número con cualquier ajuste**: en modos de peces, la app prueba varios umbrales y se queda
      con el que da un conteo estable (el que menos cambia si se mueve un poco). La sensibilidad solo afina
      alrededor de ese punto, así que cambiar los ajustes ya no hace saltar el conteo de 9 a 30.
  - **🎨 Pintura**: cuenta figuras pintadas, dibujadas, impresas o en pantalla.
- **Formato de conteo**:
  - **Marcas en la foto**: *Auto* (peces → punto y número), **🟢 Punto y número** (un punto en la cabeza
    de cada pez u objeto con su número al lado; verde si está suelto, ámbar si está en un grupo encimado,
    morado si lo agregaste a mano) o **⭕ Círculos** (contorno de cada mancha, como antes);
  - números en orden de lectura (filas de arriba a abajo, de izquierda a derecha); un cúmulo muestra
    los números que abarca (p. ej. `5–7`);
  - contador grande sobre la imagen, que también queda en el video grabado;
  - **desglose por color** (Rojo 6 · Azul 4 · Amarillo 3…);
  - desglose *Automático + agregados a mano − quitados = total*.
- **✏️ Corregir a mano** (foto o imagen congelada), con dos modos:
  - **➕ Poner punto** (el de partida): cada toque **suma uno**, aunque sea encima de otro pez
    (dos juntos con un solo punto → se toca el que falta). Tocar un `✕` quitado o un `✕ plano` lo vuelve a contar.
  - **➖ Quitar punto**: tocar un punto que sobra lo resta; en un grupo resta **solo uno** de ese grupo.
  - *Deshacer* y *Borrar correcciones*. El resumen muestra *Automático + puestos a mano − quitados = total*.
- **🔍 Zoom de la foto**: pellizcar con dos dedos (o ＋ / －, o la rueda del mouse) y arrastrar con un dedo.
  Con zoom aparecen los números de cada punto; el botón `4×` vuelve a la foto completa.
  **👁** muestra la foto sin puntos para ver bien qué hay debajo.
- **🔬 Más detalle**: vuelve a contar la foto usando más de su resolución (2000 px en vez de 1000;
  con IA la revisa en 9 partes). Sirve para peces chicos o una foto grande; avisa cuánto cambió
  (*«Con más detalle: 25 (antes 17)»*) y **↩ Conteo normal** vuelve al de siempre. Las correcciones se mantienen.
- **Video**:
  - **🎥 Video**: graba con la cámara del teléfono y la app cuenta sobre ese video;
  - **🖼️ Galería**: abre fotos **o videos**;
  - **⏺ Grabar**: graba lo que se ve (imagen + marcas + contador) y lo descarga como MP4/WebM;
  - **Cruce de línea**: cuenta lo que cruza una línea, en vivo o en un video de la galería.
  - **Total en video con IA**: cada persona, auto u objeto recibe un número (`#1 · persona`, `#2 · auto`…)
    y se cuenta **una sola vez** aunque aparezca en muchos cuadros. El resumen muestra el total de distintos,
    el total por tipo y cuántos hay en pantalla ahora; *↺ Reiniciar total* empieza de nuevo.
    Un video de la galería se analiza paso a paso (cada 0,3 s), así no se salta nada aunque el teléfono sea
    lento; al terminar avisa el total.
- **Historial** con miniatura, desglose por color y correcciones; exportación a CSV.
  - **📍 Lugar** (estanque, jaula, bandeja, lote…): se escribe una vez y queda para los conteos siguientes;
    va en el historial y en el CSV, con sugerencias de los lugares ya usados.
  - **📤 Compartir** (en el teléfono): envía el CSV y un resumen por WhatsApp, correo, Drive…
- **En terreno, sin señal**: la app se guarda en el teléfono (service worker `sw.js`) la primera vez que
  se abre con señal; después el mismo link abre y cuenta sin internet (fotos, video, peces, piedras,
  pelotas, pinturas). La 🤖 IA se baja una vez con señal (botón *Preparar la IA para usarla sin señal*) y
  luego también funciona sin internet. **📲 Instalar** la deja como app en la pantalla de inicio (en
  iPhone: Compartir → Agregar a inicio).

## Uso

Abre `contavision/index.html` desde un link **https** (por ejemplo GitHub Pages). La cámara en vivo
y la grabación necesitan https; si no hay, la app abre la cámara de video del teléfono.
