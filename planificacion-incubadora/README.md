# Planificación semanal incubación · Lago Sofía

**Página:** https://carlosandrescasanovachavez-hash.github.io/your-ruta/planificacion-incubadora/

La página funciona de dos maneras, según lo que haya en `config.js`:

| `config.js` | Cómo se comparte | Dónde quedan los datos |
|---|---|---|
| Vacío | Enlace del equipo (`#k=...`) | Relevos MQTT públicos, cifrados, y una copia en cada teléfono |
| Con los datos de Supabase | Página + clave del equipo | Base de datos propia en Supabase y una copia en cada teléfono |

## Activar Supabase (una sola vez, unos 10 minutos)

1. Entra a <https://supabase.com> con tu cuenta de GitHub y crea un proyecto (**New project**), región **South America (São Paulo)**. Deja activada la **Data API**.
2. Abre **SQL Editor > New query**, pega todo `supabase.sql` y presiona **Run**.
3. Abajo aparece la **clave del equipo** (`palabra-palabra-palabra-0000`). **Anótala: no se vuelve a mostrar.**
4. En **Project Settings** copia la **Project URL** y la **publishable key** (o la antigua *anon public*) y pégalas en `config.js`.
   Nunca uses ahí la clave *secret* ni *service_role*.
5. **Entra primero desde el teléfono que tenga el plan al día.** Su copia es la que se sube a la base; no hay que volver a escribir nada.
6. Envía al equipo la dirección de la página y, por separado, la clave.

## Uso

- Cada persona escribe su nombre y la clave una sola vez por teléfono.
- Los cambios de los demás aparecen en unos 10 segundos.
- Sin conexión se puede seguir editando: se envía al volver la señal.
- Si dos personas editan a la vez, se combinan los cambios (en cada actividad gana el más reciente).
- **Descargar respaldo** (recuadro "Equipo") guarda una copia completa. El plan gratis de Supabase no hace respaldos: conviene bajar uno por semana.

## Administración (Supabase > SQL Editor)

| Para | Ejecutar |
|---|---|
| Cambiar la clave y desconectar todos los teléfonos | `select plan_nueva_clave();` |
| Volver el plan a como estaba en una hora (de Chile) | `select plan_restaurar('2027-01-05 10:00');` |
| Desconectar a una persona | `delete from plan_dispositivos where nombre = 'Nombre';` |

Quién cambió qué y cuándo queda en la tabla `plan_historial` (**Table Editor**).

Desconectar a una persona no basta si conoce la clave: en ese caso, cambia también la clave.

## Seguridad

- Las tablas están cerradas a internet. La página solo puede llamar a `plan_entrar` y `plan_sincronizar`, y la segunda exige el pase de un teléfono que ya entró.
- La base guarda huellas de la clave y de los pases, no los originales.
- Tras 20 claves malas en 10 minutos se pausa el ingreso de teléfonos nuevos; los ya conectados siguen trabajando.
- La base revisa cada dato antes de guardarlo.
- El nombre lo escribe cada persona: el historial sirve para orientarse, no como firma ni como registro oficial.
