# Liga Salmantina de Baloncesto · Plataforma

Plataforma web para administrar una liga deportiva, con tres accesos que comparten **una sola base de datos**:

| Acceso | Dirección | Qué puede hacer |
|---|---|---|
| **Público** | `/` | Ver posiciones, resultados oficiales, calendario y equipos, sin iniciar sesión |
| **Árbitros** | `/arbitro` | Ver sus partidos asignados y registrar marcador e incidencias (pensado para celular) |
| **Administrador** | `/admin` | Gestionar toda la liga y validar los resultados antes de publicarlos |

## Probarla en 3 pasos

Requisitos: [Node.js 20 o superior](https://nodejs.org).

```bash
npm install
cp .env.example .env      # en Windows: copy .env.example .env  (pon tu DATABASE_URL de PostgreSQL)
npm run setup             # crea la base de datos y carga datos de ejemplo
npm run dev               # abre http://localhost:3000
```

Cuentas de ejemplo:

| Rol | Usuario | Contraseña |
|---|---|---|
| Administrador | `admin` | `admin123` |
| Árbitros | `arbitro1` a `arbitro5` | `arbitro123` |

**Cambia estas contraseñas** (Admin → Usuarios y árbitros) antes de usar la plataforma en serio.

Para volver a los datos de ejemplo: `npm run db:reset` (borra todo lo capturado).

## Fuerzas (categorías)

La liga trabaja con cinco fuerzas: **Femenil, Veteranos, Segunda Fuerza, Intermedia y Primera Fuerza**. Las puedes agregar, renombrar u ordenar en **Temporadas y jornadas**.

- Cada fuerza tiene su propia tabla de posiciones, sus estadísticas y su reporte.
- Un equipo puede jugar en varias fuerzas, como Guerreros en Intermedia y Veteranos. Su página muestra pestañas con los números de cada una.
- Al programar un partido eliges primero la fuerza, y solo aparecen los equipos inscritos en ella.
- Resultados, calendario y la lista de partidos se pueden filtrar por fuerza.

Los datos de ejemplo traen los 39 equipos reales de la liga. Los jugadores, árbitros, canchas y marcadores son de ejemplo: bórralos o cámbialos por los reales.

## Flujo de trabajo

1. El administrador registra equipos y jugadores (**Equipos y jugadores**).
2. Programa los partidos y asigna árbitro, cancha y jornada (**Partidos**), o genera todo el calendario de una vez (**Temporadas → Generar calendario automático**).
3. El árbitro entra desde su celular y ve sus partidos asignados.
4. Al terminar el partido elige la situación (ambos se presentaron, uno no se presentó, ninguno, suspendido), captura el marcador y las observaciones, y lo envía.
5. El administrador lo **valida** o lo **rechaza** con un motivo (**Resultados**).
6. Al validarlo, la tabla de posiciones y las estadísticas se recalculan solas.
7. El público lo ve en la página pública. Mientras no se valida, aparece como "Resultado por confirmar", sin marcador.

## Módulos del administrador

- **Dashboard**: equipos, partidos disputados y pendientes, próximos 7 días, victorias y derrotas, últimos resultados y próximos encuentros.
- **Equipos y jugadores**: alta, edición y baja; logotipo, color, entrenador y contacto; jugadores con número (sin repetir) y posición.
- **Partidos**: crear, editar, reprogramar, suspender, cancelar y eliminar; filtros por jornada, equipo, estado, validación y árbitro.
- **Calendario**: vista mensual (en celular se muestra como lista).
- **Resultados**: pendientes de validación, sin registrar, rechazados y todos; quién registró y quién validó cada uno. El administrador puede corregir un resultado oficial indicando el motivo.
- **Temporadas y jornadas**: varias temporadas, una "actual", sistema de puntos configurable, equipos inscritos, jornadas y generador "todos contra todos" (ida o ida y vuelta).
- **Estadísticas**: más victorias, más derrotas, mejor ofensiva, inasistencias por equipo y actividad de árbitros.
- **Reportes**: reporte imprimible o en PDF, y descargas CSV (se abren en Excel) de posiciones, resultados, inasistencias, partidos pendientes y equipos con jugadores.
- **Historial de cambios**: cada acción importante con usuario, fecha y detalle de lo que cambió.
- **Usuarios y árbitros**: una cuenta por persona, cambio de contraseña, activar o desactivar.
- **Canchas** y **Datos de la liga** (nombre, logotipo, color principal y deporte).

## Reglas de la tabla (básquetbol)

Victoria 2 pts · derrota 1 pt · derrota por no presentarse 0 pts (marcador 20-0). Si ninguno se presenta, ambos pierden con inasistencia. Los partidos suspendidos o cancelados no cuentan. Desempate: puntos, diferencia, puntos a favor y victorias. Todo esto se cambia por temporada.

## Seguridad

- Contraseñas guardadas cifradas (bcrypt) y sesión firmada en una cookie `httpOnly`.
- Cada página y cada acción comprueba el rol en el servidor, no solo en el menú.
- Un árbitro solo puede abrir y registrar **sus** partidos asignados. Si intenta abrir otro, recibe "no encontrado".
- Un resultado validado queda bloqueado para el árbitro; solo el administrador puede corregirlo, y debe indicar el motivo.
- Si se desactiva una cuenta, pierde el acceso de inmediato.

## Agregar otros deportes

Los deportes se definen en `src/lib/sports/`. Ya vienen **fútbol** y **voleibol** como ejemplo: posiciones, si hay empates, sistema de puntos, marcador por no presentación y nombres de columnas. Para agregar otro deporte:

1. Copia `basketball.ts` y ajusta los valores.
2. Regístralo en `src/lib/sports/index.ts`.
3. Elígelo en **Admin → Datos de la liga**.

La tabla de posiciones (`src/lib/standings.ts`) y el registro de resultados (`src/lib/result.ts`) reciben las reglas como parámetro, así que no hay que reescribirlos.

## Estructura del proyecto

```
prisma/schema.prisma      Base de datos central (usuarios, liga, temporadas, jornadas, equipos, jugadores, canchas, partidos, historial)
prisma/seed.ts            Datos de ejemplo
src/app/(public)/         Página pública
src/app/admin/            Panel del administrador
src/app/arbitro/          Panel de árbitros
src/app/actions/          Acciones del servidor (guardan en la base de datos y registran el historial)
src/lib/                  Reglas de negocio: tabla, resultados, deportes, fechas, sesión
src/components/           Componentes visuales reutilizables
tests/                    Pruebas automáticas (npm test)
```

## Publicarla en internet (Vercel + Neon)

El proyecto ya está configurado para **PostgreSQL**. Para trabajar en tu computadora necesitas una base PostgreSQL (puede ser la misma de Neon o una rama de desarrollo).

1. Crea una base gratuita en [Neon](https://neon.tech) y copia su *connection string* (`postgresql://...?sslmode=require`).
2. En [Vercel](https://vercel.com), importa este repositorio de GitHub y agrega tres variables de entorno:
   - `DATABASE_URL`: la dirección de Neon.
   - `AUTH_SECRET`: una cadena larga y aleatoria (por ejemplo, la que da `openssl rand -base64 32`).
   - `LEAGUE_TZ`: `America/Mexico_City` (o la zona horaria de la liga).
3. Pulsa **Deploy**. Cada publicación ejecuta `npm run vercel-build`, que crea o actualiza las tablas y, **solo si la base está vacía**, carga los datos de ejemplo. Nunca borra lo que la liga ya capturó.
4. Entra a `/admin` con `admin` / `admin123` y **cambia de inmediato todas las contraseñas** de ejemplo (Admin → Usuarios y árbitros).

Otras opciones: Railway o Render (incluyen PostgreSQL en el mismo panel) o un servidor propio con `npm run build && npm start`.

Los logotipos se guardan dentro de la base de datos (reducidos a 256 px), así que no necesitas almacenamiento de archivos aparte.

## Comandos

| Comando | Para qué |
|---|---|
| `npm run dev` | Modo desarrollo |
| `npm run build` / `npm start` | Compilar y ejecutar en producción |
| `npm run setup` | Crear tablas y cargar datos de ejemplo |
| `npm run db:reset` | Borrar todo y recargar los datos de ejemplo |
| `npm test` | Pruebas de la tabla de posiciones y del registro de resultados |
| `npm run typecheck` | Revisión de tipos de TypeScript |
