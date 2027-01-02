# Última Costa

Juego 3D de supervivencia en tercera persona. Se juega solo o con 2 a 4 personas, sin cuentas: basta con un link.

## Jugar en línea

1. Abre el juego y toca **Jugar en línea** y luego **Invitar con un link**.
2. Cada persona abre ese link, pone su nombre y marca que está lista.
3. Cualquiera toca **Empezar en línea**.

Quien tenga el link puede entrar a la sala. Para una sala nueva, abre la página sin la parte `#s=...`.

## Realismo

- **Balas:** viajan, pierden velocidad y caen. Cada arma viene reglada a una distancia (`vel` en m/s y `cero` en metros, en `ARMAS`).
- **Autos:** camioneta, 4x4, auto chico y furgón, todos de diseño propio y manejables (`autos.js`; el manejo está en `juego.js`, sección *Autos*). Se agarran distinto en asfalto, ripio, pasto, lluvia y nieve. Atropellan, chocan, botan barricadas, se dañan con balas y golpes, se incendian y explotan. El motor y la bocina atraen enemigos. En línea maneja uno; los compañeros de equipo suben de pasajeros. Los enemigos no manejan.
- **Cuerpo:** correr cansa y mueve la mira. En computador, Shift mientras apuntas aguanta la respiración.
- **Intro:** video de 20 s (`intro.mp4`) que parte solo la primera vez, se puede saltar y se repite con *Ver intro*.
- **Enemigos:** 20, 30 o 40 (se elige en el menú; 30 de entrada y 20 en línea). Con más enemigos la zona se cierra más lento: con zona larga, unos 9, 12 o 14 minutos en total. Entre ellos se atacan poco.
- **Zona:** normal, larga (la de entrada) o muy larga, en *Cambiar*. La larga dura 1,7 veces lo normal y la muy larga 2,6 (`ZDU` en `juego.js`).
- **Personajes:** Arriero, Caleuche, Imbunche, Camanchaca, Pincoya y Centinela. Los cinco primeros son diseños propios. En línea cada quien ve el personaje del otro, y los enemigos usan cualquiera.
- **Arma inicial:** se cae con pistola y, si se quiere, otra arma con medio repuesto.
- **Explosivas:** lanzagranadas (6 tiros, en arco) y bazooka (1 cohete, casi recto). Son escasas en el pueblo y también hieren a quien dispara. Los enemigos las usan solo de lejos.
- **Granadas:** mantener apretado muestra el recorrido y dónde revienta; soltar lanza. El círculo se pone rojo si te alcanza. En celular se cancela soltando sobre *Cancelar*; en computador, con clic derecho. Una granada cerca se avisa en pantalla.
- **Casas:** se entra por la puerta a casi todas (las más grandes y el segundo piso siguen cerrados). Tienen cocina a leña, comedor, dormitorio y a veces botín. Los muros paran las balas; por las ventanas se puede disparar, y los enemigos también entran.
- **Costanera:** letras de COCHAMÓ, banderines, refugio de tejuela, rampa, botes varados y el faro, que destella.
- **Clima:** amanecer, día, atardecer, llovizna, niebla, noche o nieve (o al azar), desde *Cambiar* en el menú, o jugando con el botón del sol y la nube o en Pausa (en línea, no). Los enemigos ven menos con lluvia, niebla y nieve. En línea manda el clima de quien empieza la partida.
- **Gráficos:** parten en alta en computador y en media en celular, y bajan solos si el equipo no da. Si los eliges a mano, se respeta tu elección.

## Archivos

| Archivo | Qué hace |
|---|---|
| `index.html` | Página, menús y botones |
| `juego.js` | Personajes, armas, enemigos, techos, caídas y partida en línea |
| `mundo.js` | Pueblo, terreno, casas, árboles y luz |
| `armas3d.js` | Modelos de las armas |
| `personajes.js`, `pers.bin`, `p/` | Personajes: carga, telas y camuflaje; mallas; retratos del menú |
| `autos.js`, `autos.bin` | Autos: carga, pintura y dibujo; mallas |
| `herramientas/` | Generadores de personajes (`genera.sh`) y autos (`genera-autos.sh`). El juego no los usa |
| `imagen.js` | Imagen final: luz que rebota, bruma, exposición automática, sombras de contacto, resplandor, rayos de sol y color (gráficos baja, media o alta) |
| `sala.js` | Conexión entre teléfonos: se encuentran por relevos MQTT públicos con mensajes cifrados y luego se conectan directo (WebRTC) |
| `d/`, `tx/`, `soldado.js`, `arbol.js`, `lib/` | Relieve, texturas, personaje, árboles y librerías |

No hay que compilar nada. Para probar en un computador: `python3 -m http.server` en esta carpeta.

## Créditos

Mapa base © colaboradores de OpenStreetMap (ODbL). Relieve: Terrain Tiles. Satélite: Sentinel-2 cloudless 2016 de EOX, con datos Copernicus modificados. Centinela y animaciones: Mixamo, vía ejemplos de three.js. Árboles: ez-tree (MIT). Texturas: three.js (MIT) y Babylon.js (CC BY 4.0). Librerías: three.js y MQTT.js (MIT).
