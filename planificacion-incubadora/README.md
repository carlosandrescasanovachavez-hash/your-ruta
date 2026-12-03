# Planificación semanal incubación · Lago Sofía

**Página:** https://carlosandrescasanovachavez-hash.github.io/your-ruta/planificacion-incubadora/

Para trabajar en equipo **no se necesitan cuentas**: basta con abrir el **enlace del equipo**
(la misma dirección terminada en `#k=...`). Quien abre ese enlace ve el plan del equipo y puede editarlo;
los cambios aparecen al instante en todos los teléfonos.

## Cómo funciona

- Los cambios viajan por relevos MQTT públicos (HiveMQ, EMQX, Mosquitto), **cifrados** con la clave
  del enlace (AES-GCM). Los relevos no pueden leer el plan.
- El último estado queda guardado en los relevos y, además, **cada teléfono guarda una copia completa**.
  Si un relevo pierde los datos, el siguiente teléfono que abra la página los vuelve a subir.
- Si dos personas editan a la vez, se combinan los cambios (en cada actividad gana el cambio más reciente).
- Sin conexión, se puede seguir editando: los cambios se envían al reconectar.

## Uso

- Botón **Compartir enlace del equipo** (recuadro "Equipo"): envía el enlace por WhatsApp o correo.
- Toca una actividad para editarla; pulsa ✓ para marcarla como despachada.
- *Descargar PDF* abre la impresión de la semana completa (elige "Guardar como PDF").

## Seguridad

Cualquiera que tenga el **enlace del equipo** puede ver y editar el plan: compártelo solo con el equipo.
La clave no está en este repositorio; solo existe en el enlace.
Si el enlace se filtra, se puede crear uno nuevo (otra clave) y el plan se copia al nuevo equipo.
