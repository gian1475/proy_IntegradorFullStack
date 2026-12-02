# Bitácora de cambios – Sistema de Préstamos, Biblioteca de Alejandría

Registro de todo lo que se ha modificado en el código y en la base de datos, con el motivo de cada cambio.
Sirve para preparar la sustentación: cada integrante debe poder explicar cualquier parte.

---

## Cómo levantar el proyecto

1. **Credenciales de la BD**: crear `backend/.env` (copiar de [backend/.env.example](backend/.env.example)) y completar URL, usuario y contraseña de Neon. Este archivo **no se sube a GitHub**.
2. **Base de datos**: si la BD de Neon se creó con una versión anterior del script, ejecutar en el SQL Editor de Neon las migraciones que falten (carpeta `database/migraciones/`), en orden (`migracion_01_prestamo.sql`, `migracion_02_sancion_monto.sql`, `migracion_03_reserva_cola.sql`, `migracion_04_quitar_fk_hibernate.sql`, `migracion_05_tap_ipi.sql`). **Sin la 05 el backend no arranca** (`ddl-auto=validate` no encuentra `prestamo.inicio_atencion` ni `auditoria_inventario`). Para tener los libros y los movimientos de la demo, ejecutar `database/datos_demo.sql`. Todos se pueden ejecutar más de una vez. (En Neon ya están las migraciones 01 y 02 y los libros, al 21/10; la 03, la 04 y los movimientos desde el 27/10, y la 05 desde el 03/11.)
3. **Backend** (desde la carpeta `backend/`, porque ahí busca el `.env`):
   ```
   cd backend
   ./mvnw spring-boot:run
   ```
4. **Frontend** (en otra terminal):
   ```
   cd frontend
   npm start
   ```
   Abrir `http://localhost:4200`.

El frontend no se conecta a la BD ni necesita credenciales: solo le habla al backend en `localhost:8080`.

---

## Decisiones tomadas

| Fecha | Decisión | Motivo |
|---|---|---|
| 21/10 | Autenticación con **token propio** (UUID en memoria); el logout lo invalida en el backend. **Cambió el 21/10:** ya no dura 8 h fijas, se cierra tras **15 min sin actividad** (RNF04). **Cambió el 02/11:** el token sigue siendo propio, pero los permisos ahora los aplica **Spring Security** (ver "Limpieza de librerías") | No agrega librerías (sin Spring Security ni JWT) y el equipo lo puede explicar completo |
| 21/10 | La regla de contraseña se exige al **registrarse**, no al iniciar sesión | Para no bloquear usuarios que ya existían |
| 21/10 | Contraseña con máximo **64** caracteres | BCrypt solo procesa hasta 72 bytes; con más, falla |
| 21/10 | Tabla `prestamo`: se mantienen los nombres del **script** (`fecha_prestamo`, `fecha_devolucion_prevista`, `fecha_devolucion_real`) | Decisión del equipo |
| 21/10 | Eliminación lógica: préstamo → estado `anulado`; libro → estado `baja` | No se borran filas |
| 21/10 | La ampliación de un préstamo suma **1 hora** y solo si el libro no tiene reservas pendientes (constante `HORAS_AMPLIACION`) | Lo dice el RF05 del informe (antes sumaba 3 h como supuesto) |
| 21/10 | Una devolución con estado `dañado` **no** crea una incidencia automáticamente | El encargado registra incidencias aparte |
| 21/10 | **Reservar aparta un ejemplar**: el stock baja 1 (con 0 el libro queda `reservado`). Cancelar o dejar vencer la reserva devuelve el ejemplar | Regla "al reservar, el stock se actualiza solo" |
| 21/10 | Si el encargado presta un libro que el prestatario tenía reservado, la reserva pasa a `atendida` y el stock **no** baja otra vez | El ejemplar ya estaba apartado |
| 21/10 | El límite de recojo de una reserva es el **final del turno** elegido; se puede reservar hasta **7 días** antes | Supuesto. Una reserva no recogida a tiempo pasa a `vencida` |
| 21/10 | El stock se maneja en **un solo lugar** (`LibroService`); préstamos y reservas lo reutilizan | No repetir código (SOLID) |
| 21/10 | El `.jar` se llama `biblioteca-alejandria.jar` (`<finalName>` en el `pom.xml`) | Antes salía `demo-0.0.1-SNAPSHOT.jar`, nombre de plantilla |
| 21/10 | El informe del Avance III y las notas `.txt` de `docs/` no se suben a GitHub. **Cambió el 27/10:** el informe (`docs/Avance_III_IntegradorV8_corregido.docx`) sí se puede subir; las notas `.txt` siguen fuera | Las notas tienen el chat de la revisión con el profe |
| 21/10 | Ampliación, intentos de login y sesión: **manda el informe** (1 h solo sin reservas, 3 intentos, 15 min de inactividad) | Se cambia el código para que coincida con RF05, RF10 y RNF04 |
| 21/10 | Diccionario de datos: **manda la BD**. Solo se agrega `sancion.monto` | Cambiar la BD a una semana es más riesgoso; el informe se reescribe |
| 21/10 | CRUD de usuarios (RF09, RF12, RF13): **no entra en el Avance III**, queda opcional para el final | Decisión del equipo. La eliminación física se hace con las reservas canceladas o vencidas (RF17). El informe debe pasar "usuarios" del Sprint 3 al Sprint 4 |
| 21/10 | Herencia de `Usuario`: se corrige el informe | La herencia está en la BD (tablas de subtipo), no en clases Java |
| 21/10 | Se comprobó que la BD de Neon trabaja en hora GMT y Java en hora de Lima | Causa del error B1 (préstamos vencidos al instante) |
| 27/10 | Horario de atención **08:00–20:00**: fuera de ese horario no se presta y la hora límite nunca pasa de las 20:00 (`limitarAlCierre`). Se valida la **hora**, no el día de la semana | RF01 y RF05 piden no pasar del cierre. Las horas están en `application.properties` para poder probar de noche sin tocar el código |
| 27/10 | La ampliación es **"hasta" 1 hora**: si la hora límite es 19:30, se amplía hasta las 20:00. Si ya termina a las 20:00, no se amplía | RF05: "una sola ampliación de hasta una hora", sin superar el cierre |
| 27/10 | Cola de espera: estado nuevo **`en_espera`** (migración 03). Sin stock, la reserva entra a la cola sin fecha; cuando vuelve un ejemplar, **no sube el stock**: pasa al primero de la cola, que tiene hasta las **20:00 del día siguiente** para recogerlo | RF04 y RF16. No hay correo ni SMS (limitación del informe): el prestatario lo ve en "Mis Reservas" |
| 27/10 | Si alguien está en la cola de un libro, tampoco se amplía su préstamo ni se da de baja el libro | Ampliar haría esperar más a la cola (RF05); dar de baja dejaría la cola sin libro (RF14) |
| 27/10 | El historial del prestatario ("Mis Préstamos") se filtra **en pantalla** | Para que la consulta siga siendo de **una sola tabla** (la que pidió el profe) |
| 27/10 | Reportes: un solo generador de Excel, PDF y CSV para los 8 reportes (`TablaReporte`). El encargado también puede descargarlos; importar libros sigue siendo solo del admin | RF08 y CU11 (actor: Administrador y Encargado) |
| 27/10 | Sin fechas, los reportes y el historial no filtran: se usa del año 1900 al 3000 | PostgreSQL no acepta una fecha en `null` dentro de la consulta (`could not determine data type`) |
| 27/10 | El admin registra **encargados** desde su panel (turno `mañana` o `tarde`). Actualizar y eliminar usuarios (RF12, RF13) sigue pendiente | RF09. Los demás requisitos de usuarios son del Sprint 4 |
| 27/10 | Al iniciar sesión, el usuario tiene que estar en **un solo** perfil; si no, 403. Antes, sin perfil entraba como prestatario | "Perfil único", pendiente del informe (3.5) |
| 27/10 | La contraseña además no puede pasar de **72 bytes** | BCrypt solo usa 72 bytes; 64 caracteres con tildes o ñ podían pasarse |
| 27/10 | Un libro nuevo entra con **al menos 1 ejemplar** y siempre `disponible`. Al editar, el stock no se puede bajar a 0 a mano | RF03: sin ejemplares, el estado depende del movimiento que se llevó el último (préstamo, reserva o daño). Antes, un libro registrado con stock 0 quedaba `prestado` sin ningún préstamo. No se agregó un estado "agotado" porque la BD y el RF03 solo tienen 4 estados |
| 02/11 | Se cambió código propio por librerías: **Spring Security** (permisos), **Bean Validation** (reglas de los datos), **Lombok** (entidades), **`record`** (DTOs) y **Bootstrap** en los paneles completos | Lo pidió el equipo: menos código y lo estándar. El sistema hace lo mismo (mismos mensajes, mismos 401/403/400). Detalle en [docs/LIBRERIAS.md](docs/LIBRERIAS.md) |
| 02/11 | La regla de la contraseña sigue en `ValidadorContrasena` (no pasó a una anotación) | También mide los 72 bytes de BCrypt y es lo que el profe pidió ver ("regla contra") |
| 02/11 | El turno del encargado se sigue validando en `UsuarioService` | Allí también se pasa a minúsculas ("Mañana" → "mañana") |
| 02/11 | RF06: la **pérdida** se registra sobre un préstamo en curso y lo cierra como **devolución dañada** (el ejemplar no vuelve al stock; si era el último, el libro pasa a `mantenimiento`) | Decisión del equipo. No cambia la BD: el préstamo no tiene un estado "perdido" |
| 02/11 | RF06: la **suspensión** dura los días que elige el encargado (1 a 30) y termina a las 20:00 del último día | Decisión del equipo |
| 02/11 | RF06: solo el **encargado** registra incidencias y sanciones; el admin las ve en el reporte | Lo dice el informe (RF06 y CU09: actor Encargado) |
| 02/11 | RF06: la **advertencia** no bloquea (se registra ya `cumplida`); `tieneSancionActiva` solo cuenta suspensiones y multas | Ficha RF06: "La advertencia es informativa; suspensión y multa pendiente bloquean préstamos y reservas". Antes cualquier sanción activa bloqueaba |
| 02/11 | RF06: cada incidencia lleva su sanción (en la BD puede no tenerla, pero la pantalla siempre la pide) y no se repite el mismo tipo de incidencia en un préstamo | CU09 "Registrar incidencia **y** sanción" |
| 03/11 | B1–B9: el Administrador también cancela reservas; el Encargado reserva en ventanilla con el DNI y cancela; solo el Encargado anula préstamos; el admin restablece contraseñas (no la cambia cada usuario); "Mis Préstamos" muestra los anulados; el sistema se despliega como **un solo `.jar`** con las pantallas adentro | Decisiones del equipo para alinear el código con el informe V8 (análisis del 03/11) |
| 03/11 | RF12: el admin edita **nombres, apellidos, DNI, correo** y, si es encargado, el **turno**. No cambia la contraseña ni el estado (el estado cambia con "Dar de baja" / "Reactivar" y con las sanciones de RF06) | Decisión del equipo. Así `suspendido` sigue dependiendo solo de una sanción |
| 03/11 | RF13: **solo baja lógica** (`inactivo`). No se implementa el borrado físico de usuarios sin préstamos ni reservas que menciona la ficha del RF13 | Decisión del equipo: se ajusta el informe. La única eliminación física sigue siendo la de reservas (RF17) |
| 03/11 | RF13: un prestatario con un **libro en sala** (préstamo `activo` o `vencido`) no se da de baja hasta que lo devuelva; sus reservas `pendiente` y `en_espera` se **cancelan solas** (el ejemplar vuelve al stock o pasa al siguiente de la cola). Sus sanciones quedan como están | Decisión del equipo. El historial no se toca |
| 03/11 | RF13: al dar de baja se **cierran sus sesiones abiertas** (su token deja de servir en ese momento) | Antes un inactivo solo quedaba bloqueado en el siguiente login |
| 03/11 | El admin puede **reactivar** a un usuario dado de baja: vuelve a `activo`, o a `suspendido` si todavía tiene una suspensión activa | Decisión del equipo: corrige bajas hechas por error sin tocar la BD |
| 03/11 | Al administrador no se le edita ni se le da de baja desde el panel (403) | Así el admin no se puede dejar fuera a sí mismo |
| 03/11 | La baja del usuario usa `DELETE /api/usuarios/{id}` aunque **no borra la fila** | Mismo patrón que libros (`baja`) y préstamos (`anulado`); además CORS ya permite `DELETE` y `PUT` (no se agregó `PATCH`) |
| 03/11 | D20: la hora límite (y la ampliación) no pasa del cierre **del día en que empezó el préstamo** | Antes se tomaba el cierre del día de la hora límite: si las 3 horas cruzaban la medianoche (solo con un cierre de prueba como 23:59), el tope pasaba al día siguiente |
| 03/11 | La consola (logs y Maven) escribe en **UTF-8** (`logging.charset.console` y `.mvn/jvm.config`) | En Windows Java usaba Cp1252 y las tildes salían como `�` aunque la consola estuviera en UTF-8 |

---

## Prioridad 1 – Seguridad ✅

| Cambio | Archivo(s) | Por qué |
|---|---|---|
| Se quitaron URL, usuario y contraseña de Neon escritos en el código; ahora solo se leen de variables de entorno o de `backend/.env` (`spring.config.import=optional:file:.env[.properties]`) | [application.properties](backend/src/main/resources/application.properties) | Las credenciales estaban en GitHub. **La contraseña de Neon se cambió** porque sigue en el historial de Git |
| Plantilla de variables sin valores | [backend/.env.example](backend/.env.example) | Para que cada integrante sepa qué configurar |
| Se quitó el botón ADMIN y `loginAdmin()` (tenía `admin@... / 123456` escrito) | [login.component.ts](frontend/src/app/pages/login/login.component.ts), [.html](frontend/src/app/pages/login/login.component.html), [.less](frontend/src/app/pages/login/login.component.less) | Credenciales visibles en el frontend |
| El login solo valida con **BCrypt** (se quitó la comparación en texto plano) | [AuthService.java](backend/src/main/java/com/alejandria/biblioteca/service/AuthService.java) | Una contraseña sin hash nunca debe aceptarse |
| CORS: `"*"` → `http://localhost:4200` | Todos los controllers | Solo el frontend propio puede llamar a la API |
| `.gitignore` de la raíz: ignora `.env`, `CLAUDE.md` y `.claude/` en todo el repo; permite `.env.example` | [.gitignore](.gitignore), [backend/.gitignore](backend/.gitignore) | Que las reglas apliquen a todas las carpetas |

---

## Prioridad 2 – Login y autorización ✅

### Backend

| Archivo | Qué hace |
|---|---|
| [seguridad/ValidadorContrasena.java](backend/src/main/java/com/alejandria/biblioteca/seguridad/ValidadorContrasena.java) | Regex: 8–64 caracteres, una minúscula, una mayúscula, un número y un símbolo especial |
| [service/SesionService.java](backend/src/main/java/com/alejandria/biblioteca/service/SesionService.java) | Crea el token (UUID), lo guarda en memoria con usuario, rol y vencimiento; cada petición renueva los 15 min; lo valida y lo invalida (logout) |
| ~~seguridad/RolesPermitidos.java~~ (02/11: reemplazado por `@RolesAllowed` de Spring Security) | Anotación para marcar qué roles pueden usar un endpoint. Sin anotación, el endpoint es público |
| ~~seguridad/AutorizacionInterceptor.java~~ (02/11: reemplazado por `FiltroToken` + Spring Security) | Se ejecuta antes de cada endpoint: sin token o con token vencido responde **401**; con un rol no permitido responde **403** |
| ~~seguridad/WebConfig.java~~ (02/11: reemplazado por `SeguridadConfig`) | Registra el interceptor para `/api/**` |
| [seguridad/Rol.java](backend/src/main/java/com/alejandria/biblioteca/seguridad/Rol.java), [Sesion.java](backend/src/main/java/com/alejandria/biblioteca/seguridad/Sesion.java) | Constantes de roles y datos de una sesión |
| [service/AuthService.java](backend/src/main/java/com/alejandria/biblioteca/service/AuthService.java) | Lógica de login, registro y logout (antes estaba en el controller). Detecta el rol buscando al usuario en `administrador` → `encargado` → si no, `PRESTATARIO`. Rechaza a los usuarios `inactivo` |
| [controller/AuthController.java](backend/src/main/java/com/alejandria/biblioteca/controller/AuthController.java) | Solo recibe y responde. Nuevo endpoint `POST /api/auth/logout` |
| [exception/NegocioException.java](backend/src/main/java/com/alejandria/biblioteca/exception/NegocioException.java), [ManejadorErrores.java](backend/src/main/java/com/alejandria/biblioteca/exception/ManejadorErrores.java) | Los errores del negocio llegan al frontend como `{"mensaje": "..."}` con su código HTTP |
| [dao/UsuarioDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/UsuarioDao.java) | Consultas `esAdministrador`, `esEncargado`, `esPrestatario`, `registrarComoPrestatario` (reemplazan el `JdbcTemplate` del controller) |
| [dto/LoginRespuestaDTO.java](backend/src/main/java/com/alejandria/biblioteca/dto/auth/LoginRespuestaDTO.java) | La respuesta del login: token, fecha de vencimiento y datos del usuario |

**Permisos de los endpoints existentes:**
- `POST /api/libros`: solo Administrador.
- `GET /api/reservas`: Administrador y Encargado.
- Crear y cancelar reservas: Encargado y Prestatario; **un prestatario solo puede tocar sus propias reservas**.
- Los `GET` de libros son públicos.

### Frontend

| Archivo | Qué hace |
|---|---|
| [services/auth.service.ts](frontend/src/app/services/auth.service.ts) | Guarda token, vencimiento y usuario en `localStorage` (clave `sesion_alejandria`, antes `usuario_luz_del_saber`). `rutaInicio(rol)` indica la pantalla de cada perfil |
| [interceptors/auth.interceptor.ts](frontend/src/app/interceptors/auth.interceptor.ts) | Agrega `Authorization: Bearer <token>` a cada petición. Si el backend responde 401, cierra la sesión y manda al login |
| [guards/rol.guard.ts](frontend/src/app/guards/rol.guard.ts) | Bloquea rutas por rol. Sin sesión → `/login`. Con otro rol → la pantalla de su perfil |
| [app.routes.ts](frontend/src/app/app.routes.ts) | `/catalogo` (Prestatario), `/admin` (Administrador), `/encargado` (Encargado) |
| [pages/admin-panel/](frontend/src/app/pages/admin-panel/), [pages/encargado-panel/](frontend/src/app/pages/encargado-panel/) | Pantallas base de cada perfil (se completan en la prioridad 3) |
| [pages/register/](frontend/src/app/pages/register/) | Muestra los requisitos de la contraseña con ✓ / ✗ mientras se escribe y no deja enviar si falta alguno |
| [components/header/](frontend/src/app/components/header/) | "Mi panel" lleva a la pantalla de cada rol. "Cerrar sesión" invalida el token y manda al login |

### Base de datos
- Los usuarios de prueba (`admin@`, `encargado@`, `alumno@alejandria.edu.pe`) tienen una contraseña antigua que **no cumple la regla**. Se pensaba que se había cambiado con un `UPDATE` en Neon, pero el 21/10 se comprobó que **no se cambió**. Login funciona igual, porque la regla solo se exige al registrarse. **Pendiente B7** en `PLAN_CODIGO.md`.
- Herramienta para arreglarlo: [backend/herramientas/cambiar-contrasena.cmd](backend/herramientas/cambiar-contrasena.cmd) (el código está en [CambiarContrasenaPrueba.java](backend/herramientas/CambiarContrasenaPrueba.java); no es parte del sistema). Pide la contraseña nueva sin mostrarla, revisa que cumpla la regla y pone el **mismo hash BCrypt** a los 3 usuarios de prueba, en Neon y en `schema_postgresql.sql`. No toca a los prestatarios que se registraron. Con `--probar` solo revisa la conexión y cuenta usuarios y hashes, sin cambiar nada. 21/10: el comentario del script ahora se reemplaza aunque git lo baje con saltos `\r\n` (Windows).
- Primera ejecución (21/10): cambió el hash en Neon, pero falló al comprobarlo (`NoClassDefFoundError: org/springframework/util/StringUtils`): `matches` de BCrypt necesita `spring-core` y el `.cmd` no lo incluía, así que el script **no** se actualizó. Arreglo: se agregó `spring-core` a la lista de jars del `.cmd` (comprobado: con esa librería `matches` funciona y sin ella sale el mismo error) y ahora el cambio en Neon va en una **transacción**: si la comprobación falla, se deshace y Neon queda como estaba. Se volvió a ejecutar y salió bien: **B7 terminado** (ver "Sustentación – guion y contraseña de prueba").

---

## Prioridad 3 – CRUD de préstamos ✅ (falta probarlo completo en la web)

### 3.1 Base de datos y backend de préstamos ✅

**Migración** [database/migraciones/migracion_01_prestamo.sql](database/migraciones/migracion_01_prestamo.sql), ejecutada en Neon el 21/10 (también aplicada en [schema_postgresql.sql](database/schema_postgresql.sql)):
- `prestamo.ampliado BOOLEAN NOT NULL DEFAULT FALSE`
- `prestamo.estado_fisico_devolucion` (`bueno` / `dañado`)
- `estado_prestamo` acepta además `anulado`
- `estado_libro` acepta además `baja`

**Archivos nuevos:**

| Archivo | Qué hace |
|---|---|
| [entity/Prestamo.java](backend/src/main/java/com/alejandria/biblioteca/entity/Prestamo.java) | Entidad JPA de la tabla `prestamo` |
| [dao/PrestamoDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/PrestamoDao.java) | Consulta de **una tabla** (`buscarPorPrestatario`), consulta con **JOIN** (`listarActivosConDetalle`: prestamo + usuario + libro), `marcarVencidos` y `tieneSancionActiva` (sancion → incidencia → prestamo) |
| [service/PrestamoService.java](backend/src/main/java/com/alejandria/biblioteca/service/PrestamoService.java) | Todas las reglas del negocio (ver abajo) |
| [controller/PrestamoController.java](backend/src/main/java/com/alejandria/biblioteca/controller/PrestamoController.java) | Endpoints REST con sus permisos |
| `dto/RegistroPrestamoDTO`, `DevolucionDTO`, `PrestamoDTO`, `PrestamoDetalleDTO` | Lo que entra y sale de la API |
| [dao/LibroDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/LibroDao.java) | `buscarParaActualizar`: lee el libro bloqueando su fila para que dos préstamos simultáneos no descuadren el stock |

**Endpoints `/api/prestamos`:**

| CRUD | Endpoint | Quién |
|---|---|---|
| Adicionar | `POST /` con `{dniPrestatario, idLibro}` | Encargado (se toma de la sesión) |
| Consultar (JOIN) | `GET /activos` | Encargado, Admin |
| Consultar (1 tabla) | `GET /prestatario/{id}` | Encargado, Admin, el propio prestatario |
| Consultar | `GET /{id}` | Encargado, Admin |
| Actualizar | `PUT /{id}/ampliar` | Encargado |
| Actualizar | `PUT /{id}/devolucion` con `{estadoFisico}` | Encargado |
| Eliminar (lógico) | `DELETE /{id}` | Encargado, Admin |

**Reglas del negocio implementadas:**
- Hora límite = inicio + 3 h (`calcularHoraLimite`, método aparte para la prueba JUnit).
- Se puede ampliar **una sola vez** y solo si el préstamo no venció.
- No se presta si el DNI no existe o no es de un prestatario, si el prestatario está suspendido o inactivo, si tiene una **sanción activa**, ni si el libro está de baja o en mantenimiento, o tiene **stock 0**.
- **Stock y estado automáticos:** al prestar, el stock baja 1 y con 0 el libro pasa a `prestado`. Al devolver o anular, el stock sube 1 y el libro vuelve a `disponible`.
- Al consultar los activos, primero se marcan como `vencido` los préstamos cuya hora límite ya pasó.
- La consulta "de dos tablas" en realidad une tres (`prestamo`, `usuario`, `libro`).

> Después se refactorizó: el manejo del stock pasó a `LibroService` y la validación del prestatario a `PrestatarioService` (ver 3.3 y 3.4). `PrestamoService` ahora también atiende la reserva pendiente del prestatario.

### 🐞 Error encontrado: el catálogo no venía de la BD
`GET /api/libros` respondía **500** (`Cannot lazily initialize collection ... Libro.autores`). Los autores de un libro se cargan en modo LAZY (solo cuando se piden). Con `open-in-view=false`, la conexión ya estaba cerrada cuando Spring convertía el libro a JSON. El frontend escondía el error mostrando una **lista de 5 libros escrita a mano**: en la BD hay 4, y "Don Quijote" no existe. Lo mismo pasaba con las reservas.
**Solución:** los services convierten las entidades a DTO (`LibroDTO`, `ReservaRespuestaDTO`) **dentro de la transacción**, y se quitó la lista de respaldo del frontend. Si el backend falla, ahora se muestra el error.

### 3.2 Pantallas del Encargado ✅
[pages/encargado-panel/](frontend/src/app/pages/encargado-panel/), con estilos compartidos en [pages/panel-base.less](frontend/src/styles/panel.less) y el servicio [services/prestamo.service.ts](frontend/src/app/services/prestamo.service.ts).

| Pestaña | Qué hace | Endpoint |
|---|---|---|
| Préstamos activos | Tabla con prestatario, DNI, libro, inicio, hora límite y estado (`activo` / `vencido`). Botones **Ampliar** (se desactiva si ya se amplió), **Devolver** (modal: bueno / dañado) y **Anular** | `GET /activos` (JOIN), `PUT /{id}/ampliar`, `PUT /{id}/devolucion`, `DELETE /{id}` |
| Registrar préstamo | DNI del prestatario + libro (muestra el stock) | `POST /api/prestamos` |
| Reservas pendientes | Lista de reservas por recoger. El botón **Entregar** precarga el libro en "Registrar préstamo" | `GET /api/reservas` |

### 3.3 CRUD de libros ✅
**Backend:**

| Archivo | Qué hace |
|---|---|
| [service/LibroService.java](backend/src/main/java/com/alejandria/biblioteca/service/LibroService.java) | Listar (sin los dados de baja), buscar, crear, actualizar y **dar de baja** (estado `baja`, no se borra la fila). No permite dar de baja un libro con préstamos sin devolver ni repetir un ISBN. También tiene `bloquearParaSalida`, `descontarStock` y `reponerStock`, que usan préstamos y reservas |
| [dto/LibroDTO.java](backend/src/main/java/com/alejandria/biblioteca/dto/libro/LibroDTO.java), [LibroFormDTO.java](backend/src/main/java/com/alejandria/biblioteca/dto/libro/LibroFormDTO.java) | Respuesta (con categoría y autores) y formulario |
| [controller/LibroController.java](backend/src/main/java/com/alejandria/biblioteca/controller/LibroController.java) | `GET` públicos; `POST`, `PUT /{id}` y `DELETE /{id}` solo para el Administrador |
| [controller/CatalogoController.java](backend/src/main/java/com/alejandria/biblioteca/controller/CatalogoController.java) | `GET /api/categorias` y `GET /api/autores` para el formulario |

**Frontend:** [pages/admin-panel/](frontend/src/app/pages/admin-panel/)
- Pestaña **Libros**: formulario para registrar o editar (título, ISBN, editorial, año, stock, categoría y autores) y una tabla con **Editar** y **Dar de baja**.
- Pestaña **Préstamos activos**: la misma consulta con JOIN, solo para ver.

### 3.4 Reservas conectadas al backend ✅
**Backend:**

| Archivo | Qué hace |
|---|---|
| [service/ReservaService.java](backend/src/main/java/com/alejandria/biblioteca/service/ReservaService.java) | Crear (valida el prestatario, que no tenga otra reserva pendiente del mismo libro y la fecha de recojo; descuenta stock), cancelar (repone stock), `liberarVencidas` y `atenderSiExiste` (lo usa el préstamo) |
| [service/PrestatarioService.java](backend/src/main/java/com/alejandria/biblioteca/service/PrestatarioService.java) | `validarHabilitado`: es prestatario, está activo y no tiene sanción activa (la usan préstamos y reservas) |
| [dto/ReservaRespuestaDTO.java](backend/src/main/java/com/alejandria/biblioteca/dto/reserva/ReservaRespuestaDTO.java) | Reserva con título, autor, categoría y nombre del prestatario |
| [controller/ReservaController.java](backend/src/main/java/com/alejandria/biblioteca/controller/ReservaController.java) | Ahora solo llama al service (antes tenía la lógica adentro) |

**Frontend:** [pages/user-catalog/](frontend/src/app/pages/user-catalog/)
- Se quitó la reserva escrita a mano ("La Ciudad y los Perros") y la lista de libros de respaldo.
- "Mis Reservas" se carga del backend (solo las pendientes).
- Reservar envía la fecha límite de recojo (fecha + fin del turno). Si el backend rechaza la reserva, el error se muestra en el modal; antes siempre decía "Reserva realizada".
- Cancelar llama al backend.
- Los libros con stock 0 muestran **Agotado** y no se pueden reservar.
- La fecha de recojo por defecto es hoy (antes estaba fija en 24/09/2026).

---

## Prioridad 4 – Librerías y pruebas ✅

**Dependencias nuevas** en [pom.xml](backend/pom.xml) (versión fija para que todo el grupo use la misma):

| Librería | Versión | Para qué |
|---|---|---|
| Google Guava | 33.4.8-jre | Bloquear el login tras varios intentos fallidos |
| Apache POI (`poi-ooxml`) | 5.4.1 | Reporte de préstamos en Excel |
| Apache Commons CSV | 1.14.0 | Exportar préstamos e importar libros en CSV |
| OpenPDF | 2.0.3 | Reporte de préstamos en PDF |
| Spring Boot Actuator | (versión de Spring Boot) | Monitoreo: salud, memoria, CPU, peticiones, BD |
| Logback | (viene con Spring Boot) | Logs en consola y archivo |
| JUnit 5 + Mockito | (vienen con `spring-boot-starter-webmvc-test`) | Pruebas unitarias |

### Logback ✅
- [logback-spring.xml](backend/src/main/resources/logback-spring.xml): consola + archivo `backend/logs/biblioteca.log`, un archivo por día, se guardan 30 días. La carpeta `logs/` está en el `.gitignore`.
- Qué se registra:
  - `AuthService`: login correcto, **login fallido (n/3)**, login bloqueado, usuario inactivo y nuevo registro. **Nunca se registra la contraseña.**
  - `PrestamoService`: préstamo registrado (avisa si venía de una reserva), ampliado, devuelto (avisa **CON RETRASO** si pasó la hora límite) y anulado.
  - `ReservaService`: creada, cancelada y vencida.
  - `ReporteService`: reportes generados e importaciones.

### Guava ✅
- [seguridad/LimitadorIntentosLogin.java](backend/src/main/java/com/alejandria/biblioteca/seguridad/LimitadorIntentosLogin.java): un `Cache` de Guava guarda `correo → intentos fallidos` y **borra la entrada solo a los 15 minutos** (`expireAfterWrite`). Con **3 fallos**, el login responde **429** "Demasiados intentos fallidos". Un login correcto reinicia el contador.
- Probado en vivo: 3 intentos → 401, el 4° → 429, y todo queda en el log (antes eran 5; se cambió al 3 del RF10).

### Apache POI y Commons CSV ✅
- [service/ReporteService.java](backend/src/main/java/com/alejandria/biblioteca/service/ReporteService.java):
  - `generarExcelPrestamos()`: hoja "Préstamos" con título, fecha de generación, encabezado con color, columnas ajustadas y el encabezado fijo al bajar.
  - `generarCsvPrestamos()`: CSV en UTF-8 con BOM, para que Excel muestre bien las tildes.
  - `importarLibrosCsv()`: lee un CSV con columnas `titulo,isbn,anio_publicacion,editorial,stock,categoria` (acepta `,` o `;`). Cada fila se guarda por separado: si una falla, las demás igual se registran, y se informa el número de fila y el motivo.
- [dao/PrestamoDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/PrestamoDao.java): nueva consulta `listarParaReporte` (JOIN prestamo + prestatario + encargado + libro). Su resultado es [dto/ReportePrestamoDTO.java](backend/src/main/java/com/alejandria/biblioteca/dto/reporte/ReportePrestamoDTO.java).
- [controller/ReporteController.java](backend/src/main/java/com/alejandria/biblioteca/controller/ReporteController.java), solo Administrador: `GET /api/reportes/prestamos/excel`, `GET /api/reportes/prestamos/csv` y `POST /api/reportes/libros/csv` (archivo).
- Frontend: pestaña **Reportes** en [admin-panel](frontend/src/app/pages/admin-panel/) y [services/reporte.service.ts](frontend/src/app/services/reporte.service.ts). La descarga se pide con HttpClient para que viaje el token.
- Archivo de ejemplo para la demo: [database/ejemplo_importar_libros.csv](database/ejemplo_importar_libros.csv).

### JUnit ✅ (34 pruebas en la prioridad 4; ahora son 65, ver "Depuración – parte 1")

| Clase de prueba | Qué prueba |
|---|---|
| [ValidadorContrasenaTest](backend/src/test/java/com/alejandria/biblioteca/seguridad/ValidadorContrasenaTest.java) | 13 casos de la regla de contraseña: válidas, cada requisito que falta, 64/65 caracteres, nulo |
| [LimitadorIntentosLoginTest](backend/src/test/java/com/alejandria/biblioteca/seguridad/LimitadorIntentosLoginTest.java) | Bloqueo al 5° intento, desbloqueo a los 15 min (con un reloj falso), reinicio al acertar, contador por correo |
| [PrestamoServiceTest](backend/src/test/java/com/alejandria/biblioteca/service/PrestamoServiceTest.java) | **Cálculo de 3 horas** (incluso pasando la medianoche), ampliar solo una vez y no vencido, devolución (estado físico, stock, no devolver dos veces), anular sin borrar la fila |
| [ReporteServiceTest](backend/src/test/java/com/alejandria/biblioteca/service/ReporteServiceTest.java) | El Excel se puede abrir y tiene los datos; el PDF se genera (empieza con `%PDF`); el CSV tiene encabezado y filas; la importación crea las filas válidas y reporta las inválidas; acepta `;`; rechaza columnas incorrectas |
| `BibliotecaApplicationTests` (ya existía) | Spring arranca y se conecta a la BD |

Las pruebas nuevas usan **Mockito** (DAOs simulados), así que no tocan la base de datos.

### OpenPDF ✅ (`com.github.librepdf:openpdf:2.0.3`, elegida por el equipo el 21/10)
- `ReporteService.generarPdfPrestamos()`: A4 horizontal, con título, fecha y total, y una tabla de 11 columnas con encabezado color marrón (el del sistema) que se repite en cada página.
- `GET /api/reportes/prestamos/pdf` (Admin) y el botón **Descargar PDF** en la pestaña Reportes.

### Monitoreo con Spring Boot Actuator ✅ (elegido por el equipo el 21/10)
- Dependencia `spring-boot-starter-actuator`. Configuración en [application.properties](backend/src/main/resources/application.properties):
  - Actuator corre en el **puerto 8081**, solo accesible desde la misma PC (`127.0.0.1`), separado de la API.
  - Endpoints expuestos: `/actuator/health` (estado de la app, la **BD** y el disco), `/actuator/info` (nombre y versión) y `/actuator/metrics` (todas las métricas).
- [service/MonitoreoService.java](backend/src/main/java/com/alejandria/biblioteca/service/MonitoreoService.java) junta las métricas de Micrometer en un resumen:
  - **Técnicas:** estado (UP/DOWN), tiempo activo, memoria heap usada y máxima, CPU, hilos, peticiones HTTP (total, con error, tiempo promedio) y conexiones a la BD (HikariCP).
  - **Del negocio:** sesiones activas, préstamos activos y vencidos, reservas pendientes.
- `GET /api/monitoreo` (solo Admin) y la pestaña **Monitoreo** en el panel del Administrador, con una tabla que explica cada métrica.
- Probado en vivo: health `UP` con PostgreSQL `UP`; `/api/monitoreo` y el PDF sin token → 401.
- Detalle técnico: `info.app.nombre` va **sin tildes**. Spring lee `application.properties` en ISO-8859-1, y Maven convierte `é` otra vez en `é` al compilar, así que la tilde se vería mal.

---

## Prioridad 5 – Limpieza y coherencia ✅

| Cambio | Archivo(s) | Por qué |
|---|---|---|
| Clave `usuario_luz_del_saber` → `sesion_alejandria` | [auth.service.ts](frontend/src/app/services/auth.service.ts) | Ya se había hecho en la prioridad 2; se verificó que no quede en ningún archivo |
| README nuevo en la raíz: estructura real (`controller → service → dao`), perfiles, cómo levantar, `.jar`, pruebas, endpoints, librerías y monitoreo | [README.md](README.md) | No había README del proyecto (solo el de plantilla de Angular) |
| Comentario del script: ya no dice `'123456'` ni muestra contraseñas; aclara que en Neon el hash se cambió con un `UPDATE` | [schema_postgresql.sql](database/schema_postgresql.sql) | No escribir contraseñas en el repositorio |
| El `.jar` se genera como `target/biblioteca-alejandria.jar` | [pom.xml](backend/pom.xml) | Nombre del proyecto en vez de `demo` |
| `.gitignore`: se ignora `.angular/` de la raíz, el PDF del Avance III y los `.txt` de `docs/` | [.gitignore](.gitignore) | La caché `.angular/` se subió por error en el commit del CRUD |

**Prueba del `.jar` (21/10):** `./mvnw clean package` → 34 pruebas OK, BUILD SUCCESS. Se ejecutó `java -jar target/biblioteca-alejandria.jar` desde `backend/`: arrancó en 9 s, `/actuator/health` → `UP` (BD PostgreSQL `UP`), `GET /api/libros` → 200 y el PDF sin token → 401. El frontend compila con `ng build`.

**Para el próximo commit:** la caché `.angular/` sigue en el repositorio aunque ya está en el `.gitignore`. Hay que sacarla con `git rm -r --cached .angular` (no borra la carpeta de la PC).

---

## Depuración – parte 1 (21/10) ✅

### Orden de carpetas
Lo que pide Maven/Spring Boot (`src/main/java`, `src/main/resources`, `src/test`, `pom.xml`) y la estructura de Angular (`src/app`, `angular.json`) **no se tocaron**. Solo se ordenó lo de adentro.

| Cambio | Antes | Ahora | Por qué |
|---|---|---|---|
| Paquete raíz | `com.backend.demo` | `com.alejandria.biblioteca` | "demo" era el nombre de la plantilla de Spring |
| Clase principal | `DemoApplication` | `BibliotecaApplication` | Mismo motivo. También `groupId` y `artifactId` del `pom.xml` y `spring.application.name` |
| DTO | 15 archivos sueltos en `dto/` | `dto/auth`, `usuario`, `libro`, `prestamo`, `reserva`, `reporte` | Encontrar rápido los de cada módulo |
| Panel del admin | 1 componente con 4 pestañas (~430 líneas) | `admin-panel/tabs/` libros, prestamos, reportes, monitoreo | Cada pestaña en su archivo; ahí van a ir Usuarios y Dashboard |
| Panel del encargado | 1 componente con 3 pestañas | `encargado-panel/tabs/` activos, registrar, reservas | Igual |
| Estilos de los paneles | `pages/panel-base.less` | [styles/panel.less](frontend/src/styles/panel.less) (global) | Los estilos de un componente no llegan a sus hijos (las pestañas) |
| Mensaje de error | Copiado en 3 archivos | [utils/mensaje-error.ts](frontend/src/app/utils/mensaje-error.ts) | No repetir código |

> Si VS Code marca errores en rojo después de mover los paquetes: `Ctrl+Shift+P` → **Java: Clean Java Language Server Workspace**. El código compila bien con `./mvnw`.

### Errores arreglados (primero la prueba, después el arreglo)

| ID | Error | Arreglo | Prueba |
|---|---|---|---|
| B1 | **Todo préstamo nuevo salía vencido.** La BD de Neon está en hora GMT (5 h adelante) y `marcarVencidos` usaba `NOW()` | La hora la manda Java: `marcarVencidos(LocalDateTime.now())` | [PrestamoDaoTest](backend/src/test/java/com/alejandria/biblioteca/dao/PrestamoDaoTest.java): contra la BD real, falló con *expected activo but was vencido* y después pasó |
| B2 | Una sanción que terminaba hoy dejaba de valer desde las 19:00 (`CURRENT_DATE` de la BD ya era mañana) | `tieneSancionActiva(id, LocalDate.now())` | Misma clase |
| B3 | Se podía dar de baja un libro con reservas pendientes (el RF14 no lo permite) | `LibroService.darDeBaja` revisa `ReservaDao` | [LibroServiceTest](backend/src/test/java/com/alejandria/biblioteca/service/LibroServiceTest.java) |
| B4 | El registro no validaba los datos: un DNI de 9 dígitos daba error 500 | [ValidadorUsuario](backend/src/main/java/com/alejandria/biblioteca/seguridad/ValidadorUsuario.java): DNI de 8 dígitos, correo bien escrito, largos de la BD. También en el frontend; la pantalla dice "DNI" (antes "DNI / CDE") | [ValidadorUsuarioTest](backend/src/test/java/com/alejandria/biblioteca/seguridad/ValidadorUsuarioTest.java) |
| B5 | Los errores que no eran del negocio llegaban sin mensaje | [ManejadorErrores](backend/src/main/java/com/alejandria/biblioteca/exception/ManejadorErrores.java) atrapa todos: JSON mal escrito (400), dato inválido en la ruta (400), rechazo de la BD (409), ruta inexistente (404), cualquier otro (500, el detalle técnico solo va al log) | [ManejadorErroresTest](backend/src/test/java/com/alejandria/biblioteca/exception/ManejadorErroresTest.java) |

Las pruebas que usan la BD real corren dentro de una transacción que se deshace al terminar: se verificó que la BD siguió con 0 préstamos, 0 incidencias y 0 sanciones.

### Reglas alineadas con el informe (manda el informe)

| ID | Antes | Ahora | Dónde |
|---|---|---|---|
| C8 | La ampliación sumaba 3 h | Suma **1 h** y no se permite si el libro tiene **reservas pendientes** (RF05) | `PrestamoService.ampliar`, `ReservaService.hayReservasPendientes` |
| C10 | Bloqueo a los 5 intentos | Bloqueo a los **3 intentos** (RF10) | `LimitadorIntentosLogin.MAX_INTENTOS` |
| C11 | El token duraba 8 h fijas | Se cierra tras **15 min sin actividad**; cada petición renueva el plazo (RNF04). El frontend lleva la misma cuenta | [SesionService](backend/src/main/java/com/alejandria/biblioteca/service/SesionService.java), `app.sesion.inactividad-minutos=15`, [auth.interceptor.ts](frontend/src/app/interceptors/auth.interceptor.ts) |

### Limpieza

| ID | Cambio |
|---|---|
| D1 | La sección "Libros de Mario Vargas Llosa" del inicio ya no tiene libros escritos a mano (3 no existían en la BD); muestra los reales o un mensaje |
| D2 | Login: dice "Ingresa tu correo" (antes "Usuario o Correo") y "¿Olvidaste tu contraseña?" ya no es un enlace que no hacía nada |
| D3 | `CatalogoController` ahora pasa por `LibroService` y devuelve DTO (antes llamaba al DAO y devolvía entidades) |
| D4 | Se borraron 6 métodos de DAO que nadie usaba |
| D5 | Se quitaron los `@Autowired` y `@Repository` innecesarios |
| D6 | CORS en un solo lugar: [WebConfig](backend/src/main/java/com/alejandria/biblioteca/seguridad/WebConfig.java) (antes `@CrossOrigin` repetido en 7 controllers) |
| D7 | `spring.jpa.hibernate.ddl-auto=validate`: Hibernate solo revisa que las entidades coincidan con las tablas; ya no cambia la BD |
| D12 | En el script, `dni VARCHAR(8)` (igual que en Neon) |

### Pruebas: de 34 a 65, todas pasan
Nuevas: `PrestamoDaoTest` (3, contra la BD real), `LibroServiceTest` (3), `ValidadorUsuarioTest` (14), `ManejadorErroresTest` (5), `SesionServiceTest` (4), +1 en `PrestamoServiceTest` (reservas al ampliar) y +1 en `LimitadorIntentosLoginTest` (tercer intento).

### Prueba completa con los 3 perfiles (B6, 21/10)
Se hizo por la API, con las mismas peticiones que hace la web:

| Paso | Resultado |
|---|---|
| Login de admin, encargado y prestatario | ✅ cada uno con su rol; la sesión vence 15 min después |
| Encargado registra un préstamo | ✅ hora límite = inicio + 3 h |
| Préstamos activos | ✅ sale **activo** (antes del arreglo B1 salía vencido) |
| Ampliar | ✅ +1 h; la segunda vez → 409 "ya fue ampliado" |
| Ampliar con una reserva pendiente del libro | ✅ 409 "el libro tiene reservas pendientes" |
| Admin da de baja un libro con reserva | ✅ 409 "el libro tiene reservas pendientes" |
| Stock automático | ✅ al prestar o reservar baja; con 0 el libro pasa a `prestado` / `reservado`; al devolver, anular o cancelar vuelve |
| Anular préstamo | ✅ queda `anulado` (no se borra) y repone el stock |
| Prestatario: ver todas las reservas / préstamos de otro / registrar préstamo | ✅ 403 en los tres |
| Prestatario: ver sus préstamos (consulta de una tabla), reservar y cancelar | ✅ |
| Devolución "bueno" y "dañado" | ✅ (ver nota) |
| Reportes Excel, PDF y CSV (admin) | ✅; el encargado → 403 |
| Monitoreo | ✅ estado UP |
| Token después del logout | ✅ 401 |
| Stock al final | ✅ igual al inicial (3, 2, 1, 2) |

Al terminar se borraron los préstamos y reservas de prueba: la BD quedó con 0 préstamos y 0 reservas, como estaba.

> **Nota sobre la ñ:** si se prueba con `curl` desde la terminal de Windows, `"dañado"` llega mal codificado y el backend responde 400 "Los datos enviados tienen un formato incorrecto". **No es un error del sistema**: el navegador manda UTF-8 y con UTF-8 funciona.

### Prueba en vivo con el `.jar` (21/10)
Categorías como DTO ✅ · CORS: el frontend pasa y otro sitio recibe 403 ✅ · ruta inexistente → 404 con mensaje ✅ · `/api/libros/abc` → 400 ✅ · registro con DNI de 9 dígitos → 400 "El DNI debe tener 8 dígitos" ✅ · JSON mal escrito → 400 ✅ · 3 logins fallidos → 401 y el 4° → 429 ✅ · sin token → 401 ✅.

---

## Depuración – parte 2 (21/10): eliminación física ✅

El profe preguntó "¿dónde está la eliminación física?". Se hizo con las **reservas canceladas o vencidas** (RF17, actor: Administrador).

| | Lógica | Física |
|---|---|---|
| Qué hace | Cambia el estado (`UPDATE`) | Borra la fila (`DELETE`) |
| Dónde | Libros → `baja`, préstamos → `anulado`, reservas → `cancelada` | Reservas canceladas o vencidas |
| Endpoint | `DELETE /api/libros/{id}`, `DELETE /api/prestamos/{id}`, `PUT /api/reservas/{id}/cancelar` | `DELETE /api/reservas/{id}` (solo admin) |
| Por qué | Son historial: los préstamos apuntan al libro y las incidencias al préstamo; los reportes los necesitan | Una reserva cancelada o vencida ya no sirve: su ejemplar volvió al stock y ningún préstamo la necesita |

**Reglas:** solo se borran las `cancelada` o `vencida`. Una `pendiente` no (alguien va a recoger el libro) y una `atendida` tampoco (es parte de un préstamo). Si una pendiente ya pasó su hora de recojo, primero pasa a `vencida`.

| Archivo | Qué se agregó |
|---|---|
| [ReservaService.java](backend/src/main/java/com/alejandria/biblioteca/service/ReservaService.java) | `eliminar(id)`: revisa el estado y llama a `reservaDao.delete(...)`, que hace el `DELETE FROM reserva` |
| [ReservaController.java](backend/src/main/java/com/alejandria/biblioteca/controller/ReservaController.java) | `DELETE /api/reservas/{id}` con `@RolesPermitidos(Rol.ADMINISTRADOR)` |
| [reserva.service.ts](frontend/src/app/services/reserva.service.ts) | `eliminar(id)` |
| [admin-panel/tabs/reservas/](frontend/src/app/pages/admin-panel/tabs/reservas/) | Pestaña **Reservas** del admin: todas las reservas, filtro "Canceladas y vencidas" y botón **Eliminar** (con confirmación) solo en esas |

**Pruebas (primero la prueba, después el código):**
- [ReservaServiceTest](backend/src/test/java/com/alejandria/biblioteca/service/ReservaServiceTest.java) (5): borra canceladas y vencidas; no borra pendientes ni atendidas; 404 si no existe.
- [ReservaEliminacionFisicaTest](backend/src/test/java/com/alejandria/biblioteca/service/ReservaEliminacionFisicaTest.java) (1, contra la BD real): la fila **desaparece de la tabla**: `COUNT(*)` pasa de 1 a 0. Se deshace al terminar.
- Total: **71 pruebas**, todas pasan.

**Prueba en vivo (21/10):** pendiente → 409 · cancelar (lógica) → 200 · el encargado intenta borrar → 403 · el admin borra → 200 · borrar otra vez → 404 "Reserva no encontrada". En la BD la fila ya no existe y el log muestra *"Reserva #5 (cancelada) eliminada físicamente de la BD"*. La BD quedó como estaba.

---

## Depuración – parte 3 (21/10): "Mis préstamos" (consulta de una tabla) ✅

El profe pidió ver dónde se consulta **una tabla** y qué campos se muestran. La consulta ya existía (`PrestamoDao.buscarPorPrestatario`), pero no tenía pantalla.

**La consulta:** `SELECT * FROM prestamo WHERE id_prestatario = ? ORDER BY fecha_prestamo DESC`. Solo usa la tabla `prestamo`.

**Qué se muestra (una parte de la tabla):** N°, inicio, hora límite, fecha de devolución, ampliado, estado físico y estado del préstamo.
**Qué no se muestra:** `id_prestatario` (es el mismo usuario) e `id_encargado`.
**El título del libro** no viene en la consulta: el frontend lo busca por `id_libro` en el catálogo que ya tiene cargado. Así la consulta sigue siendo de una sola tabla.

| Archivo | Qué cambió |
|---|---|
| [user-catalog](frontend/src/app/pages/user-catalog/) | Opción **Mis Préstamos** en el menú del prestatario, con una tabla y el número de préstamos en curso. Los anulados no se muestran (eliminación lógica) |
| [PrestamoService.java](backend/src/main/java/com/alejandria/biblioteca/service/PrestamoService.java) | `listarPorPrestatario` primero marca los vencidos; antes, un préstamo pasado de hora aparecía como "activo" en esta consulta |

**Pruebas:** `elHistorialDelPrestatarioPrimeroMarcaLosVencidos` (falló antes del cambio) y `laConsultaDeUnaTablaSoloTraeLosPrestamosDeEsePrestatario` (contra la BD real). Total: **73 pruebas**, todas pasan.

**Prueba en vivo (21/10):** el encargado registra un préstamo → el prestatario lo ve "activo" → se devuelve → lo ve "devuelto", con fecha y estado físico. El préstamo de prueba se borró al final.

---

## Depuración – parte 4 (21/10): alertas de 15 min y devolución dañada ✅

### C9 – Alertas en el panel del encargado (RF05)
"El sistema mostrará alertas visuales en el panel del encargado cuando falten 15 minutos para cumplirse las tres horas o cuando el préstamo esté vencido."

- [utils/alerta-prestamo.ts](frontend/src/app/utils/alerta-prestamo.ts): una función que, con la hora límite y la hora actual, dice si el préstamo está **a tiempo**, **por vencer** (15 min o menos) o **vencido**, y arma el texto ("Faltan 12 min", "Venció hace 5 min").
- [Pestaña Préstamos activos](frontend/src/app/pages/encargado-panel/tabs/activos/):
  - arriba, un aviso rojo con cuántos están vencidos y uno amarillo con cuántos vencen en 15 min o menos;
  - cada fila se pinta de rojo o amarillo y muestra cuánto falta;
  - la pantalla recalcula las alertas sola cada 30 segundos y tiene un botón **Actualizar**;
  - el botón Ampliar se desactiva si ya venció.
- **Primera prueba del frontend (TDD):** [alerta-prestamo.spec.ts](frontend/src/app/utils/alerta-prestamo.spec.ts), 7 casos (2 h, 16 min, 15 min, 1 min, vencido, recién vencido, fecha del backend). Falló porque la función no existía y después pasó. Se corren con `npx ng test --watch=false` (desde `frontend/`).

### C12 – Devolución dañada (RF02)
"Al cerrar, el ejemplar pasa a Disponible o a En mantenimiento si está dañado."

El sistema guarda **títulos con stock**, no cada ejemplar por separado:
- **bueno** → el ejemplar vuelve al stock;
- **dañado** → el ejemplar **no** vuelve al stock (se va a reparar). Si era el último, el libro pasa a `mantenimiento` y no se puede prestar;
- cuando está reparado, el admin **le sube el stock** al editar el libro y vuelve a `disponible`. El formulario lo indica.

| Archivo | Qué cambió |
|---|---|
| [LibroService.java](backend/src/main/java/com/alejandria/biblioteca/service/LibroService.java) | Nuevo `registrarEjemplarDanado`. `reponerStock` y `actualizar` ahora también sacan al libro de `mantenimiento` (antes se quedaba atascado aunque volviera a tener stock: **lo encontró la prueba**) |
| [PrestamoService.java](backend/src/main/java/com/alejandria/biblioteca/service/PrestamoService.java) | `devolver`: si es "dañado" llama a `registrarEjemplarDanado`; si es "bueno", a `reponerStock` |
| Modal de devolución | Si se elige "Dañado", avisa que el ejemplar no vuelve al stock. El mensaje final también avisa si **se devolvió con retraso** |

**Pruebas:** 6 nuevas en `PrestamoServiceTest` y `LibroServiceTest`. Total backend: **78**; frontend: **8**.

**Prueba en vivo (21/10, *Cien Años de Soledad*, 1 ejemplar):** prestado → stock 0 `prestado` · devuelto dañado → stock 0 `mantenimiento` · prestarlo otra vez → 409 "El libro no está disponible" · el admin le sube el stock a 1 → `disponible`, con su autor intacto. El préstamo de prueba se borró.

> La incidencia por daño o retraso (RF06) todavía no se registra: es del Sprint 4 (C13).

---

## Depuración – parte 5 (21/10): monto de multas, libros reales y dashboard ✅

### C20 – Columna `sancion.monto` (RF06)
- [database/migraciones/migracion_02_sancion_monto.sql](database/migraciones/migracion_02_sancion_monto.sql): `monto DECIMAL(8,2) NULL` + `CHECK (monto IS NULL OR monto >= 0)`. **Ejecutada en Neon el 21/10** y agregada a [schema_postgresql.sql](database/schema_postgresql.sql).
- Pruebas contra la BD real: una multa guarda su monto (15.50) y un monto negativo es rechazado por la BD. Antes de la migración fallaron con *column "monto" does not exist*.

### D11 – 21 libros reales con su portada
- [database/datos_demo.sql](database/datos_demo.sql): 21 libros y 26 autores. Se puede ejecutar varias veces sin duplicar. **Ejecutado en Neon el 21/10**: ahora hay **25 libros, 30 autores y 48 ejemplares**.
- Los datos (ISBN, editorial y año **de esa edición**) se verificaron en **Open Library** (openlibrary.org). Ejemplos: *7 ensayos de interpretación de la realidad peruana* (Mariátegui), *Los ríos profundos* (Arguedas), *Pedro Páramo*, *Rayuela*, *Sapiens*, *Breve historia del tiempo*, *Design Patterns*, *Introduction to Algorithms*, *English Grammar in Use*. Hay de las 5 categorías.
- **Portadas:** el frontend las pide a Open Library con el ISBN ([utils/portada.ts](frontend/src/app/utils/portada.ts)). No se guarda nada nuevo en la BD; si un libro no tiene portada, sale una por defecto. Se ven en el inicio, el catálogo, Mis Reservas y la tabla de libros del admin. Necesitan internet, igual que la BD.
- **Errores en los datos originales** (los encontraron las portadas):
  - *La Ciudad y los Perros* tenía el ISBN `9788420471839`, que es de *Cien años de soledad*. Ahora tiene `9788432221026` (Seix Barral, 1984).
  - *Cien años de soledad* decía "Sudamericana 1967", pero su ISBN es de Vintage Español 2009.
  - *Core Java* decía 2020 y su edición es de 2018.

  Se corrigieron en Neon y en el script.
- [ejemplo_importar_libros.csv](database/ejemplo_importar_libros.csv) también tenía datos mal puestos (un ISBN inglés con título en español). Ahora trae 3 libros verificados que no están en la carga inicial (*Clean Architecture*, *El Principito*, *Una muy breve historia de casi todo*), para que la demo de importar muestre libros nuevos.
- Los autores de cada libro salen siempre en el mismo orden (el real: Gamma, Helm, Johnson, Vlissides). Los de varios autores se ven en el catálogo como "Erich Gamma y otros".

### C18 – Dashboard del administrador (Bootstrap)
Es la **primera pestaña** del panel del admin. Patrón Dashboard del informe (2.1.3.6).

| Parte | Qué muestra |
|---|---|
| Tarjetas | Títulos y ejemplares, préstamos en sala, vencidos, reservas pendientes, préstamos del mes, prestatarios |
| **Indicadores de gestión (1.2.2)** | **PDF** (devoluciones fuera de plazo) y **TIM** (incidencias): se calculan con los préstamos del mes y dicen si cumplen la meta. **TAP** e **IPI** muestran "Sin dato" y explican qué falta: la hora de inicio de la atención y la auditoría física. No se inventan valores |
| Barras | Libros por estado, préstamos del mes por categoría, préstamos de los últimos 7 días |

- Backend: [DashboardService](backend/src/main/java/com/alejandria/biblioteca/service/DashboardService.java) + [IndicadoresGestion](backend/src/main/java/com/alejandria/biblioteca/service/IndicadoresGestion.java) (las fórmulas) + `GET /api/dashboard` (solo admin). Las fechas del mes las manda Java (hora de Lima).
- **Bootstrap 5.3.8** (versión fija en `package.json`). Está **encerrado** en `styles/bootstrap-dashboard.less` (**02/11:** ahora es [styles/bootstrap-paneles.less](frontend/src/styles/bootstrap-paneles.less), con la clase `.con-bootstrap`, y cubre los dos paneles completos): todas sus reglas quedan dentro de `.dashboard-bootstrap`, así que **no cambia el diseño de las otras pantallas**, que siguen hechas con LESS. Usa el marrón del sistema en vez del azul de Bootstrap. Se adapta al celular.
- Avisos conocidos del build:
  - `"@charset" must be the first rule`: la regla de Bootstrap queda dentro del bloque y el navegador la ignora. Es inofensivo.
  - Se subió el límite de aviso del tamaño inicial de 500 kB a 800 kB en `angular.json`. Comprimido, Bootstrap suma unos 25 kB.
- **Pruebas:** `IndicadoresGestionTest` (4, con el ejemplo del informe: 20 de 400 = 5 %), `DashboardServiceTest` (5) y una prueba de las consultas del dashboard contra la BD real.

### Verificación visual (21/10)
Se manejó Chrome sin ventana con los 3 perfiles y se sacaron capturas. Están en [docs/capturas/](docs/capturas/) y sirven para los anexos:
- inicio con portadas;
- catálogo;
- Mis Préstamos;
- alertas del encargado (fila roja y amarilla);
- dashboard (en computadora y celular);
- tabla de libros con portadas.

Para las capturas se insertaron 4 préstamos de prueba, que se borraron al final.

**Total de pruebas: 90 del backend y 8 del frontend, todas pasan.**

---

## Sustentación – guion y contraseña de prueba (21/10) ✅

### B7 – Contraseña de prueba que cumple la regla
- El equipo ejecutó [cambiar-contrasena.cmd](backend/herramientas/cambiar-contrasena.cmd). Los 3 usuarios de prueba tienen ahora una contraseña que **sí cumple la regla**, en Neon y en [schema_postgresql.sql](database/schema_postgresql.sql) (hash nuevo y comentario actualizado). La contraseña no está en ningún archivo: la maneja el equipo.
- La primera ejecución falló a la mitad (ver "Base de datos" en la Prioridad 2). Se arregló y la segunda salió bien.

### S1, S2, S3 – Guion de sustentación
- `GUION_SUSTENTACION.md` en la raíz (**local**, está en el `.gitignore` como los planes). Tiene:
  - lo que hay que preparar antes de entrar;
  - el orden de la exposición (15 min);
  - cada pregunta que hizo el profe el 21/10, con el marcador a buscar, el archivo y qué decir;
  - las demos: el profe pidió ver que la lógica usa UPDATE y la física usa DELETE, y eso se muestra en Neon;
  - las preguntas posibles y el reparto entre los 5.
- Ojo, sale en el guion: la consulta "de dos tablas" en realidad une **tres** (`prestamo` + `usuario` + `libro`).

### Comentario corregido
- [AuthService.java](backend/src/main/java/com/alejandria/biblioteca/service/AuthService.java): el comentario del bloqueo decía "si ya fallo 5 veces"; son **3** desde C10. Si el profe lo leía, no coincidía con el informe.

### S4 – Capturas de los 3 perfiles (21/10)
- **16 capturas nuevas** en [docs/capturas/](docs/capturas/), sacadas con Chrome sin ventana y la contraseña de prueba nueva (pasada por variable de entorno, no escrita en ningún archivo). Ahora hay **23** en total; el detalle está en la tabla "Capturas para el anexo".
  - Público: login, registro (contraseña débil y válida), login bloqueado.
  - Prestatario: Mis Reservas, Mis Préstamos (uno activo y uno devuelto).
  - Encargado: reservas pendientes, préstamo registrado con su hora límite, préstamos activos (JOIN), ampliado y devolución con "Dañado".
  - Admin: préstamos activos, reservas antes y después de la eliminación física, reportes, monitoreo, editar libro.
- Datos de prueba: 2 préstamos y 2 reservas creados para las capturas. Al final se borraron y el stock de los 25 libros quedó **igual que antes** (comparado libro por libro). En Neon quedan 0 préstamos y 0 reservas.
- También se comprobó que un prestatario que escribe `/admin` termina en `/catalogo`.

### Commits preparados
- `PASOS_COMMITS.md` (local, en el `.gitignore`): **5 commits** para subir las correcciones (caché de Angular, backend, base de datos, frontend, documentación), con los mensajes listos para copiar.
- **No se borran los commits anteriores**: los dos que pidió el profe (`44597ad` login, `263c935` CRUD) se quedan como están.
- Antes de prepararlos se corrieron las pruebas: **90 del backend y 8 del frontend, todas pasan**. Con una prueba en seco (`git add --dry-run`) se revisó que no se suba nada sensible (`.env`, logs, `target`).
- **Ojo:** en esta PC están borrados `docs/diccionario de datos.docx`, `docs/diccionario_de_datos.md` y `docs/prototipos-alonso.pdf` (siguen en GitHub). El paso 1 de `PASOS_COMMITS.md` explica cómo recuperarlos.

---

## Requisitos que funcionaban en parte (27/10) ✅

Se completaron los RF que estaban a medias: **RF01, RF03, RF04, RF05, RF07, RF08 y RF09**, además de RF16 (avance de la cola) y las validaciones pendientes de 3.5 (horario, perfil único y contraseña en bytes).

### RF01 y RF05 – Horario de atención (08:00 a 20:00)

| Archivo | Qué cambió |
|---|---|
| [service/HorarioAtencion.java](backend/src/main/java/com/alejandria/biblioteca/service/HorarioAtencion.java) (nuevo) | Lee `app.horario.apertura` y `app.horario.cierre`. `validarAbierto` (no se presta antes de abrir ni desde el cierre), `limitarAlCierre` (la hora límite no pasa de las 20:00), `esHoraDeRecojo` y `cierreDeManana`. También da la hora actual con un reloj que las pruebas pueden fijar |
| [PrestamoService.java](backend/src/main/java/com/alejandria/biblioteca/service/PrestamoService.java) | `registrar`: rechaza fuera de horario (409) y la hora límite es `limitarAlCierre(inicio + 3 h)`. `ampliar`: suma **hasta** 1 hora sin pasar del cierre; si ya termina a las 20:00, responde 409 |
| [ReservaService.java](backend/src/main/java/com/alejandria/biblioteca/service/ReservaService.java) | La hora de recojo tiene que estar dentro del horario (400) |
| [application.properties](backend/src/main/resources/application.properties) | `app.horario.apertura=08:00`, `app.horario.cierre=20:00` |
| Pestaña Registrar préstamo | Muestra el horario y avisa si la hora límite se ajustó al cierre |

> **Para probar de noche:** poner `app.horario.cierre=23:59` en `application.properties` (o la variable de entorno `APP_HORARIO_CIERRE=23:59`) y volverlo a `20:00` antes de la demo.

### RF03 – Consulta de disponibilidad

| Archivo | Qué cambió |
|---|---|
| [LibroDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/LibroDao.java) | `buscarEnCatalogo`: un solo texto busca en título, ISBN (con o sin guiones), autor y categoría. Reemplaza a `findByTituloContainingIgnoreCase` (solo título), que ya no se usa |
| [LibroService.java](backend/src/main/java/com/alejandria/biblioteca/service/LibroService.java), [LibroController.java](backend/src/main/java/com/alejandria/biblioteca/controller/LibroController.java) | `buscarPorTitulo` → `buscar` (`GET /api/libros/buscar?q=`) |
| [utils/estado-libro.ts](frontend/src/app/utils/estado-libro.ts) (nuevo) | `etiquetaEstado`: `prestado` → "Prestado en sala", `mantenimiento` → "En mantenimiento", etc. `coincideBusqueda`: la búsqueda del catálogo, sin importar tildes |
| Catálogo del prestatario | Cada libro muestra su **estado** y su **stock** (antes no se veían). La búsqueda encuentra por ISBN y por cualquier autor (antes solo título y primer autor). También la usa la sección de libros del inicio |
| Pestaña Registrar préstamo | Buscador de libro (título, autor, categoría o ISBN) y el estado de cada libro en la lista |

### RF04 y RF16 – Cola de espera de reservas

**Migración** [database/migraciones/migracion_03_reserva_cola.sql](database/migraciones/migracion_03_reserva_cola.sql): `estado_reserva` acepta además `en_espera`. También está en [schema_postgresql.sql](database/schema_postgresql.sql). **Ejecutada en Neon el 27/10** (ver "Migración 03 en Neon" más abajo).

| Paso | Qué pasa |
|---|---|
| Reservar con stock | Igual que antes: `pendiente`, aparta un ejemplar (el stock baja) |
| Reservar **sin** stock | Entra a la cola: `en_espera`, sin fecha de recojo, con su puesto en `posicion_cola` (1, 2, 3...) |
| Vuelve un ejemplar (devolución en buen estado, anulación, cancelación o vencimiento de una reserva, o el admin sube el stock) | Si hay cola, **el stock no sube**: la reserva del primero pasa a `pendiente` con recojo hasta las 20:00 del día siguiente, y los demás avanzan un puesto. Sin cola, el ejemplar vuelve al stock como antes |
| Salir de la cola | La reserva queda `cancelada` y los de atrás avanzan un puesto (RF16). El stock no cambia |

| Archivo | Qué cambió |
|---|---|
| [service/ColaEsperaService.java](backend/src/main/java/com/alejandria/biblioteca/service/ColaEsperaService.java) (nuevo) | `siguientePosicion`, `asignarAlSiguiente` y `reordenar` |
| [LibroService.java](backend/src/main/java/com/alejandria/biblioteca/service/LibroService.java) | `reponerStock` primero ofrece el ejemplar a la cola; `actualizar` reparte los ejemplares nuevos a la cola; `darDeBaja` no deja dar de baja un libro con gente en la cola |
| [ReservaService.java](backend/src/main/java/com/alejandria/biblioteca/service/ReservaService.java) | `crear` decide entre reserva normal y cola; `cancelar` también saca de la cola; `hayReservasPendientes` cuenta la cola (no se amplía el préstamo) |
| [ReservaDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/ReservaDao.java), [ReservaRespuestaDTO.java](backend/src/main/java/com/alejandria/biblioteca/dto/reserva/ReservaRespuestaDTO.java) | Consultas de la cola; la respuesta trae `posicionCola` |
| Catálogo del prestatario | Sin stock, el botón dice **Unirme a la cola** (antes "Agotado", desactivado). "Mis Reservas" muestra el puesto y el botón **Salir de la cola** |
| Pestaña Reservas pendientes (encargado) | Tabla nueva **En cola de espera** (libro, puesto, prestatario) |
| Pestaña Reservas (admin) | Las reservas en cola muestran su puesto. No se pueden eliminar físicamente |

### RF07 – Historial de préstamos con filtros

| Archivo | Qué cambió |
|---|---|
| [PrestamoDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/PrestamoDao.java) | `buscarHistorial(dni, libro, desde, hasta)`: JOIN de cuatro tablas (prestamo, prestatario, encargado y libro) con filtros opcionales. Trae todos los estados, también los anulados. El reporte de préstamos usa la misma consulta (`listarParaReporte`) |
| [PrestamoService.java](backend/src/main/java/com/alejandria/biblioteca/service/PrestamoService.java), [PrestamoController.java](backend/src/main/java/com/alejandria/biblioteca/controller/PrestamoController.java) | `GET /api/prestamos/historial?dni=&libro=&desde=&hasta=` (encargado y admin). "Hasta el 27/10" incluye todo el 27 |
| [service/RangoFechas.java](backend/src/main/java/com/alejandria/biblioteca/service/RangoFechas.java) (nuevo) | El rango de fechas de los filtros (lo usan el historial y los reportes). Rechaza "desde" posterior a "hasta" (400) |
| [components/historial-prestamos/](frontend/src/app/components/historial-prestamos/) (nuevo) | Pestaña **Historial** en los paneles del encargado y del admin: filtros por DNI, libro (título o ISBN) y fechas |
| "Mis Préstamos" (prestatario) | Filtros por libro y fechas, en pantalla: la consulta sigue siendo de una sola tabla |

### RF08 – Reportes por fechas

Los 8 reportes del RF08, en **Excel, PDF y CSV**, con rango de fechas. Ahora el **encargado** también puede descargarlos.

| Reporte | Qué trae |
|---|---|
| Préstamos | Todos los préstamos del periodo (como antes, ahora con fechas) |
| Devoluciones | Libros devueltos en el periodo, "A tiempo" o "Con retraso (N min)", y su estado físico |
| Reservas | Reservas del periodo con su estado y su puesto si están en la cola. Aclara que las eliminadas físicamente (RF17) ya no aparecen |
| Incidencias y sanciones | Cada incidencia con su sanción (tipo, monto, fechas). Las incidencias se registran con RF06 (pendiente): el reporte muestra las que estén en la BD |
| Bajas lógicas | Libros en `baja`, préstamos `anulado` y usuarios `inactivo`. La BD no guarda la fecha de baja de libros ni usuarios: el rango solo filtra los préstamos anulados |
| Stock por categoría | Títulos, ejemplares disponibles, títulos sin stock y en mantenimiento, con una fila de total. Es la foto de ahora (no usa fechas) |
| Indicadores de gestión | TAP, PDF, IPI y TIM del periodo. Sin datos suficientes dicen "Sin dato" |
| Tiempos de préstamo | Mínimo, promedio y máximo que estuvo el libro en sala (de la entrega a la devolución), por categoría y en total |

| Archivo | Qué cambió |
|---|---|
| [ReporteService.java](backend/src/main/java/com/alejandria/biblioteca/service/ReporteService.java) | Cada reporte se arma como una [TablaReporte](backend/src/main/java/com/alejandria/biblioteca/dto/reporte/TablaReporte.java) y la misma tabla se convierte con `generarExcel` (POI), `generarPdf` (OpenPDF) o `generarCsv` (Commons CSV). Reemplazan a `generarExcelPrestamos`, `generarPdfPrestamos` y `generarCsvPrestamos` |
| [ReporteController.java](backend/src/main/java/com/alejandria/biblioteca/controller/ReporteController.java) | `GET /api/reportes/{tipo}/{formato}?desde=&hasta=` (admin y encargado). Los enlaces viejos (`/prestamos/excel`...) siguen funcionando. Importar libros sigue siendo solo del admin |
| [IndicadoresGestion.java](backend/src/main/java/com/alejandria/biblioteca/service/IndicadoresGestion.java) | `calcular`: los 4 indicadores, antes dentro de `DashboardService`. Los usan el dashboard (mes actual) y el reporte (periodo elegido) |
| Consultas nuevas | `listarDevoluciones`, `listarIncidenciasConSancion`, `tiemposPorCategoria` (PrestamoDao), `listarParaReporte` (ReservaDao), `stockPorCategoria` y `findByEstadoLibroOrderByTitulo` (LibroDao), `findByEstadoOrderByApellidoAscNombreAsc` (UsuarioDao) |
| [components/reportes-descarga/](frontend/src/app/components/reportes-descarga/) (nuevo) | Elegir reporte, fechas (por defecto, del 1 del mes a hoy) y formato. Está en la pestaña Reportes del admin (junto con importar libros) y en una pestaña **Reportes** nueva del encargado |

### 🐞 Error encontrado: el BOM del CSV quedaba después del encabezado
El CSV escribe un BOM para que Excel lea bien las tildes, pero el `CSVPrinter` escribe el encabezado **apenas se crea**, así que el BOM quedaba detrás del encabezado y Excel podía mostrar mal las tildes. Se vio al probar en vivo (el BOM aparecía al inicio de la segunda línea). **Arreglo:** el BOM se escribe antes de crear el `CSVPrinter`. Prueba: `elCsvDePrestamosTieneEncabezadoYDatos` ahora revisa que el archivo empiece con el BOM.

### RF09 – El admin registra encargados

| Archivo | Qué cambió |
|---|---|
| [service/UsuarioService.java](backend/src/main/java/com/alejandria/biblioteca/service/UsuarioService.java) (nuevo) | `crearCuenta`: valida datos, regla de contraseña, que no se repita DNI ni correo, y guarda con BCrypt. La usan el registro del prestatario (`AuthService.registro`, que antes tenía todo esto adentro) y el registro de encargados. `registrarEncargado` (turno `mañana` o `tarde`) y `listarEncargados` |
| [controller/UsuarioController.java](backend/src/main/java/com/alejandria/biblioteca/controller/UsuarioController.java) (nuevo) | `GET` y `POST /api/usuarios/encargados`, solo admin |
| [UsuarioDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/UsuarioDao.java) | `registrarComoEncargado`, `listarEncargados` y `contarPerfiles` |
| [AuthService.java](backend/src/main/java/com/alejandria/biblioteca/service/AuthService.java) | **Perfil único:** si el usuario no está en ninguna tabla de perfil, o está en dos, el login responde 403 |
| [ValidadorContrasena.java](backend/src/main/java/com/alejandria/biblioteca/seguridad/ValidadorContrasena.java), [utils/regla-contrasena.ts](frontend/src/app/utils/regla-contrasena.ts) (nuevo) | La contraseña tampoco puede pasar de 72 bytes. La regla del frontend está en un solo archivo y la usan el registro y el formulario de encargados |
| [tabs/encargados/](frontend/src/app/pages/admin-panel/tabs/encargados/) (nuevo) | Pestaña **Encargados** del admin: formulario (con los ✓ / ✗ de la contraseña) y tabla de encargados |

### Pruebas: de 90 a 154 en el backend y de 8 a 16 en el frontend, todas pasan

| Clase de prueba | Qué prueba |
|---|---|
| `HorarioAtencionTest` (6) | Dentro y fuera del horario, la hora límite queda en las 20:00, hora de recojo, cierre de mañana |
| `PrestamoServiceTest` (+7) | Préstamo a las 10:00 → 13:00; a las 18:30 → 20:00 (no 21:30); a las 21:00 → 409; ampliación hasta las 20:00; no se amplía si ya termina a las 20:00; historial con filtros y fechas al revés. Ahora usa un **reloj fijo**: las pruebas dan lo mismo aunque se corran de noche |
| `ColaEsperaServiceTest` (4), `ReservaColaEsperaTest` (8) | El primero recibe el ejemplar y los demás avanzan; sin cola el ejemplar vuelve al stock; sin stock se entra a la cola; no se reserva dos veces; fecha obligatoria con stock; recojo en horario; salir de la cola no toca el stock |
| `ColaEsperaBdTest` (1, BD real) | Flujo completo con 3 prestatarios: reservar, cola, cancelar, avanzar y volver al stock. Necesita la migración 03 |
| `LibroServiceTest` (+3) | No se da de baja con cola; el ejemplar devuelto es para la cola; el admin agrega ejemplares y primero se reparten a la cola |
| `LibroDaoTest` (5, BD real) | Búsqueda por título, ISBN con y sin guiones, autor y categoría, sin bajas ni repetidos |
| `PrestamoDaoTest` (+2, BD real) | Historial por DNI, libro y fechas; consultas de devoluciones, incidencias y tiempos |
| `ReporteServiceTest` (+8) | Rango de días completos; fechas al revés, tipo y formato inválidos; puntualidad; puesto en la cola; bajas lógicas; total del stock; "Sin dato"; tiempos con promedio ponderado; BOM del CSV |
| `ReporteBdTest` (11, BD real) | Los 8 reportes con y sin fechas y los 3 formatos |
| `UsuarioServiceTest` (4), `UsuarioBdTest` (1, BD real), `AuthServicePerfilTest` (3) | Registro del encargado (BCrypt, turno, correo repetido, contraseña débil); queda en la tabla `encargado` con un solo perfil; login con 0, 1 o 2 perfiles |
| `ValidadorContrasenaTest` (+1) | 64 caracteres con ñ que pasan los 72 bytes |
| Frontend: `estado-libro.spec.ts` (5), `regla-contrasena.spec.ts` (3) | Nombres del estado y búsqueda; regla de contraseña en bytes |

Las pruebas con BD real se corrieron contra una copia local de PostgreSQL 16 creada con `schema_postgresql.sql`, las 3 migraciones y `datos_demo.sql` (con la BD en hora GMT y Java en hora de Lima, igual que con Neon). **Conviene correrlas también contra Neon después de ejecutar la migración 03.** *(Hecho el 27/10: 158 pruebas pasan contra Neon, ver "Migración 03 en Neon".)*

### Prueba en vivo (27/10, BD local, a las 18:20)
Por la API, con las mismas peticiones de la web: el admin registra una encargada → 201 y ella entra con rol ENCARGADO · el encargado intenta registrar encargados → 403 · turno "noche" → 400 · contraseña de 64 caracteres y 124 bytes → 400 · búsqueda `978-0307474728` → *Cien Años de Soledad* · recojo a las 21:00 → 400 · reserva con stock → `pendiente` · otra prestataria sin stock → `en_espera`, puesto 1 · entrar dos veces → 409 · el primero cancela → la reserva de la cola pasa a `pendiente` con recojo hasta el 28/10 20:00 y el stock sigue en 0 · el préstamo de las 18:21 queda con hora límite **20:00** · ampliarlo → 409 "ya termina a la hora de cierre" · historial por DNI, libro y fechas → correcto; fechas al revés → 400; el prestatario → 403 · los 8 reportes en los 3 formatos → 200 para el encargado; tipo inválido → 400; el prestatario → 403.

En el navegador (Chrome sin ventana, con los 3 perfiles) se recorrieron las mismas pantallas sin errores de consola. Las portadas no cargaron porque ese entorno no tenía acceso a Open Library; en la PC del equipo sí cargan.

### Qué cambiar en el informe
- **Tabla 2 y fichas de RF01, RF03, RF04, RF05, RF07, RF08, RF09 y RF16:** quitar "pendiente", "entrega final" y "no se acredita en este avance" donde ya se cumple. RF08: el encargado ya tiene acceso.
- **Pendientes para la entrega final (3.5):** quedan RF06 (incidencias y sanciones), RF12, RF13 y RF15. Sacar de la lista la cola de espera, los reportes, la creación de personal y las validaciones de horario, perfil único y bytes.
- **Diccionario de datos:** `estado_reserva` acepta `en_espera`; `posicion_cola` es el puesto en la cola de espera; `fecha_recojo_limite` es `NULL` mientras la reserva está en la cola; `fecha_devolucion_prevista` ya no dice "validación automática del cierre pendiente".
- **Librerías (2.x):** los métodos ahora son `generarExcel`, `generarPdf` y `generarCsv` de `ReporteService` (antes `generarExcelPrestamos`, `generarPdfPrestamos` y `generarCsvPrestamos`) y generan los 8 reportes.
- **Pantallas (3.5):** nuevas pestañas Historial, Encargados y Reportes del encargado; botón "Unirme a la cola"; estado y stock en el catálogo. Las capturas están en `docs/capturas/` (ver la tabla de abajo).
- **Pruebas:** 158 del backend y 16 del frontend (154 con esta sección y 4 más con la corrección del stock 0, abajo).

El detalle de cada cambio del informe (qué dice la V8 y qué debe decir, el Gantt, la Tabla 34, la Tabla 52 y el texto del RF01) está en la **sección 7 de `PLAN_INFORME.md`**.

---

## Corrección (27/10): libro nuevo con stock 0 quedaba "prestado" ✅

Lo observó un integrante: en `LibroService.crear`, un libro registrado con stock 0 quedaba con estado `prestado`. ¿Prestado a quién? No había ningún préstamo. Lo mismo pasaba al editar un libro y bajarle el stock a 0.

**Qué dice el informe (RF03):** "Con unidades se muestra Disponible; sin ellas, el estado agregado depende del movimiento que agotó el stock". Es decir, un libro sin ejemplares está `prestado`, `reservado` o en `mantenimiento` **porque algo se llevó el último ejemplar**. Un libro nuevo no tuvo ningún movimiento, así que no puede quedar sin ejemplares.

**Por qué no "agotado":** la BD (`chk_libro_estado`) y el RF03 solo tienen los estados disponible, prestado, reservado y mantenimiento (más `baja`). Agregar otro estado obligaba a cambiar la BD, el diccionario de datos y el RF03.

| Antes | Ahora |
|---|---|
| Registrar con stock 0 → `prestado` | Registrar con stock 0 → **400** "Un libro nuevo debe tener al menos 1 ejemplar". Siempre entra `disponible` |
| Editar un libro `disponible` y bajarle el stock a 0 → `prestado` | → **400**: el stock solo llega a 0 al prestar, reservar o devolver dañado |
| Editar un libro sin stock (sus ejemplares están prestados) | Igual que antes: se puede editar y sigue `prestado` |

| Archivo | Qué cambió |
|---|---|
| [LibroService.java](backend/src/main/java/com/alejandria/biblioteca/service/LibroService.java) | `crear` exige stock ≥ 1 y siempre deja `disponible`; `actualizar` no deja bajar el stock a 0 y ya no pone `prestado` a mano |
| [libros-tab](frontend/src/app/pages/admin-panel/tabs/libros/) | Al registrar, el stock mínimo es 1 y lo indica debajo del campo |

La importación por CSV usa `crear`, así que una fila con stock 0 ahora sale como error de esa fila.

**Pruebas (primero la prueba, después el arreglo):** 4 nuevas en `LibroServiceTest`. `unLibroNuevoNoSePuedeRegistrarConStock0` y `alEditarNoSeBajaElStockA0SinUnPrestamoReservaODano` fallaron antes del cambio (el sistema aceptaba el 0) y después pasaron. Total: **158 del backend y 16 del frontend**, todas pasan.

**Para el informe:** quitar las frases sobre el "valor técnico prestado con stock 0" (criterio de aceptación del RF03 y el párrafo "Adicionar y actualizar" de 2.1.4): ahora un libro nuevo siempre entra disponible con al menos 1 ejemplar.

---

## Migración 03 en Neon (27/10) ✅

Al correr `./mvnw test` contra Neon desde la PC del equipo, pasaron **157 de 158**. Falló `ColaEsperaBdTest`: Neon rechazó la reserva con `en_espera` (`violates check constraint "chk_reserva_estado"`), porque la migración 03 solo se había ejecutado en la BD local de prueba. La prueba se deshizo sola: no dejó datos.

Se ejecutó `database/migraciones/migracion_03_reserva_cola.sql` en Neon (con las credenciales del `backend/.env`, en una transacción):

| | `chk_reserva_estado` en Neon |
|---|---|
| Antes | `pendiente`, `atendida`, `cancelada`, `vencida` |
| Después | `pendiente`, **`en_espera`**, `atendida`, `cancelada`, `vencida` |

La migración solo cambia la restricción: no toca ninguna fila. Después se volvió a correr `./mvnw test` contra Neon: **158 pruebas, todas pasan**.

---

## Datos de la demo (27/10) ✅

Con la base casi vacía, el dashboard, el historial, las reservas y los reportes no mostraban nada. Se agregó la sección 4 de [database/datos_demo.sql](database/datos_demo.sql) ("Movimientos de ejemplo") y **se ejecutó en Neon el 27/10**. Al principio estaba en un archivo aparte (`datos_demo_movimientos.sql`); se unió a `datos_demo.sql` para tener un solo archivo de datos. Se volvió a ejecutar el archivo completo en Neon y no duplicó nada. Las personas son ficticias. Las fechas se calculan desde el día en que se ejecuta (hora de Lima), así que el mes actual y los últimos 7 días tienen datos. Se puede ejecutar varias veces: la segunda vez no hace nada (comprobado).

| Qué | Cuántos | Detalle |
|---|---|---|
| Encargados nuevos | 2 | Miguel Torres (mañana) y Rosa Quispe (tarde). Con Carlos son 3 |
| Prestatarios nuevos | 7 | Lucía, Diego, Valeria, Andrés, Camila, Sebastián y José Luis (`inactivo`: baja lógica). Juan (`alumno@`) también tiene historial |
| Préstamos | 28 | 24 devueltos (2 ampliados, 1 dañado, 1 con retraso), 2 anulados y 2 sin devolver de hoy (salen **vencidos**, en rojo) |
| Reservas | 11 | 3 pendientes de recojo para mañana, 2 en la **cola de espera** de *Cien Años de Soledad*, 2 atendidas, 2 canceladas y 2 vencidas |
| Incidencias y sanciones | 2 | *Cosmos* devuelto dañado → multa de S/ 25.00 (cumplida). *El túnel* con 40 min de retraso → **suspensión activa** de Valeria por 4 días más |

Cómo quedan los libros: *Cosmos* en `mantenimiento` (su único ejemplar volvió dañado), *Rayuela* `prestado`, *Cien Años de Soledad* y *Design Patterns* `reservado`. El stock de cada libro se ajustó igual que lo haría el sistema.

- **Contraseña:** todas las cuentas nuevas usan la **misma contraseña de prueba** que `admin@alejandria.edu.pe` (el script copia su hash; la contraseña no está en el repositorio).
- **Indicadores del mes:** PDF = 1 retraso de 26 préstamos = **3.8 %** (cumple la meta ≤ 5 %). TIM = 1 daño de 26 = **3.8 %** (no cumple ≤ 1 %).
- **Para la demo:**
  - Valeria (`valeria.flores@…`) tiene una sanción activa: prestarle un libro da *"El prestatario tiene una sanción activa"*. Sirve para mostrar esa regla.
  - Los 2 préstamos vencidos se pueden devolver en vivo: el sistema avisa que se devolvieron con retraso.
  - Si alguien cancela la reserva pendiente de *Cien Años de Soledad* (la de Sebastián), el ejemplar pasa a Camila, primera de la cola.
- La cuenta de **Gerardo Guevara** (registrada desde la web) no se tocó.
- **Pruebas:** después de cargar los datos se volvió a correr `./mvnw test` contra Neon.
- **D11 cambió:** antes la idea era crear los préstamos y prestatarios en vivo durante la demo. Ahora ya hay datos; igual se pueden crear más en vivo.

---

## Migración 04 (27/10): Neon igual al script ✅

Se comparó Neon con `schema_postgresql.sql` tabla por tabla (columnas, restricciones e índices). Todo coincidía salvo **3 llaves foráneas de más** que no están en ningún script: las creó Hibernate solo, cuando estaba en modo `update` (antes de D7, 21/10).

| Llave que se quitó | Qué hacía | La que queda (del script) |
|---|---|---|
| `prestamo.fk8s1j7k9hshgq64d77enp1xrh5` | `id_encargado` → `usuario` | `fk_prestamo_encargado`: → `encargado` |
| `prestamo.fkmmgblj7y7aqgmmc5jdxqo0a5h` | `id_prestatario` → `usuario` | `fk_prestamo_prestatario`: → `prestatario` |
| `reserva.fklbed902g8psh7xfx0y84o2l4f` | `id_prestatario` → `usuario` | `fk_reserva_prestatario`: → `prestatario` |

Las quitadas repetían lo que ya controlan las del script, que son más estrictas (apuntan al perfil, no solo al usuario). [database/migraciones/migracion_04_quitar_fk_hibernate.sql](database/migraciones/migracion_04_quitar_fk_hibernate.sql) busca las llaves de `prestamo` y `reserva` que apuntan a `usuario` y las borra, sin depender de sus nombres (en otra base Hibernate les habría puesto otros). No toca ninguna fila.

**Ejecutada en Neon el 27/10** (dos veces: la segunda no hizo nada). Ahora Neon y `schema_postgresql.sql` coinciden. El script no cambia, porque nunca tuvo esas llaves. Después se corrió `./mvnw test` contra Neon.

---

## Carpeta de migraciones (27/10) ✅

Las 4 migraciones se movieron de `database/` a **`database/migraciones/`** (con `git mv`, así git sabe que son los mismos archivos). En `database/` quedan solo los archivos para crear la base: `schema_postgresql.sql` (que ya incluye todos los cambios) y `datos_demo.sql`, más el CSV de ejemplo.

**Para qué sirven las migraciones:** `schema_postgresql.sql` empieza con `DROP TABLE`, así que ejecutarlo en Neon borraría todos los datos. Cada migración aplica a Neon un solo cambio sin borrar nada. Las 4 ya están ejecutadas en Neon; una base nueva no las necesita.

Si el profe pregunta: *"El schema crea la base completa. Las migraciones son los cambios que aplicamos a Neon sin borrar los datos que ya tenía."*

También se borraron `docs/modelofisico.sql` y `docs/modelofisico_postgresql.sql`: eran el diseño inicial del Avance 2 y ya no coincidían con la base real (la que manda es `schema_postgresql.sql`). Siguen en el historial de git.

**README (27/10):** nueva estructura de `database/` y `docs/`, sección "Cuentas y datos de la demo" (sin la contraseña), endpoints revisados contra los controllers (faltaban categorías, autores, `GET /{id}` y que el admin también anula préstamos), Vitest en librerías y la variable `APP_HORARIO_CIERRE` para probar de noche sin cambiar `application.properties`.

---

## Revisión del código contra la documentación (27/10) ✅

Se comparó el código con el README, CLAUDE.md y la bitácora: versiones, permisos de cada endpoint, reglas del negocio, rutas, pruebas y datos de la demo. Casi todo coincidía. Lo que no:

### 🐞 La "hora de Lima" dependía de la PC
La bitácora y los comentarios `hora de lima` dicen que Java manda la hora de Lima, pero el backend no fijaba ninguna zona: usaba la de la PC (`Clock.systemDefaultZone()`). En la PC del equipo funciona porque está en Perú, pero en un servidor en GMT el horario de 08:00 a 20:00, los vencimientos y las sanciones se correrían 5 horas.

| Archivo | Qué cambió |
|---|---|
| [BibliotecaApplication.java](backend/src/main/java/com/alejandria/biblioteca/BibliotecaApplication.java) | `fijarZonaHoraria()`: antes de arrancar Spring pone la zona `America/Lima` para todo el backend (`TimeZone` es de Java, no es una librería nueva). En una PC de Perú no cambia nada |
| [ZonaHorariaTest.java](backend/src/test/java/com/alejandria/biblioteca/ZonaHorariaTest.java) (nuevo, 2 pruebas) | Con la PC en GMT, después de `fijarZonaHoraria` la zona es Lima; y las 01:00 GMT del 28/10 son las 20:00 del 27/10 en Lima. Al terminar devuelve la zona de la PC para no afectar a las demás pruebas |

**Primero la prueba:** `ZonaHorariaTest` no compilaba antes del cambio (el método no existía) y después pasó. Total: **160 pruebas del backend**, todas pasan contra Neon.

### Permisos que no estaban documentados (no se cambió el código)
- El **encargado** puede registrar y cancelar reservas a nombre de un prestatario (`POST /api/reservas`, `PUT /api/reservas/{id}/cancelar`; el comentario de `ReservaService` dice "en ventanilla"), pero su panel no tiene botón: solo por la API.
- El **administrador** puede anular préstamos (`DELETE /api/prestamos/{id}`), pero el botón "Anular" solo está en el panel del encargado.

Se documentaron en el README (perfiles y endpoints) y quedaron como pendiente del informe (I65 en `PLAN_INFORME.md`). Si el equipo decide quitarlos, basta con sacar el rol de `@RolesPermitidos`.

### Detalle menor (no se cambió)
`DashboardService`, `MonitoreoService` y `PrestatarioService` toman la hora con `LocalDateTime.now()` en vez de `horario.ahora()`. Ahora todos usan la hora de Lima, así que no hay error; solo que las pruebas no pueden fijarles la hora.

---

## Limpieza de librerías (02/11) ✅

El equipo preguntó si había código hecho a mano que una librería ya resuelve. Había cinco casos y se cambiaron todos. **El sistema hace lo mismo**: mismos mensajes, mismos códigos (401, 403, 400) y mismas pantallas; solo cambia el diseño de los paneles. La explicación de cada librería para el informe y la sustentación está en [docs/LIBRERIAS.md](docs/LIBRERIAS.md).

### 1. Bean Validation: las reglas de los datos como anotaciones
| Archivo | Qué cambió |
|---|---|
| [pom.xml](backend/pom.xml) | `spring-boot-starter-validation` (Hibernate Validator 9.1.3) |
| DTOs: [RegistroDTO](backend/src/main/java/com/alejandria/biblioteca/dto/auth/RegistroDTO.java), [RegistroEncargadoDTO](backend/src/main/java/com/alejandria/biblioteca/dto/usuario/RegistroEncargadoDTO.java), [LoginDTO](backend/src/main/java/com/alejandria/biblioteca/dto/auth/LoginDTO.java), [LibroFormDTO](backend/src/main/java/com/alejandria/biblioteca/dto/libro/LibroFormDTO.java), [RegistroPrestamoDTO](backend/src/main/java/com/alejandria/biblioteca/dto/prestamo/RegistroPrestamoDTO.java), [DevolucionDTO](backend/src/main/java/com/alejandria/biblioteca/dto/prestamo/DevolucionDTO.java), [ReservaDTO](backend/src/main/java/com/alejandria/biblioteca/dto/reserva/ReservaDTO.java) | `@NotBlank`, `@NotNull`, `@Size`, `@Pattern`, `@Min`, `@Max`, con los **mismos mensajes** que antes |
| Controllers (Auth, Libro, Prestamo, Reserva, Usuario) | `@Valid` delante de cada `@RequestBody` |
| [ManejadorErrores](backend/src/main/java/com/alejandria/biblioteca/exception/ManejadorErrores.java) | `MethodArgumentNotValidException` → **400** con el mensaje de la anotación |
| `ValidadorUsuario.java` | **Borrado** (sus reglas están ahora en los DTOs) |
| AuthService, UsuarioService, LibroService, PrestamoService, ReservaService | Se quitaron los `if (x == null) throw ...` y el método `LibroService.validar` |
| [ReporteService](backend/src/main/java/com/alejandria/biblioteca/service/ReporteService.java) | La importación CSV no pasa por un controller: revisa cada fila con el mismo `Validator` |

Se quedaron en los services las reglas que necesitan la BD o la hora (ISBN repetido, stock 0 al editar, fecha de recojo, sanciones), el turno y la regla de la contraseña.

### 2. `record` en los DTOs y Lombok en las entidades
- 11 DTOs con getters y setters escritos a mano pasaron a **`record`** (de Java, no es librería): de 325 a 201 líneas. El JSON es el mismo, así que el frontend no cambió. En `PrestamoDao`, el JOIN de préstamos activos ahora junta nombre y apellido con `CONCAT` (el `record` recibe el nombre completo).
- Las 6 entidades usan **Lombok** (`@Getter @Setter @NoArgsConstructor`): de 373 a 286 líneas. Lombok 1.18.46 trabaja al compilar; en el `pom.xml` está como procesador de anotaciones y **no entra en el `.jar`** (se comprobó: 0 archivos de Lombok dentro). Con Java 26 muestra un aviso de `sun.misc.Unsafe` al compilar: es de Lombok y no afecta.

### 3. Spring Security en lugar del interceptor
| Archivo | Qué cambió |
|---|---|
| [pom.xml](backend/pom.xml) | `spring-boot-starter-security` (Spring Security 7.1.1) en lugar de `spring-security-crypto` (BCrypt sigue igual: viene dentro) |
| [SeguridadConfig.java](backend/src/main/java/com/alejandria/biblioteca/seguridad/SeguridadConfig.java) (nuevo) | Activa `@RolesAllowed`, pone el filtro del token, CORS solo para `localhost:4200`, sin CSRF, sin sesión de Spring y sin su pantalla de login |
| [FiltroToken.java](backend/src/main/java/com/alejandria/biblioteca/seguridad/FiltroToken.java) (nuevo) | Lee el `Bearer`, pregunta a `SesionService` (el token sigue siendo nuestro) y le dice a Spring Security el usuario y su perfil (`ROLE_...`) |
| Controllers | `@RolesPermitidos` → `@RolesAllowed`; `@RequestAttribute(...) Sesion` → `@AuthenticationPrincipal Sesion` |
| [ManejadorErrores](backend/src/main/java/com/alejandria/biblioteca/exception/ManejadorErrores.java) | `AccessDeniedException` → **401** sin sesión o **403** sin permiso, con los mismos mensajes de antes |
| [application.properties](backend/src/main/resources/application.properties) | Se apaga el usuario de prueba que crea Spring (`UserDetailsServiceAutoConfiguration`): los usuarios están en la BD |
| `AutorizacionInterceptor`, `RolesPermitidos`, `WebConfig` | **Borrados** |

Una diferencia pequeña: antes la sesión se renovaba solo al llamar a un endpoint protegido; ahora también al llamar a uno público (el catálogo) con el token. Es más fiel a "15 minutos **sin actividad**".

### 4. Bootstrap en los paneles completos
- Antes Bootstrap solo se usaba en el dashboard. Ahora **todas las pestañas** del admin y del encargado (y los componentes `historial-prestamos` y `reportes-descarga`) usan sus clases: `card`, `nav-tabs`, `form-control`, `form-select`, `btn-primary`, `table`, `alert`, `modal`. El modal de devolución es el de Bootstrap (lo abre Angular con `d-block`, sin el JavaScript de Bootstrap).
- [styles/bootstrap-paneles.less](frontend/src/styles/bootstrap-paneles.less) (antes `bootstrap-dashboard.less`): todo Bootstrap queda dentro de `.con-bootstrap` y cambia el azul por el marrón del sistema. **El inicio, el login, el registro y el catálogo no cambian** (se comprobó con una captura del inicio).
- [styles/panel.less](frontend/src/styles/panel.less): de 337 a 51 líneas. Quedan el fondo de la página, el fondo del modal y los colores de cada estado (`activo`, `vencido`, `en_espera`...), que Bootstrap no conoce.

### 5. El JSON del 401/403 armado a mano
`AutorizacionInterceptor` escribía `"{\"mensaje\":\"" + mensaje + "\"}"`. Se fue con el interceptor: ahora lo responde el `ManejadorErrores` como todos los errores.

### Pruebas: de 160 a 179 en el backend, todas pasan contra Neon
- **Primero la prueba:** [SeguridadEndpointsTest](backend/src/test/java/com/alejandria/biblioteca/seguridad/SeguridadEndpointsTest.java) (11, con MockMvc: sin token → 401, token inventado → 401, prestatario → 403, `@RolesAllowed` en la clase, prestatario viendo los préstamos de otro → 403, catálogo público, CORS para el front y rechazo de otra página, DNI mal escrito → 400, préstamo vacío → 400) y [ValidacionDtoTest](backend/src/test/java/com/alejandria/biblioteca/dto/ValidacionDtoTest.java) (22, los mismos casos de `ValidadorUsuarioTest` más libro y devolución). No compilaban antes del cambio. Al primer intento fallaron 2 de CORS (`cors(Customizer.withDefaults())` busca un bean llamado exactamente `corsConfigurationSource`); se arregló pasando la configuración de forma explícita.
- Se borró `ValidadorUsuarioTest` (14) junto con la clase. Las demás pruebas solo cambiaron `new X()` + setters por el constructor del `record`.
- Frontend: 16 pruebas, todas pasan. `ng build` compila (el aviso de `@charset` es el mismo de antes).

### Prueba en vivo (02/11)
- Con el `.jar`: arranca sin el aviso de la contraseña generada de Spring; `GET /api/prestamos/activos` sin token → 401; `GET /api/libros` → 200; login vacío → 400 "Datos incompletos"; login malo → 401; registro con DNI de 2 dígitos → 400 "El DNI debe tener 8 dígitos"; preflight CORS desde `localhost:4200` → 200; `http://localhost:8081/actuator/health` → UP.
- Paneles: capturas con Chrome sin ventana y el backend apagado (solo para ver el diseño): Libros, Encargados (requisitos de la contraseña en vivo), Reportes, Historial, Registrar préstamo y Préstamos activos.
- **Con los datos de la demo (02/11, 18:45):** el backend desde el `.jar` contra Neon y el front con `ng serve`. Se entró por la pantalla de login como admin, encargado y prestatario (Juan) y se recorrieron todas las pestañas. Todo carga: tablas con filas, colores de los estados, la fila roja del préstamo vencido con el aviso arriba, el modal de devolución con "Dañado" y su aviso (se canceló: **no se modificó ningún dato**), la cola de espera y el catálogo con portadas. Las capturas reemplazaron a las del diseño anterior en `docs/capturas/` (17 archivos; las viejas siguen en el historial de git).
- **Observación (no es de este cambio):** `GET /api/libros` tarda unos **4 segundos** contra Neon, porque `LibroDTO.desde` lee los autores de cada libro con una consulta aparte (N+1). Con la pestaña Libros recién abierta se ve "No hay libros registrados" hasta que llega la respuesta. **Se arregló el mismo día:** ver "D15" abajo.

---

## D15 (02/11): la lista de libros tardaba 4 segundos ✅

**El problema (N+1):** `GET /api/libros` traía los 25 libros con una consulta y después Hibernate pedía los autores **de cada libro** con otra consulta (la lista de autores es `LAZY`). Eran 26 viajes a Neon, unos 4 segundos. Mientras tanto, la pestaña Libros del admin decía "No hay libros registrados", y en la demo eso parece un error.

| Archivo | Qué cambió |
|---|---|
| [LibroDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/LibroDao.java) | `@EntityGraph(attributePaths = {"categoria", "autores"})` en `findByEstadoLibroNotOrderByTitulo` (la lista) y en `buscarEnCatalogo` (la búsqueda): Spring Data trae libros, categoría y autores en **una sola consulta** con JOIN. No se escribió SQL nuevo |
| [libros-tab](frontend/src/app/pages/admin-panel/tabs/libros/) | Señal `cargando`: mientras llega la respuesta dice "Cargando...", como las demás pestañas |

**Resultado (medido con el `.jar` contra Neon):** de unos **4 s a 0,2 s**. La respuesta es idéntica (los mismos 7386 bytes y los 25 libros); un libro con varios autores (Design Patterns, 4) sigue saliendo una sola vez.

**Primero la prueba:**
- [LibroDaoTest](backend/src/test/java/com/alejandria/biblioteca/dao/LibroDaoTest.java): `elCatalogoTraeLosAutoresEnLaMismaConsulta` y `laBusquedaTambienTraeLosAutoresEnLaMismaConsulta` revisan con `Hibernate.isInitialized` que los autores ya vienen cargados (y que ningún libro sale repetido). Fallaron antes del cambio y después pasaron.
- [libros-tab.component.spec.ts](frontend/src/app/pages/admin-panel/tabs/libros/libros-tab.component.spec.ts) (Vitest, 2): mientras espera dice "Cargando..." y no "No hay libros registrados"; si la lista llega vacía, sí lo dice. La primera falló antes del cambio.
- Total: **181 del backend y 18 del frontend**, todas pasan.

---

## RF06 (02/11): incidencias y sanciones ✅

El encargado registra una **incidencia** de un préstamo (retraso, daño o pérdida) con su **sanción** (advertencia, suspensión o multa), registra el pago de las multas y puede cancelar una sanción registrada por error. Las tablas `incidencia` y `sancion` ya existían: **no se cambió la BD**.

| Incidencia | Cuándo se puede | Qué hace |
|---|---|---|
| Retraso | El préstamo pasó su hora límite (devuelto tarde o todavía fuera) | Solo se registra |
| Daño | El préstamo ya se devolvió | Solo se registra (el estado físico ya se marcó en la devolución) |
| Pérdida | El préstamo sigue en curso | Cierra el préstamo como **devolución dañada**: el ejemplar no vuelve al stock |

| Sanción | Estado al registrarla | Bloquea | Cómo termina |
|---|---|---|---|
| Advertencia | `cumplida` | No (informativa) | — |
| Suspensión (1 a 30 días) | `activa`; el usuario pasa a `suspendido` y `tiempos_suspendido` + 1 | Sí | Sola, a las 20:00 del último día: queda `cumplida` y el usuario vuelve a `activo` si no le queda otra suspensión |
| Multa (con monto) | `activa`, sin fecha de fin | Sí | Botón "Registrar pago": `cumplida` con la fecha del pago |

Cancelar una sanción activa la deja `cancelada` (con la fecha de hoy como fin) y devuelve el servicio igual que al cumplirla. Al cumplirse o cancelarse, la incidencia pasa a `resuelta`.

| Archivo | Qué es |
|---|---|
| [entity/Incidencia.java](backend/src/main/java/com/alejandria/biblioteca/entity/Incidencia.java), [entity/Sancion.java](backend/src/main/java/com/alejandria/biblioteca/entity/Sancion.java) (nuevos) | Entidades de las tablas `incidencia` y `sancion` (con Lombok) |
| [dao/IncidenciaDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/IncidenciaDao.java), [dao/SancionDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/SancionDao.java) (nuevos) | La lista con JOIN (incidencia + préstamo + usuario + libro, LEFT JOIN sanción), las suspensiones terminadas y si le queda una suspensión activa |
| [service/IncidenciaService.java](backend/src/main/java/com/alejandria/biblioteca/service/IncidenciaService.java) (nuevo) | Las reglas de las dos tablas de arriba |
| [service/PrestatarioService.java](backend/src/main/java/com/alejandria/biblioteca/service/PrestatarioService.java) | `cerrarSuspensionesTerminadas` y `restablecer`. `validarHabilitado` cierra primero las suspensiones vencidas (antes, un prestatario suspendido se quedaba `suspendido` para siempre) |
| [dao/PrestamoDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/PrestamoDao.java) | `tieneSancionActiva` ya no cuenta las advertencias |
| [dao/UsuarioDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/UsuarioDao.java) | `sumarSuspension`: `tiempos_suspendido` + 1 |
| [controller/IncidenciaController.java](backend/src/main/java/com/alejandria/biblioteca/controller/IncidenciaController.java) (nuevo) | `GET` y `POST /api/incidencias`, `PUT /sanciones/{id}/pago`, `PUT /sanciones/{id}/cancelar`. Solo el encargado (`@RolesAllowed`) |
| [dto/incidencia/](backend/src/main/java/com/alejandria/biblioteca/dto/incidencia/) (nuevo) | `RegistroIncidenciaDTO` (con Bean Validation: tipos, días 1 a 30, monto > 0 con 2 decimales) e `IncidenciaDTO` |
| [incidencias-tab](frontend/src/app/pages/encargado-panel/tabs/incidencias/) (nueva pestaña del encargado) | Busca los préstamos por DNI, solo ofrece las incidencias que corresponden, pide la sanción y muestra la tabla con "Registrar pago" y "Cancelar". Antes de una pérdida pide confirmación |
| [utils/sancion.ts](frontend/src/app/utils/sancion.ts) (nuevo) | `incidenciasPosibles` (las mismas reglas del backend, sin las ya registradas) y `textoSancion` ("Suspensión hasta el 10/11 20:00", "Multa de S/ 25.00 (pendiente de pago)") |
| [services/incidencia.service.ts](frontend/src/app/services/incidencia.service.ts) (nuevo) | Las llamadas a `/api/incidencias` |

**Pruebas (primero la prueba, después el código):** no compilaban hasta que existió el código.
- [IncidenciaServiceTest](backend/src/test/java/com/alejandria/biblioteca/service/IncidenciaServiceTest.java) (16): las 3 sanciones, días y monto obligatorios, qué incidencia corresponde a cada préstamo, la pérdida cierra el préstamo, no se repite, pago y cancelación.
- [PrestatarioServiceTest](backend/src/test/java/com/alejandria/biblioteca/service/PrestatarioServiceTest.java) (3): la suspensión que terminó se cumple y el prestatario vuelve a `activo`; con otra suspensión sigue `suspendido`; antes de validar se cierran las vencidas.
- [IncidenciaBdTest](backend/src/test/java/com/alejandria/biblioteca/service/IncidenciaBdTest.java) (3, contra Neon, se deshacen): la suspensión bloquea y al cancelarla se recupera el servicio; la advertencia no bloquea y la multa bloquea hasta el pago; la pérdida cierra el préstamo y el último ejemplar pasa a `mantenimiento`.
- `SeguridadEndpointsTest` (+2): el admin y el prestatario no entran a `/api/incidencias` (403); un tipo inventado da 400.
- Frontend: [sancion.spec.ts](frontend/src/app/utils/sancion.spec.ts) (6).
- **Prueba vieja que se ajustó:** `PrestamoDaoTest.unaSancionQueTerminaHoySigueActivaTodoElDia` (B2) usaba una advertencia como sanción que bloquea. Con la regla del informe la advertencia ya no bloquea, así que ahora usa una suspensión (lo que quería probar era la hora, no el tipo).
- Total: **205 del backend y 24 del frontend**, todas pasan.

**Prueba en vivo (02/11, 20:13, Neon):** como encargado se abrió la pestaña Incidencias y se llenó el formulario **sin enviarlo**. La suspensión de Valeria de los datos de la demo había vencido el 31/10, así que el sistema la cerró ("Sanción #30 cumplida: terminó la suspensión") y Valeria volvió a `activo`. Con el código anterior se habría quedado `suspendido` para siempre. Al buscar su DNI salen sus 3 préstamos devueltos; para *El túnel*, que ya tiene la incidencia por retraso, solo ofrece "daño".

**Para la demo:** ya no hay una sanción activa en los datos. Registren en vivo una suspensión o una multa desde la pestaña Incidencias y después intenten prestarle a esa persona: el sistema responde "El prestatario está suspendido" o "tiene una sanción activa".

---

## Revisión antes del commit (02/11) ✅

**Avisos de "Problems" de VS Code (7, ninguno era un error de compilación):**

| Aviso | Qué se hizo |
|---|---|
| `pom.xml`: hay un parche nuevo de Spring Boot (4.1.2) | Se subió de 4.1.1 a **4.1.2** (los parches corrigen errores y fallas de seguridad). Las pruebas se volvieron a correr |
| `pom.xml`: "Project configuration is not up-to-date" y "build file has been changed" | Es VS Code pidiendo recargar el proyecto porque cambió el `pom.xml`: clic derecho en `pom.xml` → **Reload Projects** (o `Shift+Alt+U`). No es del código |
| `application.properties`: `app.sesion.inactividad-minutos`, `app.horario.apertura` y `app.horario.cierre` son "unknown property" | Son propiedades nuestras: se declararon en [additional-spring-configuration-metadata.json](backend/src/main/resources/META-INF/additional-spring-configuration-metadata.json) (tipo, valor por defecto y para qué sirven) |
| `UsuarioController`: todas sus rutas empiezan con `/encargados` | `@RequestMapping("/api/usuarios/encargados")` en la clase; las rutas no cambiaron |

**Nueva regla del equipo (en `CLAUDE.md`):** es preferible importar una librería ya hecha y **segura** que crear el código desde cero.

**Revisión de librerías (otra vez):** lo grande ya está cambiado (ver "Limpieza de librerías"). Quedan tres cosas chicas que se pueden resolver con librerías **que ya están en el proyecto** (no hace falta instalar nada). Están anotadas como L3 en `PLAN_CODIGO.md`:

| Hecho a mano | Se puede cambiar por | Dónde |
|---|---|---|
| Fechas armadas con `padStart` y `toLocaleTimeString` (5 lugares) | `formatDate` de `@angular/common` (ya viene con Angular) | `utils/sancion.ts`, `reportes-descarga`, `user-catalog`, `activos-tab`, `registrar-tab` |
| Sesiones en un `ConcurrentHashMap` con vencimiento a mano | Caché de **Guava** con `expireAfterAccess(15 min)`, como `LimitadorIntentosLogin` | `SesionService` |
| `texto == null \|\| texto.isBlank() ? null : texto.trim()` (3 lugares) | `StringUtils.hasText` de Spring | `IncidenciaService`, `LibroService`, `PrestamoService` |

No se encontró nada más que convenga reemplazar: los reportes ya usan POI, OpenPDF y Commons CSV; el monitoreo, Actuator y Micrometer; el bloqueo de login, Guava; la seguridad, Spring Security; las validaciones, Bean Validation.

---

## RF12 y RF13 (03/11): editar y dar de baja usuarios ✅

El administrador **edita** los datos de un prestatario o un encargado (RF12) y lo **da de baja** con eliminación lógica: el estado pasa a `inactivo` y la fila sigue en la BD con todo su historial (RF13). También lo puede **reactivar**. **No se cambió la BD**: el CHECK de `usuario.estado` ya aceptaba `inactivo`, y el login ya rechazaba a los inactivos ("El usuario se encuentra inactivo").

| Acción | Prestatario | Encargado |
|---|---|---|
| Editar (RF12) | Nombres, apellidos, DNI y correo | Lo mismo + el turno (`mañana` o `tarde`) |
| Dar de baja (RF13) | Se rechaza (409) si tiene un libro en sala. Se cancelan sus reservas pendientes y en cola. Queda `inactivo` | Queda `inactivo`; los préstamos que registró siguen en el historial con su nombre |
| Después de la baja | No puede iniciar sesión y su sesión abierta se cierra. Aparece en el reporte de bajas lógicas | Igual |
| Reactivar | `activo`, o `suspendido` si le queda una suspensión activa | `activo` |

El DNI y el correo no pueden ser los de **otro** usuario (409 "El DNI ya se encuentra registrado"); los suyos sí se pueden volver a guardar. Al administrador no se le edita ni se le da de baja (403).

| Archivo | Qué cambió |
|---|---|
| [UsuarioService.java](backend/src/main/java/com/alejandria/biblioteca/service/UsuarioService.java) | `listarUsuarios`, `actualizar` (RF12), `darDeBaja` (RF13) y `reactivar`. La validación del turno pasó a `validarTurno` (la usan el registro y la edición) |
| [UsuarioController.java](backend/src/main/java/com/alejandria/biblioteca/controller/UsuarioController.java) | La clase ahora es `@RequestMapping("/api/usuarios")` (antes `/api/usuarios/encargados`); las rutas de encargados no cambiaron. Nuevas: `GET /api/usuarios`, `PUT /api/usuarios/{id}`, `DELETE /api/usuarios/{id}` (baja lógica) y `PUT /api/usuarios/{id}/reactivar`. Todo sigue con `@RolesAllowed(ADMINISTRADOR)` |
| [dto/usuario/ActualizarUsuarioDTO.java](backend/src/main/java/com/alejandria/biblioteca/dto/usuario/ActualizarUsuarioDTO.java) (nuevo) | Los datos que se pueden editar, con las mismas anotaciones de Bean Validation del registro (sin contraseña) |
| [dto/usuario/UsuarioAdminDTO.java](backend/src/main/java/com/alejandria/biblioteca/dto/usuario/UsuarioAdminDTO.java) (nuevo) | Una fila de la tabla "Usuarios": datos, estado, perfil y turno (sin la contraseña) |
| [UsuarioDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/UsuarioDao.java) | `listarUsuarios` (usuario LEFT JOIN encargado y prestatario; el admin no sale), `existsByDniAndIdUsuarioNot`, `existsByCorreoAndIdUsuarioNot`, `turnoDe` y `cambiarTurno` |
| [PrestamoDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/PrestamoDao.java), [ReservaDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/ReservaDao.java) | Consultas derivadas de Spring Data (sin SQL): ¿tiene un préstamo `activo` o `vencido`? y sus reservas en ciertos estados |
| [SesionService.java](backend/src/main/java/com/alejandria/biblioteca/service/SesionService.java) | `cerrarSesionesDe(idUsuario)`: borra todos los tokens de ese usuario |
| [IncidenciaService.java](backend/src/main/java/com/alejandria/biblioteca/service/IncidenciaService.java) | Una suspensión ya no cambia a `suspendido` a un usuario `inactivo` (antes lo habría "reactivado" a medias). La suspensión igual se cuenta |
| [usuarios-tab](frontend/src/app/pages/admin-panel/tabs/usuarios/) (antes `encargados-tab`, se renombró con `git mv`) | La pestaña **"Encargados"** del admin ahora es **"Usuarios"**: mantiene el formulario de registro de encargados y suma la tabla de prestatarios y encargados con filtro por perfil, búsqueda y los botones **Editar**, **Dar de baja** (con confirmación) y **Reactivar** |
| [utils/filtro-usuarios.ts](frontend/src/app/utils/filtro-usuarios.ts) (nuevo) | El filtro de la tabla (perfil + texto en nombre, DNI o correo, sin importar tildes) |
| [services/usuario.service.ts](frontend/src/app/services/usuario.service.ts) | `listarUsuarios`, `actualizar`, `darDeBaja` y `reactivar`. Se quitó `listarEncargados` (la tabla nueva ya los muestra; el endpoint del backend sigue) |

**Pruebas (primero la prueba, después el código):** no compilaban hasta que existió el código.
- [UsuarioGestionServiceTest](backend/src/test/java/com/alejandria/biblioteca/service/UsuarioGestionServiceTest.java) (18, nuevo): editar (datos limpios, turno del encargado, DNI y correo repetidos, admin 403, 404), dar de baja (inactivo y sesión cerrada, rechazo con un libro en sala, reservas canceladas, suspendido, encargado, ya inactivo, admin), reactivar (activo, suspendido, solo inactivos) y la lista.
- [UsuarioBdTest](backend/src/test/java/com/alejandria/biblioteca/service/UsuarioBdTest.java) (+3, contra la BD, se deshacen): la baja deja la fila con `inactivo`, cancela la reserva pendiente y sale en el reporte de bajas lógicas; el DNI de otro da 409 y el propio sí se guarda; el turno cambia en la tabla `encargado`.
- `AuthServicePerfilTest` (+1): un usuario dado de baja no puede iniciar sesión (criterio de aceptación de RF13). `SesionServiceTest` (+1): se cierran todas las sesiones del usuario y las de los demás siguen. `IncidenciaServiceTest` (+1): una suspensión no reactiva a un inactivo. `ValidacionDtoTest` (+1): la edición usa las mismas reglas del registro. `SeguridadEndpointsTest` (+2): el encargado y el prestatario reciben 403 y sin token 401; un DNI mal escrito da 400.
- Frontend: [filtro-usuarios.spec.ts](frontend/src/app/utils/filtro-usuarios.spec.ts) (6) y [usuarios-tab.component.spec.ts](frontend/src/app/pages/admin-panel/tabs/usuarios/usuarios-tab.component.spec.ts) (8: lista, botones según el estado, baja con y sin confirmación, mensaje del backend, edición con `PUT`, DNI inválido, reactivar).
- Total: **232 del backend y 38 del frontend**, todas pasan.

**Prueba en vivo (03/11, sesión en la nube, PostgreSQL 16 local con `datos_demo.sql`, `.jar` + build del frontend + Chromium):** como admin, en la pestaña Usuarios:
- Dar de baja a Andrés: "El prestatario tiene un libro prestado. Registre la devolución antes de darlo de baja".
- Dar de baja a Sebastián: queda `inactivo` y su reserva pendiente pasa a `cancelada`.
- Poner a Lucía el DNI de Camila: "El DNI ya se encuentra registrado".
- Cambiar el turno de Rosa: se guardó.
- Sebastián intenta entrar: "El usuario se encuentra inactivo". Después se lo reactivó.
- Por la API: el token abierto de Lucía pasó de 200 a 401 al darla de baja, y dar de baja al admin responde 403.

**Notas del entorno de la nube (no son errores del código):** el contenedor está en hora UTC. `PrestamoDaoTest.lasConsultasDelDashboardCuentanBienEnLaBd` falla entre las 00:00 y las 05:00 UTC si la JVM no está en hora de Lima (se corrió con `-Duser.timezone=America/Lima`). Además, un navegador en UTC toma como vencida la sesión, porque `expiraEn` llega en hora de Lima sin zona. En una PC de Lima no pasa ninguna de las dos cosas. El `mvnw` no pudo descargar Maven 3.9.16 y se usó el Maven 3.9.11 instalado.

---

## Cierre del código (03/11)

Lo que faltaba del código según el informe, en bloques (un commit por bloque).

### Bloque 1 – Arreglos de la revisión de RF12 y RF13 ✅

| Duda | Qué se hizo | Archivo |
|---|---|---|
| D9 | Los mensajes ya no tienen género: "Se dio de baja a Lucía Ramírez Soto (estado inactivo)" y "Se reactivó a…". Antes decía "fue dado de baja" también para mujeres | [usuarios-tab.component.ts](frontend/src/app/pages/admin-panel/tabs/usuarios/usuarios-tab.component.ts) |
| D10 | Al pulsar "Editar" el cursor va al campo "Nombres" y la pantalla sube sola hasta el formulario. Se usa `viewChild` + `afterNextRender` de Angular y `focus()` del navegador (no se agregó nada) | ídem y su `.html` (`#campoNombre`) |
| D15 | 🐞 **Error latente:** el frontend leía `expiraEn` del login, que el backend manda en hora de Lima **sin zona**. Un navegador en otra zona (por ejemplo, en UTC) daba la sesión por vencida apenas se iniciaba. Ahora `guardarSesion` calcula el vencimiento con el reloj del navegador (ahora + 15 min), igual que `renovarSesion`. En Perú no se notaba | [auth.service.ts](frontend/src/app/services/auth.service.ts) |
| D16 | 🐞 **Prueba frágil:** las pruebas no corrían en hora de Lima (la app la fija en `main`, que las pruebas no ejecutan). `PrestamoDaoTest.lasConsultasDelDashboardCuentanBienEnLaBd` fallaba en una máquina en UTC entre las 00:00 y las 05:00. Ahora el plugin de pruebas de Maven (`maven-surefire-plugin`, que ya venía con Spring Boot) corre con `-Duser.timezone=America/Lima` | [pom.xml](backend/pom.xml) |

**Primero la prueba:**
- [auth.service.spec.ts](frontend/src/app/services/auth.service.spec.ts) (2, nuevo): con un `expiraEn` que en UTC parece pasado sigue conectado, y se cierra a los 15 min sin actividad (con reloj falso de Vitest). Las dos fallaron antes del arreglo.
- `usuarios-tab.component.spec.ts` (+1 y 2 ajustadas): el cursor va a "Nombres" al editar; los mensajes nuevos.
- D16: `PrestamoDaoTest` falló a las 02:37 UTC sin la configuración y pasó con ella, sin pasar la zona a mano.
- Total: **232 del backend y 41 del frontend**, todas pasan.

---

### Bloque 2 – L3: tres cosas más con librerías que ya estaban ✅

Detalle en [docs/LIBRERIAS.md](docs/LIBRERIAS.md) ("Limpieza del 03/11"). No se instaló nada.

| Antes | Ahora | Archivo |
|---|---|---|
| Sesiones en un `ConcurrentHashMap` con vencimiento a mano | Caché de **Guava** con `expireAfterAccess(15 min)`, igual que `LimitadorIntentosLogin` | [SesionService.java](backend/src/main/java/com/alejandria/biblioteca/service/SesionService.java), [Sesion.java](backend/src/main/java/com/alejandria/biblioteca/seguridad/Sesion.java) |
| `texto == null \|\| texto.isBlank()` | `StringUtils.hasText` de **Spring** | `LibroService`, `PrestamoService`, `IncidenciaService` |
| `padStart` y `toLocale...` en 5 lugares | `formatDate` de **Angular** en un solo archivo | [utils/fechas.ts](frontend/src/app/utils/fechas.ts) (nuevo) |

En pantalla se ve igual: "06:21 p. m.", "2/11/2026", "Suspensión hasta el 10/11 20:00".

**Pruebas:**
- `SesionServiceTest` ahora usa el reloj falso de Guava (`Ticker`), como `LimitadorIntentosLoginTest`, y suma `elMonitoreoSoloCuentaLasSesionesQueNoVencieron` (+1).
- `LibroServiceTest` (+1): buscar solo con espacios muestra todo el catálogo. `IncidenciaServiceTest` (+1): una descripción solo con espacios se guarda vacía. Se escribieron antes del cambio para asegurar que el comportamiento no cambia.
- Frontend: [fechas.spec.ts](frontend/src/app/utils/fechas.spec.ts) (4, nuevo).
- Total: **235 del backend y 45 del frontend**, todas pasan.

---

### Bloque 3 – RF15: editar la fecha y la franja de una reserva ✅

El **Prestatario** (solo sus reservas) y el **Administrador** cambian la fecha y la franja de recojo de una reserva **`pendiente`** que todavía no venció (ficha RF15 y CU05). El encargado no. **No se cambió la BD**: se actualiza `reserva.fecha_recojo_limite`.

| Regla | Cómo |
|---|---|
| Solo `pendiente` (criterio de aceptación) | Si está en cola, atendida, cancelada o vencida: 409 "Solo se pueden modificar reservas en estado pendiente" |
| Antes de vencer | Primero se pasan a `vencida` las que ya vencieron (y su ejemplar vuelve al stock); después se revisa el estado |
| La nueva fecha | Las mismas reglas que al reservar (se reutiliza `validarFechaRecojo`): en el futuro, dentro de 7 días y en horario de atención |
| Stock | No cambia: el ejemplar ya estaba apartado |

| Archivo | Qué cambió |
|---|---|
| [ReservaService.java](backend/src/main/java/com/alejandria/biblioteca/service/ReservaService.java) | `actualizar(idReserva, dto)` |
| [ReservaController.java](backend/src/main/java/com/alejandria/biblioteca/controller/ReservaController.java) | `PUT /api/reservas/{id}` con `@RolesAllowed({ADMINISTRADOR, PRESTATARIO})`; el prestatario solo las suyas (`verificarPropietario`, 403) |
| [dto/reserva/ActualizarReservaDTO.java](backend/src/main/java/com/alejandria/biblioteca/dto/reserva/ActualizarReservaDTO.java) (nuevo) | La nueva fecha límite, con `@NotNull` ("Elija la fecha y la franja de recojo") |
| [utils/franjas-recojo.ts](frontend/src/app/utils/franjas-recojo.ts) (nuevo) | Las 4 franjas en un solo lugar (antes estaban escritas en el HTML del catálogo) y las funciones para pasar de fecha + franja al límite y al revés |
| [user-catalog](frontend/src/app/pages/user-catalog/) | "Mis Reservas": botón **Cambiar fecha** en las reservas con fecha (no en las de la cola), con un modal de fecha y franja. Si el backend no deja, el mensaje sale en el modal |
| [reservas-admin-tab](frontend/src/app/pages/admin-panel/tabs/reservas/) | Botón **Cambiar fecha** en las pendientes, con un formulario arriba de la tabla |
| [services/reserva.service.ts](frontend/src/app/services/reserva.service.ts) | `actualizar(idReserva, fechaRecojoLimite)` |
| [angular.json](frontend/angular.json) | El aviso de tamaño del paquete inicial pasa de 800 kB a 850 kB (con los datos de `es-PE` del bloque 2 llegaba a 803 kB). El error sigue en 1 MB |

**Primero la prueba:**
- [ReservaActualizacionTest](backend/src/test/java/com/alejandria/biblioteca/service/ReservaActualizacionTest.java) (8, nuevo): cambia fecha y franja sin tocar el stock; solo pendientes (4 estados); una que ya venció se libera y no se cambia; la nueva fecha sigue las reglas (7 días, horario); 404.
- `SeguridadEndpointsTest` (+2): el encargado recibe 403; sin fecha da 400 "Elija la fecha y la franja de recojo".
- Frontend: [franjas-recojo.spec.ts](frontend/src/app/utils/franjas-recojo.spec.ts) (4), [reservas-admin-tab.component.spec.ts](frontend/src/app/pages/admin-panel/tabs/reservas/reservas-admin-tab.component.spec.ts) (3) y [user-catalog.component.spec.ts](frontend/src/app/pages/user-catalog/user-catalog.component.spec.ts) (3).
- Total: **245 del backend y 55 del frontend**, todas pasan.

---

### Bloque 4 – Indicadores TAP e IPI con la migración 05 ✅

Hasta ahora el dashboard y el reporte de indicadores mostraban TAP e IPI como **"Sin dato"**. Ahora se calculan con las fórmulas del apartado 1.2.2 del informe. **Cambia la BD**: [migración 05](database/migraciones/migracion_05_tap_ipi.sql), también en `schema_postgresql.sql`. Se puede ejecutar más de una vez.

> ⚠️ **Ejecutar la migración 05 en Neon antes de arrancar el backend nuevo.** Con `ddl-auto=validate`, el backend no arranca si falta la columna o la tabla. Desde la sesión en la nube no se pudo, porque la red del entorno bloquea Neon.

| Indicador | Qué se guarda | Fórmula | Meta |
|---|---|---|---|
| **TAP** | `prestamo.inicio_atencion` (columna nueva). El frontend mide los **segundos** desde que el encargado escribe o elige algo en el formulario hasta que confirma, y el backend guarda `inicio = fecha_prestamo − segundos`. Se manda la duración y no la hora para que no importe si el reloj de la PC está desfasado del servidor. Si viene de "Entregar" una reserva, cuenta desde que se abre el formulario. Si no llega, es negativo o pasa de 1 hora, queda vacío y ese préstamo no cuenta; **el préstamo se registra igual** | promedio de (`fecha_prestamo − inicio_atencion`) en minutos, solo de los préstamos del periodo que tienen el dato (sin anulados) | ≤ 2 min |
| **IPI** | Tabla nueva `auditoria_inventario`: libro, administrador, fecha, `stock_sistema` (lo que decía el sistema en ese momento) y `conteo_fisico` | títulos cuyo **último** conteo del periodo coincide / títulos auditados × 100 (`DISTINCT ON` de PostgreSQL) | ≥ 95 % (meta mínima: `cumpleMetaMinima`) |

La auditoría **no corrige el stock** sola: si el conteo no coincide, el mensaje dice que se corrija en la pestaña Libros. No se audita un libro dado de baja.

| Archivo | Qué cambió |
|---|---|
| [migracion_05_tap_ipi.sql](database/migraciones/migracion_05_tap_ipi.sql) (nuevo), [schema_postgresql.sql](database/schema_postgresql.sql) | La columna con su CHECK (`inicio_atencion <= fecha_prestamo`) y la tabla con sus llaves y CHECK (`>= 0`) |
| [entity/Prestamo.java](backend/src/main/java/com/alejandria/biblioteca/entity/Prestamo.java), [entity/AuditoriaInventario.java](backend/src/main/java/com/alejandria/biblioteca/entity/AuditoriaInventario.java) (nueva) | El campo `inicioAtencion` y la entidad de la auditoría (Lombok) |
| [dao/AuditoriaInventarioDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/AuditoriaInventarioDao.java) (nuevo), [PrestamoDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/PrestamoDao.java) | Las consultas del IPI (auditados y coincidentes) y del TAP (promedio en minutos y cuántos préstamos lo tienen) |
| [service/IndicadoresGestion.java](backend/src/main/java/com/alejandria/biblioteca/service/IndicadoresGestion.java) | `record Datos` con todo lo del periodo (`Datos.leer` lo usan el dashboard y el reporte, sin repetir código), TAP e IPI calculados, `cumpleMetaMinima` |
| [service/AuditoriaService.java](backend/src/main/java/com/alejandria/biblioteca/service/AuditoriaService.java), [controller/AuditoriaController.java](backend/src/main/java/com/alejandria/biblioteca/controller/AuditoriaController.java) (nuevos) | `GET /api/auditorias` (IPI del mes y sus conteos) y `POST /api/auditorias`. Solo el administrador |
| [dto/auditoria/](backend/src/main/java/com/alejandria/biblioteca/dto/auditoria/) (nuevo), [RegistroPrestamoDTO.java](backend/src/main/java/com/alejandria/biblioteca/dto/prestamo/RegistroPrestamoDTO.java) | El conteo con `@PositiveOrZero` ("El conteo físico no puede ser negativo") y `segundosAtencion` (opcional) |
| [PrestamoService.java](backend/src/main/java/com/alejandria/biblioteca/service/PrestamoService.java), `DashboardService`, `ReporteService` | El inicio de la atención al registrar y los indicadores con `Datos.leer` |
| [registrar-tab](frontend/src/app/pages/encargado-panel/tabs/registrar/) | `marcarInicio()` con el primer `(input)` o `(change)` del formulario; manda los segundos; el siguiente préstamo cuenta desde cero |
| [auditoria-tab](frontend/src/app/pages/admin-panel/tabs/auditoria/) (pestaña nueva **Auditoría** del admin), [services/auditoria.service.ts](frontend/src/app/services/auditoria.service.ts) | El IPI del mes, una tabla con todos los títulos (stock del sistema, último conteo del mes, conteo físico y "Registrar") y los conteos del mes |

**Primero la prueba** (no compilaban hasta que existió el código):
- `IndicadoresGestionTest` (+4): TAP en minutos con meta máxima, IPI con meta mínima, sin datos no inventa valor.
- `PrestamoServiceTest` (+4): guarda el inicio de la atención (confirmación − 90 s); sin el tiempo el préstamo igual se registra; −5 s y 3601 s no se guardan.
- [AuditoriaServiceTest](backend/src/test/java/com/alejandria/biblioteca/service/AuditoriaServiceTest.java) (5, nuevo): guarda el stock del sistema y el conteo; si no coincide el stock no cambia; libro de baja (409) y que no existe (404); resumen del mes.
- [AuditoriaBdTest](backend/src/test/java/com/alejandria/biblioteca/service/AuditoriaBdTest.java) (4, nuevo, contra la BD, enero de 2020, se deshace): el IPI cuenta el último conteo de cada título; conteo negativo rechazado por la BD; el TAP promedia 2 y 4 min = 3; el inicio no puede ser después del préstamo.
- `DashboardServiceTest` (+1): TAP 1.5 min e IPI 95 % del mes. `SeguridadEndpointsTest` (+2): encargado y prestatario 403 en `/api/auditorias`; conteo −1 da 400.
- Frontend: [registrar-tab.component.spec.ts](frontend/src/app/pages/encargado-panel/tabs/registrar/registrar-tab.component.spec.ts) (3) y [auditoria-tab.component.spec.ts](frontend/src/app/pages/admin-panel/tabs/auditoria/auditoria-tab.component.spec.ts) (4).
- Total: **265 del backend y 62 del frontend**, todas pasan. `schema_postgresql.sql` + `datos_demo.sql` se probaron en una BD nueva, y la migración 05 se ejecutó dos veces en la BD local sin error.

**Prueba en vivo (03/11, nube, PostgreSQL local, `.jar` + build + Chromium, cierre de prueba 23:59 por la hora):**
- El encargado registró un préstamo tardando 4 s: `inicio_atencion` quedó 4 s antes de `fecha_prestamo` y el dashboard mostró TAP 0.1 min, "Cumple la meta".
- El admin contó dos títulos (uno igual al sistema y otro con 1 de más): IPI 50 % en la pestaña Auditoría y en el dashboard ("No cumple la meta").
- RF15: el admin cambió la reserva #8 a la franja 14:30 - 17:30, el prestatario la vio así en su modal y la cambió a 17:30 - 20:00 ("Fecha actualizada").

**Para la demo:** los datos de la demo **no** traen TAP ni auditorías (no se inventan valores). Registren un préstamo en vivo y un par de conteos en la pestaña Auditoría, y muestren el dashboard.

---

## Brechas del informe B1 a B9 (03/11) ✅

El análisis de coherencia del informe V8 con el código (sección 8 de `Pendientes agregar a local.md`) encontró 9 cosas que el informe pide y el código no hacía. Se resolvieron todas, con las decisiones del equipo del 03/11.

| # | Qué pedía el informe | Qué se hizo | Archivos |
|---|---|---|---|
| B1 | RF16 y CU05: el **Administrador** también cancela reservas | `PUT /api/reservas/{id}/cancelar` admite `ADMINISTRADOR`; botón **Cancelar** en su pestaña Reservas (pendientes y en cola) | `ReservaController`, `reservas-admin-tab` |
| B2 | RF04 y RF16: el **Encargado** registra y cancela reservas | `POST /api/reservas/ventanilla`: reserva con el **DNI** del prestatario (mismas reglas; sin stock entra a la cola). En "Reservas pendientes": formulario **Reservar en ventanilla** y botón **Cancelar** en las pendientes y en la cola | `ReservaService.crearEnVentanilla`, `ReservaVentanillaDTO` (nuevo), `reservas-tab` del encargado |
| B3 | RNF03: el 95 % de las operaciones en ≤ 2 s ("un promedio no basta") | Micrometer cuenta las peticiones de hasta 2 s (`management.metrics.distribution.slo.http.server.requests=2s`, sin librería nueva). `MonitoreoService.porcentajeHasta` calcula el % y la pestaña Monitoreo lo muestra con "Cumple / No cumple RNF03" | `application.properties`, `MonitoreoService`, `MonitoreoDTO`, `monitoreo-tab` |
| B4 | RNF05: la concurrencia del stock "requiere pruebas" | Prueba nueva: dos transacciones prestan **a la vez** el último ejemplar; solo una presta y el stock queda en 0. Ya lo garantizaba el bloqueo de `LibroDao.buscarParaActualizar` (`SELECT … FOR UPDATE`). **Sin el bloqueo la prueba falla** ("el último ejemplar se prestó dos veces"): se comprobó quitándolo un momento | `ConcurrenciaStockTest` (nuevo) |
| B5 | Tabla 33 y Anexo F: despliegue en la nube | Queda **listo para desplegar**: un solo `.jar` con las pantallas adentro (la API en la misma dirección, `/api`), URL de la API en `environment` de Angular, CORS y puerto configurables, `FrontendController` para recargar `/admin`, `Dockerfile` y la guía [docs/DESPLIEGUE.md](docs/DESPLIEGUE.md) para Render. **El despliegue lo hace el equipo con su cuenta** (desde la nube no se puede: la red del entorno bloquea esos servicios) | `environments/`, `angular.json`, `SeguridadConfig`, `pom.xml`, `FrontendController` (nuevo), `Dockerfile`, `.dockerignore` |
| B6 | RNF06: Chrome, Edge y Firefox, en PC y celular | Revisión automática con Chromium (motor de Chrome y de Edge) de las **21 pantallas** de los 3 perfiles en 3 tamaños (escritorio 1366 px, tablet 768 px y celular 390 px): **63 de 63 sin scroll horizontal ni errores de JavaScript**. Capturas en [docs/capturas/rnf06/](docs/capturas/rnf06/). **Firefox no está en la máquina de la sesión: falta probarlo a mano** | `docs/capturas/rnf06/` |
| B7 | El restablecimiento de contraseña por el admin "aún no estaba implementado" | `PUT /api/usuarios/{id}/contrasena` (solo el admin; no a otro admin): la regla de la contraseña, BCrypt, cierra sus sesiones y **le quita el bloqueo** por intentos fallidos. Botón **Contraseña** en la pestaña Usuarios, con los requisitos en verde/rojo | `UsuarioService.restablecerContrasena`, `RestablecerContrasenaDTO` (nuevo), `usuarios-tab` |
| B8 | Tabla 35: el Administrador no anula préstamos | `DELETE /api/prestamos/{id}` solo para el **Encargado** (antes también el admin, por la API) | `PrestamoController` |
| B9 | RF07: el historial muestra **todos** los préstamos | "Mis Préstamos" del prestatario muestra también los **anulados**, con su etiqueta en gris; no cuentan como "en curso" | `user-catalog` |

**Primero la prueba** (en B1, B2, B7, B8, B9, B3 y B5 se vio el rojo antes del código; B4 documenta un comportamiento que ya existía y se comprobó que falla sin el bloqueo):
- Backend (+20): `SeguridadEndpointsTest` (+4: el admin cancela, ventanilla solo del encargado, solo el encargado anula, solo el admin restablece), `ReservaColaEsperaTest` (+2: ventanilla con DNI y DNI que no existe), `UsuarioGestionServiceTest` (+3: restablecer con BCrypt, cierre de sesión y desbloqueo; la regla; el admin no), [MonitoreoServiceTest](backend/src/test/java/com/alejandria/biblioteca/service/MonitoreoServiceTest.java) (3), [MonitoreoRnf03Test](backend/src/test/java/com/alejandria/biblioteca/seguridad/MonitoreoRnf03Test.java) (1, con las métricas reales), [ConcurrenciaStockTest](backend/src/test/java/com/alejandria/biblioteca/service/ConcurrenciaStockTest.java) (1) y [DespliegueTest](backend/src/test/java/com/alejandria/biblioteca/seguridad/DespliegueTest.java) (6: las 5 rutas de Angular y CORS configurable).
- Frontend (+11): pestaña Reservas del admin (+1), [reservas-tab del encargado](frontend/src/app/pages/encargado-panel/tabs/reservas/reservas-tab.component.spec.ts) (5, nuevo), pestaña Usuarios (+1), Mis Préstamos (+1) y [monitoreo-tab](frontend/src/app/pages/admin-panel/tabs/monitoreo/monitoreo-tab.component.spec.ts) (3, nuevo).
- Total: **285 del backend y 73 del frontend**, todas pasan.

**Prueba en vivo (03/11, BD local):**
- `.jar` único en `localhost:8080`, sin `npm start`: login, recargar `/admin` y Monitoreo con "100 %, Cumple RNF03". Todas las llamadas a la API salieron a la misma dirección.
- **Imagen Docker** ejecutada con `PORT=8090`: sirve las pantallas y el login responde. En la sesión se construyó usando el caché local de Maven y el `dist` ya compilado, porque la red del entorno corta las descargas de npm y Maven dentro de Docker. En Render se descargan normalmente.
- Por la API:
  - el admin canceló una reserva;
  - el encargado reservó en ventanilla para Juan;
  - el admin anulando un préstamo recibe 403;
  - el admin restableció la contraseña de Lucía: entró con la nueva, y con la vieja recibió "Credenciales incorrectas".

---

## Migración 05 en Neon y lo último de PLAN_CODIGO (03/11, en la PC) ✅

**Fechas:** lo que la bitácora y las notas de la nube decían "04/11" pasó el **03/11** en hora de Lima (el reloj de la nube estaba en UTC). Se corrigió en esta bitácora, `docs/DESPLIEGUE.md` y `docs/LIBRERIAS.md`.

**Migración 05 en Neon.** Antes de las pruebas se revisó Neon (solo lectura): faltaban `prestamo.inicio_atencion` y la tabla `auditoria_inventario`. Se ejecutó [migracion_05_tap_ipi.sql](database/migraciones/migracion_05_tap_ipi.sql) desde la PC con un programa Java (driver PostgreSQL 42.7.14 y las credenciales de `backend/.env`), **en una sola transacción**: si algo fallaba, no quedaba nada a medias. No tocó ninguna fila. La revisión de después muestra la columna y la tabla (con 0 auditorías). Neon tiene ahora las migraciones 01 a 05.

**Pruebas contra Neon (antes de los arreglos de abajo):** `./mvnw test` → **285 de 285** y `npx ng test --watch=false` → **73 de 73**. `ConcurrenciaStockTest` no dejó su libro (`999-CONCURRENCIA`) en Neon.

**Lo que quedaba de código en `PLAN_CODIGO.md`:**

| Tarea | Qué se hizo | Archivo |
|---|---|---|
| D14 | `findByAutorNombreOrApellido(nombre, nombre)` → `buscarPorAutor(texto)`: un solo parámetro que se busca en el nombre o en el apellido. Con `DISTINCT` y `@EntityGraph` (los autores llegan en la misma consulta, sin el N+1 de D15). Cada consulta de `LibroDao` tiene encima las tablas y el SQL equivalente, como `PrestamoDao` | [LibroDao.java](backend/src/main/java/com/alejandria/biblioteca/dao/LibroDao.java), `LibroService.buscarPorAutor` |
| D20 | `limitarAlCierre(inicio, limite)`: el tope es el cierre del día del **inicio** del préstamo. La ampliación pasa la fecha del préstamo. Con el horario real (08:00–20:00) no cambia nada | [HorarioAtencion.java](backend/src/main/java/com/alejandria/biblioteca/service/HorarioAtencion.java), `PrestamoService` (registrar y ampliar) |
| D13 | El aviso `"@charset" must be the first rule` del build: LESS dejaba el `@charset` de Bootstrap **dentro** de `.con-bootstrap { }`. Ahora `styles.less` empieza con `@charset "UTF-8";` y LESS quita el de Bootstrap. Se comparó el CSS antes y después: **el resto es idéntico** | [styles.less](frontend/src/styles.less) |
| D8 | Las tildes de la consola: `logging.charset.console=UTF-8` (logs del sistema) y `backend/.mvn/jvm.config` con `-Dstdout.encoding=UTF-8` (lo que escribe Maven, como los nombres de las pruebas). Antes: "Actualizaci�n de reservas"; ahora "Actualización de reservas" y "eliminada físicamente de la BD". En una consola antigua de Windows, antes `chcp 65001` | `application.properties`, `backend/.mvn/jvm.config` (nuevo) |

**Primero la prueba:**
- D14, [LibroDaoTest](backend/src/test/java/com/alejandria/biblioteca/dao/LibroDaoTest.java) (+2, contra la BD, solo leen): busca con un solo texto en el nombre ("erich") o en el apellido ("martin"); con "john" (John Vlissides y Ralph Johnson, autores de Design Patterns) el libro sale una vez y con sus autores cargados. Con el método de un parámetro pero la consulta vieja, la segunda **falló**: los autores llegaban con otra consulta por libro (Hibernate 7 ya no repetía el libro; el `DISTINCT` deja la regla escrita).
- D20, [HorarioAtencionTest](backend/src/test/java/com/alejandria/biblioteca/service/HorarioAtencionTest.java) (+2): con cierre 23:59, un préstamo de las 21:55 queda hasta las 23:59 (antes **00:55 del día siguiente**) y una ampliación de 23:30 queda en 23:59 (antes 00:30). Las dos fallaron con la regla vieja.
- D13 y D8 son de configuración (sin prueba JUnit ni Vitest): se comprobaron con el build sin avisos y con la salida de Maven y del log.
- Total: **289 del backend y 73 del frontend**, todas pasan contra Neon (03/11). `ConcurrenciaStockTest` volvió a dejar Neon limpio.

---

## Revisión completa y pruebas de la semana 13 (04/11) ✅

**Comprobación de todo el sistema:**
- `npx ng build` sin avisos, `./mvnw clean package` (con las pruebas contra Neon) → BUILD SUCCESS, y el `.jar` trae las pantallas.
- Con el `.jar` arrancado contra Neon se probó por HTTP:
  - `/` y recargar `/admin` → 200 (pantallas de Angular);
  - `GET /api/libros` → 200 (25 libros);
  - `/api/reservas` sin token → 401;
  - login con una contraseña mala → 401 "Credenciales incorrectas";
  - registro con DNI de 7 dígitos → "El DNI debe tener 8 dígitos";
  - registro con contraseña `corta` → el mensaje de la regla;
  - `/actuator/health` → db UP.
- No se creó ningún dato en Neon.

**Clases del 26/10, 28/10 y 02/11** (resúmenes que el equipo dejó en `docs/`). Lo que piden quedó en I73 de `PLAN_INFORME.md`, en la sección 10 de `GUION_SUSTENTACION.md` y en `CLAUDE.md`. Para el 04/11 el profe pidió el **tercer commit** y pruebas unitarias (login, una "suma", modificar registros), de integración con la BD y de validaciones (contraseña, tipos, longitudes y rangos). Al revisarlas contra lo que había:

| Qué faltaba | Qué se hizo |
|---|---|
| Ninguna prueba del login con una contraseña **incorrecta** (las 4 de `AuthServicePerfilTest` siempre usaban la correcta) | [AuthServiceLoginTest](backend/src/test/java/com/alejandria/biblioteca/service/AuthServiceLoginTest.java) (5, nuevo): con la correcta entra y recibe su token (y la contraseña está como hash BCrypt); el correo se acepta con mayúsculas y espacios; con una incorrecta, 401 "Credenciales incorrectas"; con un correo que no existe, el mismo mensaje; al tercer intento fallido, 429 aunque después ponga la correcta |
| Los **rangos** estaban como anotaciones pero sin prueba: los días de suspensión (1 a 30), el monto de la multa y el año máximo del libro | `ValidacionDtoTest` (+8): se prueban los bordes (año 1000 y 2100 pasan, 2101 no; 1 y 30 días pasan, 0, 31 y -5 no; multa de 0.01 y 999999.99 pasan, 0.00, 1000000.00 y 12.345 no) y que el tipo de incidencia y de sanción solo acepten sus valores |
| Los comentarios de `LibroService.listar` y `LibroDao`, el guion y C4 decían que la lista de libros es "de una tabla". Desde D15 (`@EntityGraph`) usa **4 tablas** (`libro`, `categoria`, `libro_autor` y `autor`). El 28/10 el profe revisó justo esto en la biblioteca: "la cantidad de métodos o clases no determina cuántas tablas usa una consulta" | Se corrigieron los comentarios (el código no cambió), el guion y `PLAN_CODIGO.md`. La consulta de una tabla sigue siendo `PrestamoDao.buscarPorPrestatario` |
| El guion tenía respuestas viejas: TAP e IPI "sin dato", Guava solo para el login, "90 pruebas", CORS solo `localhost:4200` | Actualizadas |

Las pruebas nuevas comprueban comportamiento que ya existía, así que pasaron a la primera: no hubo que cambiar el código del sistema.

**Total: 302 del backend y 73 del frontend**, todas pasan contra Neon (04/11).

---

## Depuración y limpieza (04/11) ✅

Revisión de todo el código buscando errores, código repetido y código muerto. **No hay métodos sin uso** en los DAO, en los servicios del backend ni en los servicios del frontend; las librerías ya se usan donde corresponde. Se arreglaron 5 cosas chicas:

| # | Qué pasaba | Qué se hizo | Archivos |
|---|---|---|---|
| 1 | 🐞 Con el backend caído (apagado o Render "dormido"), el **registro** mostraba "Error al registrar usuario" en vez de decir que no hay conexión. El login sí lo manejaba, pero repitiendo a mano lo de `mensajeDeError` | Login y registro usan `mensajeDeError(err, textoPorDefecto)` (nuevo segundo parámetro opcional) | `utils/mensaje-error.ts`, `login.component.ts`, `register.component.ts` |
| 2 | El mensaje sin conexión decía "(puerto 8080)": en Render el puerto es otro | `MENSAJE_SIN_CONEXION`: "No se pudo conectar con el servidor. Verifique que el sistema esté iniciado e intente de nuevo." | `utils/mensaje-error.ts` |
| 3 | `PrestatarioService` (sanción activa), `DashboardService` (el mes) y `MonitoreoService` (marcar vencidos) leían la hora de la PC (`LocalDate.now()`), mientras el resto usa el reloj del sistema (`HorarioAtencion.ahora()`), que las pruebas pueden fijar. No fallaba en uso real (la JVM está en hora de Lima), pero era inconsistente y esas partes no se podían probar con una fecha fija | Los tres reciben `HorarioAtencion` y piden `horario.ahora()` | `PrestatarioService`, `DashboardService`, `MonitoreoService` |
| 4 | `getNombre() + " " + getApellido()` escrito en 5 lugares | `Usuario.nombreCompleto()` | `entity/Usuario.java`, `AuditoriaDTO`, `IncidenciaDTO`, `ReservaRespuestaDTO`, `ReporteService` |
| 5 | `valor == null ? "" : valor.toString()` a mano en `ReporteService` | `Objects.toString(valor, "")`, de Java | `ReporteService` (3 lugares) |

**Primero la prueba** (todas en rojo antes del cambio):
- 3: `PrestatarioServiceTest` (+1, la sanción se revisa con la fecha del reloj fijo), `DashboardServiceTest` (+1, con el reloj en febrero el dashboard toma febrero y marca los vencidos con esa hora) y `MonitoreoServiceTest` (+1, marca los vencidos con la hora del reloj; el estado de salud se simula con `IndicatedHealthDescriptor`, porque en Spring Boot 4 `HealthDescriptor` es una interfaz sellada que Mockito no puede simular).
- 4: [UsuarioTest](backend/src/test/java/com/alejandria/biblioteca/entity/UsuarioTest.java) (1, nuevo).
- 1 y 2: [mensaje-error.spec.ts](frontend/src/app/utils/mensaje-error.spec.ts) (3, nuevo): sin conexión (y sin nombrar un puerto), con el mensaje del backend y con el texto por defecto de cada pantalla.
- 5 no cambia el comportamiento: lo cubren `ReporteServiceTest` y `ReporteBdTest`.
- Total: **306 del backend y 76 del frontend**, todas pasan contra Neon (04/11). El build del frontend sale sin avisos.

**No se recomendó:** MapStruct (librería nueva para poco ahorro), file-saver (solo 8 líneas) y partir `user-catalog` (no ahorra líneas y es riesgoso antes de la sustentación).

---

## Revisión del avance (11/11/2026, 09:24)

Antes de la revisión del profe se cruzó lo pedido en la clase del 09/11 (búsqueda, consulta, eliminación lógica y física, y los 6 reportes) con el sistema. Guía para la demo: [docs/GUIA_REVISION_11_NOV.md](docs/GUIA_REVISION_11_NOV.md).

| Qué faltaba | Qué se hizo | Archivos |
|---|---|---|
| ⚠️ **Faltaba una consulta de DOS tablas en las categorías.** El profe pide una consulta de **solo 2 tablas** (no 3 o más). "Préstamos activos" e "Historial" unen 3 o 4 tablas, y "Stock por categoría" (libro + categoria) es un **reporte**, no una consulta | Pestaña nueva del admin **"Libros por categoría"**: `libro JOIN categoria` (sin los de baja), con filtro por categoría. Cada columna dice de qué tabla sale: de `libro` salen título, ISBN, stock y estado; de `categoria`, el nombre. Endpoint `GET /api/libros-por-categoria?categoria=` (admin y encargado) | `LibroDao.consultarConCategoria`, `LibroService`, `CatalogoController`, `dto/libro/LibroCategoriaDTO.java`, `tabs/libros-categoria/` (nuevo), `admin-panel` |
| Reporte de **máximo, mínimo y promedio** sin los registros que lo sustentan | Reporte nuevo **"Préstamos por día"** (`pordia`): préstamos de cada día, día con más, día con menos, promedio por día y el detalle de los préstamos de esos dos días (sin anulados) | `ReporteService.prestamosPorDia`, `reporte.service.ts` |
| Al **editar un libro** el admin podía cambiar todo (título, ISBN, editorial, año, categoría, autores) | **Pedido del profe (11/11): al editar solo se modifica el stock.** En el formulario, los demás campos salen bloqueados (`[disabled]`) con un aviso. En el backend, `actualizar` solo copia `form.stock()`: aunque alguien mande otros datos por Postman, se ignoran. Se quitó `existsByIsbnAndIdLibroNot`, que quedó sin uso | `LibroService.actualizar`, `LibroDao`, `libros-tab.component.html`, `LibroServiceTest.alEditarSoloSeModificaElStock` (nueva) |
| Reporte de **stock** solo con totales | Debajo de los totales, el detalle por libro (categoría, título, ejemplares, ISBN, estado) | `ReporteService.stockPorCategoria` |

**Pruebas:** `LibroDaoTest.consultaDeDosTablasLibroYCategoria` (nueva, contra Neon) y `ReporteBdTest` con `pordia`: pasan. Total de reportes: 9.

**Ojo:** "Clean Code" ya no está en el catálogo de Neon (dado de baja o borrado), por eso fallan 3 pruebas viejas de `LibroDaoTest` que lo buscan. No es un error del código: hay que reactivar el libro o cambiar el título en esas pruebas. **Arreglado el 24/11 (D24):** ver "Pruebas de la búsqueda sin depender de un título fijo".

---

## Revisión de la bitácora contra el plan del informe (17/11) ✅

Antes de empezar a cambiar la vAlpha, se comparó esta bitácora con `PLAN_INFORME.md` y con el texto de la vAlpha. **No se tocó el código ni el informe**: solo los dos archivos de registro.

**Resultado:** todo lo de la bitácora hasta el 04/11 ya tenía su tarea en el plan (I68 a I74). Faltaban 4 cosas, que quedaron en la tarea nueva **I75**:

| Qué faltaba | Dónde va en el informe |
|---|---|
| Los commits del 04/11 y el 10/11 (`f353508`, `729b6f6`, `91f8ece`, `58920cd`). Además, la lista de commits estaba repartida en tres tareas: ahora hay una sola tabla con las fechas de Lima | Anexo E |
| `Prototipo_Sistema/` (exportación de Pencil con 7 pantallas navegables) | 3.2 (decide el equipo) |
| El párrafo de CORS todavía dice solo `http://localhost:4200`; desde B5 se configura con `app.cors.origenes` | 2.1.4.6 |
| El Anexo F dice que el frontend se abre con `npm start` en el puerto 4200; desde B5 el `.jar` trae las pantallas (puerto 8080) | Anexo F y Figura 104 |

**Datos viejos que se corrigieron:**
- `PLAN_INFORME.md`:
  - los Anexos A, B y C tenían versiones viejas (Hibernate 7.4.5, Validator 9.1.3, Lombok 1.18.46: se comprobaron en el `.jar` 7.4.13, 9.1.5 y 1.18.48), 205/24 pruebas y CORS solo `localhost:4200`;
  - la Tabla 34 decía "al 03/11" (sus números son del 04/11);
  - el Gantt cortaba en la semana 12 o 13 (ahora es la semana de la entrega);
  - el merge `5c76d16` figuraba sin subir;
  - el ejemplo de TDD decía "D15", y hay dos D15 distintos en esta bitácora.
- Esta bitácora:
  - "Cómo levantar el proyecto" no nombraba la migración 05, sin la cual el backend no arranca;
  - "Pendientes generales" todavía decía "informe V8";
  - 4 capturas de terminal con totales viejos de pruebas quedaron marcadas como "ya no sirve".

**Fechas de los commits:** `git log` muestra los commits de la nube en hora UTC. En hora de Lima, los de RF12 a TAP e IPI son del **02/11 por la noche** (21:17 a 21:57) y los de B1 a B9, del 03/11. En esta bitácora esa sesión figura como "03/11". En el Anexo E se usa la fecha de cada commit en hora de Lima.

---

## Informe vBeta con control de cambios (17/11) ✅

El equipo pidió que Claude aplique en el informe todo lo de `PLAN_INFORME.md` (antes el informe lo redactaba solo el equipo). Resultado: [docs/ProyectoFinal_Integrador_vBeta.docx](docs/ProyectoFinal_Integrador_vBeta.docx). **La vAlpha no se tocó.**

- **Con control de cambios de Word** (autor "Claude"): cada frase cambiada se ve tachada y con el texto nuevo. Son unos 200 reemplazos, 90 filas de tabla y 27 párrafos nuevos (I69 a I75, I73 e I74.3).
- **Se rehicieron con los datos del código:**
  - la Tabla 34 (306 y 76 pruebas), la 35 de permisos y la 36 de librerías (versiones comprobadas en el `.jar`);
  - las filas nuevas de las Tablas 32, 47, 51, 52 y 58 (todos los commits del 27/10 al 10/11, con fecha de Lima) y del Anexo G;
  - el Gantt, recalculado con las horas de la EDT (92 %, como propuesta).
- **Tablas nuevas:**
  - casos de prueba de caja negra (19 casos, sin "Resultado obtenido": lo llena el equipo);
  - la tabla `auditoria_inventario` en el diccionario.
  - Sus títulos usan el mismo campo SEQ de Word, así que se renumeran con F9. Las menciones a tablas en el texto se corrigieron con la numeración nueva.
- **Se repuso la "Conclusión general"**, que la vAlpha había borrado (se recuperó de la V8 en git y se actualizó).
- **22 comentarios de Word** marcan lo que no se puede hacer desde el código: figuras para rehacer o agregar, la ecuación de 2.2.6 y los pasos finales (F9, aceptar los cambios).
- **Cómo se hizo:** un script de Python (lxml) que desarma la vAlpha, cambia cada frase marcándola con `w:del` y `w:ins`, y la vuelve a armar. Se validó con el validador de la skill de Word: todas las validaciones pasan, cada cambio está marcado y no se perdió ninguna imagen. No hay LibreOffice en la PC, así que no se vio en PDF: **hay que abrirla en Word y revisarla**.
- **Lo que falta (equipo):** I76 de `PLAN_INFORME.md`.

---

## Caja negra, figuras y capturas (17/11, noche) ✅

**Sistema usado:** el `.jar` armado con el código de GitHub (`origin/main` = `4742236`, del 11/11), compilado en una copia aparte (`git worktree` en una carpeta temporal), porque la copia local estaba un commit atrás y tenía cambios sin commit. Contra Neon y con el horario de prueba `APP_HORARIO_APERTURA=00:00` y `APP_HORARIO_CIERRE=23:59`, porque fue de noche (el código no cambia).

**⚠️ Para el equipo:**
- La copia local de `main` está **un commit atrás** de GitHub (`4742236`). Antes de hacer `git pull`, guarden o hagan commit de los cambios locales: `BITACORA.md` cambió en los dos lados.
- El commit `4742236` dice que 3 pruebas viejas de `LibroDaoTest` fallan porque "Clean Code" ya no está en Neon.

**Casos de caja negra (Tabla 35 de la vBeta):** se probaron los 19 por la pantalla con Chrome automatizado (puppeteer-core en una carpeta temporal, fuera del proyecto).
- Todos cumplen.
- CP04 rechaza la contraseña con "La contraseña no cumple los requisitos de seguridad".
- CP19 lo frena el frontend con "Escriba cuántos ejemplares contó (0 o más)".
- Las capturas están en [docs/capturas/2026-11-17/caja-negra/](docs/capturas/2026-11-17/caja-negra/).

**Datos que quedaron en Neon (son de la prueba):**
- préstamos #330 a #334 (devueltos al final);
- #332 *El contrato social* devuelto dañado (el admin repuso el stock a 1);
- incidencias #145 (Valeria, daño + suspensión cancelada) y #146 (pepe grillo, retraso + multa pagada);
- reservas #107 a #109 (canceladas);
- la reserva #23 eliminada (CP18);
- dos conteos de auditoría (Core Java coincide, Sapiens no) y el TAP de los préstamos hechos por la pantalla.
- Diego quedó bloqueado 15 minutos (CP02) y se desbloquea solo.

**Observación (no se cambió el código):** `GET /api/libros` no vence las reservas: el catálogo puede mostrar un libro "reservado" con stock 0 aunque su reserva ya venció, hasta la siguiente operación con reservas o préstamos (pasó con *Cien Años de Soledad*). **Arreglado el 24/11 (D26).**

**Figuras:**
- **Código:** se armaron desde los archivos reales, con sus números de línea.
- **Diagramas:** se dibujaron con HTML y SVG (sin herramientas externas).
- **Pantallas:** son capturas del sistema.
- Todo está en [docs/capturas/2026-11-17/figuras/](docs/capturas/2026-11-17/figuras/). Detalle en I77 de `PLAN_INFORME.md`.

---

## Semana 15: comprobante del préstamo y constancia de la reserva en PDF (24/11) ✅

**Por qué:** en la semana 15 el profe pidió tres reportes en PDF: el de **una operación individual**, uno por fechas y uno de indicadores. El sistema tenía los 9 reportes, pero todos eran **listados** por fechas: no había un documento de una sola operación. El profe lo explicó con un ejemplo: "el paciente necesita el documento de **su propia** cita; un listado general no cumple". Resumen de la clase en `docs/clases/s15integradorresumen.txt`; tareas C30, C31 y D23 de `PLAN_CODIGO.md`.

**Qué se hizo:**

| Qué | Cómo | Archivos |
|---|---|---|
| **Comprobante del préstamo** (C30) | PDF de media hoja (A5) con el N° del préstamo, el prestatario y su DNI, el libro y su ISBN, el encargado, el inicio, la hora límite, si se amplió, la devolución ("Pendiente" si el libro sigue en sala), el estado físico y el estado. Al final, una nota que depende del estado: en curso recuerda las reglas (3 h, cierre a las 20:00, ampliación); anulado dice que es una eliminación lógica; devuelto dice que el préstamo terminó | `service/ComprobanteService.java` (nuevo) |
| **Constancia de la reserva** (C31) | El mismo diseño: prestatario, DNI, libro, ISBN, fecha de la reserva, estado y "Recoger hasta". Si la reserva está en la cola, muestra el puesto en lugar de la fecha | `ComprobanteService.constanciaReserva` |
| Endpoints | `GET /api/prestamos/{id}/comprobante` y `GET /api/reservas/{id}/constancia`. Los pueden usar **los tres perfiles**; el prestatario **solo los suyos** (si pide el de otro, 403, con la misma regla de "Mis préstamos" y las reservas). Si no existe, 404. La cabecera de descarga la arma `ContentDisposition`, de Spring | `PrestamoController`, `ReservaController`, `PrestamoService.obtenerIdPrestatario` |
| Pantallas | **Comprobante:** después de registrar el préstamo ("Descargar comprobante (PDF)"), en Préstamos activos del encargado y del admin, en el Historial (los dos perfiles) y en Mis Préstamos. **Constancia:** después de reservar (prestatario, también en la cola, y encargado en ventanilla), en Mis Reservas y en la pestaña Reservas del encargado y del admin | `registrar-tab`, `activos-tab`, `historial-prestamos`, `prestamos-tab` (admin), `user-catalog`, `reservas-tab`, `reservas-admin-tab` |
| La descarga en el frontend | Estaba dentro de `ReporteService`. Ahora es `guardarArchivo` en `utils/descarga.ts` y la usan los reportes, los comprobantes y las constancias (sin copiar el código) | `utils/descarga.ts` (nuevo), `reporte.service.ts`, `prestamo.service.ts`, `reserva.service.ts` |
| D23 | Los comentarios de `ReporteController` y `ReporteService` decían 8 tipos de reporte: son 9 (faltaba `pordia`) | `ReporteController`, `ReporteService` |
| Estilos del prestatario | Al agregar los botones, el LESS de `user-catalog` pasó el límite de 12 kB por componente (aviso del build, por 573 bytes). Se sacó el bloque `.card-action` del anidado: el CSS ya no repite 6 clases delante de cada botón. Se ve igual y el build volvió a salir **sin avisos** | `user-catalog.component.less` |

**Sin librerías nuevas:** el PDF lo arma **OpenPDF**, que ya se usaba en los reportes, y las pruebas leen el texto del PDF con `PdfTextExtractor`, que viene en OpenPDF. Se usan el mismo color marrón y el mismo formato de fecha de los reportes (`ReporteService.COLOR_MARRON` y `FORMATO_FECHA`, que dejaron de ser `private`). Va en una clase aparte para no agrandar más `ReporteService`, que es de listados (la S de SOLID).

**Primero la prueba** (todas en rojo antes del código):
- [ComprobanteServiceTest](backend/src/test/java/com/alejandria/biblioteca/service/ComprobanteServiceTest.java) (8): lee el texto del PDF y revisa los datos del préstamo en curso, devuelto, anulado y vencido, la reserva pendiente y la que está en la cola, y el 404.
- [ComprobanteEndpointsTest](backend/src/test/java/com/alejandria/biblioteca/seguridad/ComprobanteEndpointsTest.java) (9, contra Neon, solo lee): 401 sin sesión; el encargado y el admin descargan (`application/pdf` y el nombre del archivo); el prestatario descarga **el suyo**; con el de otro, 403; un id que no existe, 404.
- Frontend: [descarga.spec.ts](frontend/src/app/utils/descarga.spec.ts) (3) y 6 más en las pantallas: el botón después de registrar y de reservar, y los botones de las tablas. Tres pruebas que contaban los botones de las reservas se actualizaron para incluir "Constancia".
- **Resultado:**
  - backend: **326** pruebas, pasan 323. Las 3 que fallan son las de `LibroDaoTest` que buscan "Clean Code", que ya no está en Neon (anotado el 11/11; **no es de este cambio**);
  - frontend: **85**, todas pasan;
  - `ng build`: sin avisos.
- **Se vio el PDF de verdad:** un comprobante (préstamo #334) y una constancia (reserva #109) generados con datos de Neon. Se ven las tildes, la tabla y el color.

**Informe:** I79.2 de `PLAN_INFORME.md`.

---

## Pruebas de la búsqueda sin depender de un título fijo (24/11, D24) ✅

**Qué pasaba:** desde el 11/11 fallaban 3 pruebas de `LibroDaoTest` (`buscaPorTitulo`, `buscaPorAutor` y `buscaPorCodigoIsbnConOSinGuiones`), así que la suite completa nunca salía en verde. Si el profe pide correr las pruebas, se ve rojo.

**Por qué:** las tres buscaban el libro "Clean Code". Se consultó Neon (solo lectura): el libro **sigue en la base de datos, pero dado de baja** (`estado_libro = 'baja'`, eliminación lógica, seguramente en una demo). El sistema hace lo correcto, porque un libro dado de baja no sale en el catálogo. Lo que fallaba era la prueba, que dependía de un título fijo.

**Qué se hizo** (solo en la prueba; el código del sistema y Neon no cambian):
- Las tres pruebas eligen en cada corrida un libro que **siga en el catálogo** y lo buscan:
  - por una parte de su título, en minúsculas;
  - por su ISBN, con y sin guion;
  - por el nombre y el apellido de su autor.
- Siguen probando lo mismo, pero ya no se rompen si en una demo se da de baja un libro.
- **Prueba nueva:** `unLibroDadoDeBajaNoSaleAunqueSeBusqueSuIsbn` deja escrito lo que pasó con "Clean Code": aunque se busque su ISBN exacto, un libro dado de baja no aparece.
- Archivo: [LibroDaoTest](backend/src/test/java/com/alejandria/biblioteca/dao/LibroDaoTest.java). Marcador: `D24`.

**Resultado:** backend **327 pruebas, todas pasan** contra Neon (0 fallas, 0 saltadas); frontend **85**, todas pasan.

---

## Semana 16: monitoreo con JConsole, guía y medición de referencia (24/11) ✅

**Por qué:** en la semana 16 el profe pidió, para los anexos: el nombre de la herramienta de monitoreo, una captura completa con **memoria, CPU e hilos** tomada **mientras se usa el sistema**, y la explicación de cada valor. La pestaña Monitoreo (Actuator) ya mostraba las tres métricas, pero solo el valor de un momento. Tarea M1 de `PLAN_CODIGO.md`; resumen de la clase en `docs/clases/s16integradorresumen.txt`.

**Decisión del equipo (24/11):** usar también **JConsole**, sin ponerlo "de frente" en el sistema. JConsole viene con el JDK: no se agregó a la aplicación (ni código ni librería). Se abre en el servidor y se conecta al proceso del `.jar`.

**Qué se hizo** (sin cambiar el código del sistema):
- **[docs/MONITOREO.md](docs/MONITOREO.md)**, una guía nueva con:
  - las dos herramientas y por qué se usan las dos;
  - el paso a paso para conectar JConsole al `.jar` y qué hacer mientras mide (la prueba completa del guion);
  - qué capturar;
  - la tabla de métricas con la unidad, qué indica y cómo leer cada una;
  - de dónde salen los 41 hilos, qué decir en 30 segundos y lo que va en el Anexo G.
- **Medición de referencia, de verdad, el 24/11:**
  - **Condiciones:** el `.jar` armado con el código de hoy, contra Neon, en la PC del equipo (12 núcleos lógicos, unos 23 GB de RAM, G1). Carga: 1.200 consultas seguidas al catálogo y después 4 usuarios a la vez; en total, 1.520 peticiones y 0 errores.
  - **Memoria heap:** 238 MB al arrancar y entre 330 y 400 MB con uso, de un máximo de 5.984 MB (la cuarta parte de la RAM); 540 MB comprometidos.
  - **CPU del proceso:** 11,6 % al arrancar, 0,3 % en reposo y hasta 2,2 % con 4 usuarios (es el % de toda la máquina).
  - **Hilos:** 41, estables (10 de Tomcat para la app, 10 para el monitoreo y el resto de servicio; se vio con `jcmd Thread.print`).
  - **Peticiones:** 198 ms de promedio y la más lenta en 0,88 s, todas en 2 s o menos (RNF03). El recolector de basura pausó 1 vez, 6 ms.
- **Se comprobó que JConsole se puede conectar:** `jcmd`, que usa la misma conexión local que JConsole, respondió con el proceso del `.jar`.
- **Además:** la sección 13 de `GUION_SUSTENTACION.md`, la nota de JConsole en `docs/LIBRERIAS.md` y el texto del Anexo G en I80.1 de `PLAN_INFORME.md`.

**Encontrado al medir (D25, pendiente):** el `Dockerfile` arranca Java sin límite de memoria propio. En Render (512 MB), Java usaría por defecto unos 128 MB de heap, y al arrancar se midieron unos 240 MB usados. Antes de publicar conviene agregar `-XX:MaxRAMPercentage=75` (detalle en `docs/MONITOREO.md`, sección 6).

**Falta (equipo):** las capturas con el sistema en uso (prioridad 15 de "Capturas para el anexo") y anotar sus valores en la Tabla 62 del Anexo G.

---

## Cierre del código: memoria en Render, reservas al día, avisos de VS Code y carga por partes (24/11) ✅

Lo último de código que quedaba en `PLAN_CODIGO.md`. Cada arreglo tiene su prueba, escrita antes y vista en rojo.

| # | Qué pasaba | Qué se hizo | Archivos | Prueba |
|---|---|---|---|---|
| **D25** | El `Dockerfile` arrancaba Java sin límite de memoria propio. En Render (512 MB), Java toma por defecto la cuarta parte para el heap (unos 128 MB), y al arrancar se midieron unos 240 MB usados (ver "Semana 16: monitoreo") | `ENTRYPOINT ["java", "-XX:MaxRAMPercentage=75", "-jar", "app.jar"]`: el heap puede llegar a 3/4 de la memoria del contenedor. Es una opción estándar de Java | `Dockerfile` | `DespliegueTest.elDockerfileLeDaAJavaLaMayorParteDeLaMemoriaDelContenedor` (lee el Dockerfile) |
| **D26** | 🐞 El catálogo mostraba un libro "reservado" con stock 0 aunque su reserva ya había vencido (visto el 17/11 con *Cien Años de Soledad*), hasta que alguien prestaba o reservaba. Lo mismo podía pasar en el reporte de stock, en el dashboard y en "Libros por categoría" | Antes de mostrar stock o estado, se llama a `ReservaService.liberarVencidas()`: las reservas cuya hora de recojo pasó quedan `vencida` y devuelven su ejemplar. Va en los **controllers** (`LibroController`, `ReporteController`, `DashboardController` y `CatalogoController`) por dos razones: `ReservaService` ya usa `LibroService` (al revés sería una dependencia circular), y `ReporteService.generar` es de solo lectura | Los 4 controllers | `ReservasAlDiaTest` (4, con Mockito `InOrder`: primero vence, después lista) |
| **D27** | Los 3 avisos de VS Code de la mañana: dos métodos `@Bean` `public` en `SeguridadConfig` y `@RequestParam("archivo")` con un nombre que ya coincide con el del parámetro | Los `@Bean` quedan sin `public` (Spring no lo necesita) y `@RequestParam MultipartFile archivo`, como los `@PathVariable` del resto del proyecto | `SeguridadConfig`, `ReporteController` | `SeguridadEndpointsTest.laImportacionDeCsvRecibeElCampoArchivo` (el campo `archivo` sigue llegando) |
| **D19** | El aviso de tamaño del paquete del frontend se había subido de 800 a 850 kB (por los datos del idioma `es-PE`) | **Lazy loading de Angular** (`loadComponent`, viene en Angular): el catálogo, el panel del admin y el del encargado se descargan recién al entrar. El guard se revisa antes, así que nadie descarga la pantalla de otro perfil. El paquete inicial bajó de **827,8 a 668,4 kB** (por la red, de 148 a 122 kB) y el aviso volvió a **800 kB** | `app.routes.ts`, `angular.json` | `app.routes.spec.ts` (4) |

**Comprobado con el `.jar` real:**
- trae las 5 partes de Angular (`chunk-*.js`) y las entrega como archivos;
- `/admin` y `/catalogo` siguen entregando `index.html`;
- el catálogo público responde con los 23 libros.

**Resultado:**
- backend **333 pruebas**, todas pasan contra Neon (0 fallas, 0 saltadas);
- frontend **89**, todas pasan;
- `ng build` sin avisos, con el límite original de 800 kB.

**Ojo con la consola:** en PowerShell 5.1, `./mvnw test` puede terminar con código 255 aunque todo pase. Pasa porque Lombok imprime avisos de `sun.misc.Unsafe` por stderr al compilar con el JDK 26. Lo que vale es el `BUILD SUCCESS` y "Failures: 0".

**No se cambió (decisión del equipo):**
- **Spring Boot 4.1.2 → 4.1.3:** VS Code lo sugiere, pero CLAUDE.md pide preguntar antes de cambiar el stack.
- **D21:** la auditoría es por título; funciona y coincide con el informe.

---

## Análisis del código y recortes con librerías (24/11, noche) ✅

El equipo pidió revisar todo el código buscando qué recortar, qué estaba repetido y qué se podía resolver con librerías ya presentes, sin perder la coherencia con el informe.

**Cómo se buscó:**
- con un script, los métodos que nadie llama (backend) y las funciones, campos y clases CSS que no se usan (frontend);
- leyendo los servicios, controllers y pantallas más grandes.

**Resultado del análisis:** no hay código muerto en el backend (lo que aparece "sin uso" son entradas que llama Spring: endpoints, manejadores y filtros). En el frontend solo sobraba la clase `.footer-sub`. Se recortó esto:

| # | Qué había | Qué se hizo | Prueba |
|---|---|---|---|
| **D28** | `AuthService` y `UsuarioService` creaban cada uno su `new BCryptPasswordEncoder()` | Un solo `@Bean PasswordEncoder` en `SeguridadConfig` (la forma estándar de Spring Security), que reciben por el constructor | `SeguridadEndpointsTest.elCodificadorDeContrasenasEsUnoSoloYEsBCrypt` |
| **D29** | "Préstamo en curso = activo o vencido" escrito en 5 lugares | `PrestamoService.EN_CURSO` y `estaEnCurso(prestamo)`; los usan libros, usuarios, incidencias y el comprobante | 2 en `PrestamoServiceTest` |
| **D30** | La respuesta de descarga copiada en 3 controllers (y `ReporteController` armaba la cabecera a mano con texto) | `controller/Descarga.archivo(...)` con `ContentDisposition` de Spring | `SeguridadEndpointsTest.unReporteSeDescargaConSuNombreDeArchivo` |
| **D31** | `LibroService`: "buscar con bloqueo o 404" copiado 3 veces y nombres completos de clase | Un método `bloquear(idLibro)` y `import` normal | Las de `LibroServiceTest` |
| **D32** | 🐞 El nombre del reporte descargado usaba `toISOString()` (hora UTC): de noche salía con la fecha de mañana | `fechaInput(new Date())` (formatDate de Angular, hora local) | `descarga.spec.ts` (con el reloj a las 23:30) |
| **D33** | `user-catalog.html` con `style="..."` copiados (el error de los modales estaba 2 veces igual) y `.footer-sub` sin usar | Las clases que ya existían (`.aviso-vacio`, `.aviso-error`) más una regla `.compacto`; se borró `.footer-sub` | Las de `user-catalog` |
| **D34** | 🐞 **RNF03:** la pestaña Monitoreo marcaba "28 % — No cumple" con un promedio de 570 ms. Micrometer guarda el histograma (cuántas tardaron hasta 2 s) solo de los **últimos 2 minutos**, pero el total es desde el inicio: el % bajaba solo con el tiempo | `service/MonitoreoConfig`: un `MeterFilter` de Micrometer que deja ese histograma sin ventana (cuenta desde que arrancó, igual que el total). Después, la pestaña marcó 95,1 % "Cumple" | 2 en `MonitoreoServiceTest` (con un reloj falso de Micrometer: sin el filtro, a los 10 minutos da 0 %; con el filtro, 90,9 %) |

**Se analizó y no se cambió (con su razón):**
- **MapStruct** para pasar entidades a DTO: sería una librería nueva para poco ahorro (ya descartado el 04/11).
- **Proyecciones de Spring Data** en lugar de los `Object[]` de las consultas nativas: cambiaría 8 consultas y sus DTO, con riesgo, y las figuras del informe muestran esas consultas.
- **Anotaciones propias de Bean Validation** (`@Dni`, `@Correo`) para los 3 DTO de usuario: ahorran poco y agregan 3 clases.
- **Un ayudante de mensajes** para los 7 componentes con `limpiarMensajes()`: obliga a cambiar todas las plantillas y sus pruebas justo antes de la evaluación.
- **Passay** para la contraseña: sería una librería nueva, y la regla ya es una sola expresión con los 5 criterios marcados para la sustentación.

**Resultado:** backend **341 pruebas** y frontend **90**, todas pasan contra Neon; `ng build` sin avisos.

---

## Capturas para el informe y prueba en Firefox (24 y 25/11) ✅

**Cómo se tomaron:**
- en la PC del equipo, con el `.jar` contra Neon;
- Chrome manejado con *puppeteer-core*, instalado en una carpeta temporal fuera del proyecto y con un perfil temporal;
- capturas de **pantalla completa**, con la barra de tareas y el reloj, como pide el profe.

Todo quedó en [docs/capturas/2026-11-24/](docs/capturas/2026-11-24/):

| Carpeta | Qué tiene |
|---|---|
| `sistema/` (16) | La prueba completa del guion (sección 12): préstamo y comprobante; préstamos activos; anular; reserva y constancia; Mis Reservas y Mis Préstamos; reservas e historial del admin; los 5 reportes en PDF (préstamos de hoy, indicadores, préstamos por día, bajas lógicas y stock) y la pestaña Monitoreo |
| `pdf/` | Los PDF descargados en esa prueba (comprobante, constancia y reportes), como evidencia |
| `monitoreo/` (3) | JConsole → Overview, Memory y Threads, **mientras se usaba el sistema** |
| `pruebas/` (4) | Terminales: las 17 pruebas del comprobante, **341** del backend, **90** del frontend y el build con la carga por partes |
| `commits/` (3) | GitHub: la lista de commits y los dos commits del 24/11 abiertos (Anexo E) |
| `figuras/` (11) | Figuras de código con las líneas reales (las 35, 36 y 37 rehechas porque se corrieron sus líneas; el comprobante, D19, D25, D26, D28 y D34) y el diagrama **dia-f69b**, que completa la Figura 69 con las clases nuevas |
| `rnf06-firefox/` | La prueba en Firefox (abajo) |

**Horario de prueba:** fue de noche, así que el sistema se levantó con `APP_HORARIO_APERTURA=00:00` y `APP_HORARIO_CIERRE=23:59`, solo con variables de entorno (igual que el 17/11). No se cambió ningún archivo, y al terminar se apagó ese proceso. Por eso el comprobante dice "sin pasar de las 23:59".

**Datos de prueba en Neon:**
- préstamos #440 (devuelto a las 23:58, a tiempo), #441 y #443 (anulados, para el reporte de bajas lógicas) y #442 (devuelto);
- reservas #145 y #146: canceladas y **eliminadas** (RF17);
- el stock quedó como estaba.

**JConsole (25/11, de 00:00 a 00:02, durante la prueba completa):**
- heap de 115 a 187 MB, 553 MB comprometidos y 6,1 GB de máximo;
- 22 recolecciones de basura en 0,1 s;
- hilos estables entre 47 y 50 (los 41 de siempre más los RMI de la conexión de JConsole);
- CPU con picos de hasta 1 %.
- La pestaña Monitoreo, a la misma hora: 61 peticiones, 0 errores, 623,7 ms de promedio y **95,1 %** en 2 s o menos ("Cumple RNF03", ya con D34).

**RNF06 en Firefox (B6b):** Firefox 160.0.1, con las **22 pantallas** de los 3 perfiles (hoy son 22: el 11/11 se sumó "Libros por categoría") en 1366, 768 y 390 px.
- **66 de 66 sin scroll horizontal ni errores de JavaScript.**
- Hay capturas de escritorio y celular de las mismas 8 pantallas de Chromium, el resultado de cada revisión (`resultado-rnf06-firefox.json`) y una captura de pantalla completa del Firefox del sistema.
- La barra de direcciones con rayas es como Firefox marca que lo maneja un programa.

**Incidentes (corregidos):**
- Dos capturas salieron con **VS Code al frente**, con el chat a la vista (en una se veía la contraseña de prueba): se borraron en el momento, sin usarlas.
- Una vez se tomó por error la ventana del **Firefox personal** del usuario (quedó maximizada): la captura se borró sin abrirla.
- Desde entonces, el script solo captura si comprueba que la ventana correcta quedó al frente (por su título).

---

## Informe vGamma: semanas 15 y 16, capturas y Gantt (25/11, madrugada) ✅

**Qué se hizo:** se creó [docs/ProyectoFinal_Integrador_vGamma.docx](docs/ProyectoFinal_Integrador_vGamma.docx).
- Es una copia de la vBeta con control de cambios: todos los cambios tienen autor "Claude" y fecha 25/11.
- La vBeta no se tocó, igual que el 17/11 con la vAlpha.
- Los cambios del 17/11 que el equipo aún no aceptó siguen ahí. Donde hoy hubo que cambiar texto que ya era una inserción del 17/11, el borrado va **dentro** de esa inserción, como pide Word.
- El validador del skill `docx` dio "All validations PASSED": todo lo que cambió está marcado.

**Lo que entró (I79, I80, I81, I76.7 a I76.9 de `PLAN_INFORME.md`):**

| Dónde | Qué |
|---|---|
| RF01, RF04, RF08 y Tabla de permisos | El comprobante y la constancia en PDF (los tres perfiles; el prestatario, solo los suyos) |
| RNF06 | Resultado de Firefox 160: 22 pantallas, 66 de 66 |
| 2.1.4.5 y Tabla 34 | **341 y 90 pruebas**, con filas nuevas (comprobante 17, reservas al día 4, descarga 4, rutas 4) y "9 reportes"; capturas de las dos ejecuciones |
| SOLID, Autorización, Spring Security, OpenPDF, Actuator, Vitest y Tabla de librerías | `ComprobanteService`, el `PasswordEncoder` único, `MonitoreoConfig`, 341 y 90; figuras de código nuevas |
| Figuras 35, 36 y 37 | Rehechas con las líneas de hoy |
| 3.3 | Figura nueva con las clases agregadas (después de la 69) |
| 3.5 | Capturas del comprobante y de la constancia. Préstamos activos, reservas del admin, Monitoreo, Mis Reservas y Mis Préstamos, con los botones nuevos. **Tabla "reporte pedido → reporte del sistema"** (semanas 15 y 16) y los 5 reportes en PDF |
| Anexo C (Gantt) | Corte en **S16** (rojo), terminadas en verde. 1.6.1 al 100 % (despliegue con el `.jar`), 1.7.1 al 90 %, total **93 %**, con un comentario para que el equipo lo revise |
| Anexo E | 6 filas (0660e3e, 31ee160, e7d3f58, 1aa01ba, db4adaa, b301105). Subsección del **commit de los reportes (e7d3f58)**, con 4 capturas de GitHub |
| Anexo F | Sin Render (el despliegue se presenta con el `.jar`). Figuras 113 a 115 rehechas en **pantalla completa con el reloj de Windows** (25/11, 00:37) |
| Anexo G | Las dos herramientas (Actuator y **JConsole**), fila "Memoria comprometida", 3 capturas de JConsole, la tabla **"Valores obtenidos"** con su interpretación (con un comentario: si el equipo toma su propia captura, cambia los números) y la figura de `MonitoreoConfig` |
| Anexo H | Firefox en pantalla completa |
| Bibliografía | Oracle (s.f.-c), *Using JConsole* |

En total:
- 24 figuras nuevas, 11 imágenes reemplazadas, 2 tablas nuevas y 11 filas;
- tablas y figuras renumeradas (47 menciones del texto corregidas con control de cambios);
- 2 comentarios de Word.

**Capturas nuevas:**
- `docs/capturas/2026-11-24/despliegue/`, de pantalla completa:
  - el empaquetado con `ng build` y `mvnw clean package`;
  - el `.jar` desempaquetado con `tar -xf` (103 librerías);
  - el `index.html` de adentro.
- `commits/github-commits-25-11.png` y `commits/github-commit-recortes-db4adaa.png`.

Antes de cada captura, el script comprueba por el título que la terminal correcta está al frente.

**Cómo se revisó:** la vGamma se pasó a PDF con Word (invisible) y se miraron las páginas que cambiaron. Por ejemplo:
- Tabla 34 en la página 80;
- Gantt en la 197;
- reportes en la 161;
- Anexo E en la 211;
- Anexo F en la 215;
- Anexo G en la 218 y la 219.

**Lo que queda para el equipo:** está en I76 de `PLAN_INFORME.md`:
- aceptar los cambios de la vBeta y de la vGamma;
- actualizar los índices con F9;
- revisar los porcentajes del Gantt;
- I10, I25, I31, I37, I47, I73.7 e I73.8.

---

## Informe vDelta: cambios aceptados, índices al día y guía de las semanas 15 y 16 (25/11, mañana) ✅

**Por qué:** el equipo pidió aceptar todo y una guía en PDF para saber qué se agregó, en qué página está y qué decir.

**Qué se hizo:** se creó [docs/ProyectoFinal_Integrador_vDelta.docx](docs/ProyectoFinal_Integrador_vDelta.docx), de 235 páginas, que es **la versión para entregar**. La vGamma no se tocó y sigue con las marcas, para ver qué cambió.

1. Con Word (invisible) se aceptaron los **840 cambios** de la vBeta y de la vGamma y se quitaron los **8 comentarios**, que eran notas internas. Quedó una marca en el último párrafo del documento, que Word no acepta; se quitó en el XML.
2. Se arreglaron cuatro cosas, sin control de cambios porque la copia ya es la limpia:
   - **Conclusión general:** decía "306 pruebas del backend y 76 del frontend" y ahora dice **341 y 90**. También nombra el comprobante y la constancia en PDF.
   - **Bibliografía (I25), en el orden de APA 7:**
     - ILERNA pasó antes de ISO/IEC/IEEE;
     - *The Apache Software Foundation* pasó a la A, porque APA ordena a los autores institucionales por la primera palabra con significado.
   - **Tabla 61 (Anexo E):** se agregó la fila del commit `8379b8d`.
   - **Gantt:** 1.7.1 pasó al 100 % (en verde), porque el informe quedó cerrado, y 1.7 al 91 %. El total sigue en 93 %.
3. Con Word se actualizaron todos los campos, la tabla de contenido y los índices de figuras y de tablas (lo mismo que **Ctrl+E y F9**). Para comprobarlo se compararon los títulos de las 224 tablas y figuras antes y después: no cambió ninguno.
4. **I47, revisado:** todo lo que nombran la encuesta y las conclusiones existe en el sistema (las alertas de 15 minutos están en `alerta-prestamo.ts`). No hubo que quitar nada.
5. El validador del skill `docx`, contra la vGamma, dio "All validations PASSED".

**Guía para el equipo:** está en `docs/guia_informe_semanas_15_16.pdf`, de 7 páginas, y es local: se agregó al `.gitignore`. Tiene:
- lo que se terminó hoy;
- un mapa de cada pedido de las semanas 15 y 16 y dónde está, en el informe y en el sistema;
- cada cosa nueva, página por página, con qué decir;
- las preguntas probables (despliegue, reportes, monitoreo con los valores de la Tabla 64, commits y Gantt);
- el resumen de la prueba completa.

Las páginas salieron del PDF de la vDelta, con PyMuPDF. Al revisarlas apareció un error de la vGamma: las figuras de código que se rehicieron son las **37, 38 y 39**, no las "35, 36 y 37" que decía la tabla de arriba, porque se corrieron al agregar las Figuras 32 y 33. La guía ya trae los números correctos.

**Lo que queda (equipo):**
- subir al aula virtual, como archivos, el informe vDelta, los programas y el script de la BD (I73.7);
- revisar los porcentajes del Gantt y los números de la Tabla 64;
- I31 (no hay resultados de la encuesta porque no se aplicó);
- I10 e I37, que son opcionales.

---

## Revisión final del profe (25/11) y despliegue en Oracle Cloud (anotado el 27/11) ⏳

**Origen:** `docs/Notas de la semana 16 y 15.docx`. Son las notas del equipo en la revisión del 25/11, de 09:00 a 09:58, con 15 capturas de la clase. El usuario dice que es la última ronda de cambios antes de la exposición final.

**Lo que salió bien en la revisión:**
- Bajas lógicas: el profe pidió eliminar otro registro en vivo. Se dio de baja a Diego Huamán y el reporte pasó de 2 a 3.
- Préstamos: el Total pasó de 10 a 11 al registrar otro préstamo.
- Reservas por fechas: el Total pasó de 2 a 3 al reservar en vivo ("TERCER REPORTE ESTA BIEN").
- JConsole con memoria, hilos, clases y CPU.

**Lo que hay que mejorar** (tareas en la sección 11 de `PLAN_CODIGO.md` e I84 de `PLAN_INFORME.md`):
1. **Monitoreo:** explicar cada número tal como se ve en la captura ("Según el panel, se usó 174,4 MB…"). Revisando la Tabla 64 del informe contra la Figura 135 se encontró una diferencia: la tabla dice 553 MB y 6,1 GB, y la captura, 566,2 MB y 6,3 GB. Es el mismo valor, porque la tabla lo tomó de la pestaña Memory, que está en kbytes, pero el número del texto tiene que ser el que se ve en la figura. → I84.1.
2. **Despliegue:** decir qué se distribuye (solo el `.jar`), dónde está la BD (Neon, AWS São Paulo, `sa-east-1`), los recursos mínimos con cifras y cómo entra el cliente. El profe dijo "mejorar". → I84.2 e I84.3.
3. **Cliente:** el profe quiere que el cliente entre con un **acceso directo** que abre la página, sin instalar nada, con el sistema en la nube. El usuario eligió **Oracle Cloud** en lugar de Render. → O1, O2 y O3.

**Hecho el 27/11:**
- El guion tiene las preguntas del 25/11 y sus respuestas: §11 (servidor, distribución, BD y recursos), §12 ("anulado, anulado, inactivo", Total, eliminar otro en vivo y por fechas con Reservas) y §13 (los 9 valores de la Figura 135, uno por uno).
- Sin cambios en el código ni en la BD.

**Informe vEpsilon (27/11).** Es una copia de la vDelta con control de cambios (autor "Claude"); la vDelta no se tocó. Tiene 20 marcas.
- **Anexo G, Tabla 64:** cada valor, tal como se ve en la Figura 135:
  - Used 186,9 MB y Max 6,3 GB;
  - Committed 566,2 MB;
  - Live 47, Peak 50 y Total 54;
  - Loaded 21.910, Unloaded 0 y Total 21.910;
  - CPU 0,1 %.
  - Se explica qué es Max (la cuarta parte de los 24 GB de RAM), Peak, Total y Unloaded.
  - El párrafo de antes de la tabla dice "según el panel…" y nombra las tres métricas pedidas.
- **Anexo F:**
  - Neon está en AWS São Paulo (`sa-east-1`);
  - se distribuye un solo archivo, el `.jar`, más las variables de entorno, y al cliente no se le instala nada;
  - Tabla 62: los mínimos del servidor (1 núcleo, 1 GB de RAM y 200 MB de disco) y del cliente.

**Oracle Cloud (27/11):**
- **Región Santiago.** Oracle había borrado las VM viejas por inactividad.
- **Sin capacidad gratis:** "Out of capacity" en la Micro y en la A1. La cuenta se pasó a **Pay As You Go**; lo Always Free sigue gratis y hay un presupuesto con alerta de US$ 1.
- **VM:** **A1.Flex** (1 OCPU Arm y 6 GB) con **Ubuntu 24.04**, hora de Lima y **Java 21** (OpenJDK 21.0.13).
- **El sistema como servicio** (`/etc/systemd/system/biblioteca.service`):
  - corre con su propio usuario `biblioteca`, desde `/opt/biblioteca`, con `-Xmx1g`;
  - `Restart=always`: arranca solo con la VM y se reinicia solo si se cae;
  - las credenciales de Neon van en `/opt/biblioteca/.env`, con permisos 600 (nunca en git).
- **Medido en la VM (27/11):**
  - arranca en 26 s;
  - la conexión con Neon está UP;
  - el proceso usa **423 MB de RAM** recién arrancado (con eso se sostiene el mínimo de 1 GB del Anexo F).
- **HTTPS:** Caddy 2.6.2 (de los repositorios de Ubuntu; es un programa del servidor, no una librería del código), con el certificado gratis de Let's Encrypt en `<IP>.sslip.io`. Recibe en los puertos 80 y 443 y pasa todo al `.jar` en 127.0.0.1:8080.
  - El firewall de Ubuntu ya tiene abiertos el 80 y el 443.
  - **28/11:** el usuario abrió 80 y 443 en la *Security List* de Oracle. Caddy obtuvo el certificado de Let's Encrypt en 15 s. **El sistema está publicado en `https://129-151-108-104.sslip.io`** (HTTP 200 desde afuera; `http://` redirige a `https://`).
  - **28/11:** se subió el `.jar` con el commit de Rosa (`74a5a84`, migración 06). Antes pasaron las **342 pruebas** contra Neon (341 + 1 de Rosa), con BUILD SUCCESS. El servicio volvió a estar arriba en 35 s y usa 418 MB de RAM.
- **La llave SSH:** se había dejado en `backend/` y se movió fuera del proyecto. `*.key` y `*.pem` se agregaron al `.gitignore`.

**Otro:** `docs/Notas de la semana 16 y 15.docx` se agregó al `.gitignore`, porque tiene chats y capturas de la clase y el repo es público.

**Lo que dijo Gianfranco a las 09:50** (confirmado el 27/11): el sistema se pasa a un servidor en la nube para que el cliente entre sin instalar nada, y del lado del servidor todo queda listo en Oracle Cloud, siempre encendido.

**Por confirmar (equipo):** qué quiso decir "el tercero (indicadores) capítulo 4".

### 🐞 Error en el servidor publicado: "Invalid CORS request" (28/11) ✅

**Qué pasaba:** desde el navegador fallaba **todo envío**: registrarse, iniciar sesión, prestar o reservar. El registro solo decía "Error al registrar usuario". Las pantallas y las consultas (GET) sí cargaban.
- Lo encontró una persona de prueba que se registró desde el celular.
- En la PC nunca pasó, porque ahí todo es `http://localhost`.

**Por qué:**
- Caddy recibe por `https://` y le pasa la petición al `.jar` por `http://`, dentro del servidor.
- El navegador manda `Origin: https://…`, y Spring creía estar en `http://…`. Lo tomaba como otro sitio, que no estaba en `app.cors.origenes`, y respondía 403 sin `{"mensaje"}`.
- Por eso la pantalla mostraba el texto genérico.

**Arreglo (sin cambiar el código):** dos variables de entorno del servicio, en `/etc/systemd/system/biblioteca.service.d/seguridad.conf`:
- `SERVER_FORWARD_HEADERS_STRATEGY=native`: Java confía en `X-Forwarded-Proto` de Caddy;
- `APP_CORS_ORIGENES=https://129-151-108-104.sslip.io`.

**Comprobado:**
- un POST con el `Origin` de la página llega al sistema y responde 401 "Credenciales incorrectas" (con un correo falso);
- un POST con `Origin` de otro sitio sigue en 403.

### Seguridad del servidor (28/11) ✅

**Auditoría.** Antes de cambiar nada se midió esto:
- en un día hubo **813 intentos de entrar por SSH** desde bots ("Invalid user admin", etc.). No pasan, porque SSH solo acepta la llave;
- había 15 actualizaciones pendientes, y el servidor pedía reinicio;
- Java escuchaba en `*:8080` y `rpcbind` en el 111. Los frenaban los firewalls, pero no hacía falta que escucharan;
- las pantallas no tenían cabeceras de seguridad (la API sí, porque las pone Spring);
- `npm audit`: 2 avisos "high". Los de `@angular/router` solo afectan el renderizado en el servidor (SSR), que no se usa; el de `zod` no corre en el servidor. Se dejan para después de la evaluación.

**Hecho:**
- **El servicio** (en el mismo `seguridad.conf`):
  - `SERVER_ADDRESS=127.0.0.1`: Java solo escucha dentro del servidor;
  - `NoNewPrivileges`, `PrivateTmp`, `ProtectSystem=strict`, `ProtectHome` y `ReadWritePaths=/opt/biblioteca/logs`: aunque hubiera una falla en Java, no puede tocar el resto del sistema.
- **Caddy:**
  - HSTS de un año, `nosniff`, `X-Frame-Options: DENY` y `Referrer-Policy`;
  - se quitó la cabecera `Server`;
  - compresión gzip.
- **`rpcbind` apagado** y **SSH sin `X11Forwarding`**, comprobado con `sshd -t` antes de recargar.
- **fail2ban** para SSH: 5 intentos fallidos en 10 minutos → la IP queda baneada 1 hora.
- **`apt upgrade`** (0 pendientes) y **reinicio**. El sistema volvió solo en 72 segundos, sin intervención.

**Desde internet, después del reinicio:**
- abiertos solo el 22, el 80 y el 443; cerrados el 111, el 8080, el 8081 y el 5432;
- `biblioteca`, `caddy` y `fail2ban` activos.

**Queda para el equipo:**
- no mostrar la contraseña de prueba en la exposición ni en las capturas;
- activar la verificación en dos pasos en Oracle, Neon y GitHub;
- después de la evaluación, cambiar la contraseña del admin (`backend/herramientas/CambiarContrasenaPrueba.java`) y apagar la VM cuando termine el curso.

**Si en la demo alguien bloquea al admin** (3 contraseñas malas): `sudo systemctl restart biblioteca`. Los bloqueos se guardan en memoria (Guava), así que se borran al reiniciar.

### Usabilidad: ver la contraseña, teclado numérico y autocompletar (28/11, U1) ✅

Lo pidieron personas que probaron el sistema publicado: no había cómo ver la contraseña mientras se escribía. Se revisaron las pantallas buscando otros detalles parecidos. Primero se escribieron las pruebas (12 nuevas, que fallaban) y después el código. Solo cambia el frontend: ni el backend ni la BD.

| Qué | Dónde | Cómo |
|---|---|---|
| Botón **"Ver / Ocultar"** en los 5 campos de contraseña | Login; registro (un solo botón para la contraseña y su confirmación, para compararlas); admin → Usuarios (registrar encargado y restablecer contraseña) | Una señal (`verContrasena`, `verContrasenas`, `verContrasenaEncargado`, `verContrasenaNueva`) cambia `[type]` entre `password` y `text`. El botón es `type="button"`, así que no envía el formulario. Tiene `aria-controls` y `aria-label` para los lectores de pantalla. Al abrir "restablecer" para otra persona, la contraseña vuelve a empezar oculta |
| **Teclado numérico** en los DNI | Registrar préstamo, reservar en ventanilla, incidencias, historial, registrar encargado y editar usuario (el registro ya lo tenía) | `inputmode="numeric"`: en el celular o la tablet se abre el teclado de números |
| **Autocompletar** | Login: `username` y `current-password`. Registro: `given-name`, `family-name`, `email` y `new-password` | El navegador ofrece guardar la contraseña y llenar los datos |
| En el celular, los campos del registro ocupan **todo el ancho** | `register.component.less` | Antes quedaban angostos (se veía en la captura del celular) |

- **Estilo:** el del botón va una sola vez en `styles.less` (`.btn-ver-contrasena`); en el panel del admin se usa `input-group` de Bootstrap. No se agregó ninguna librería: el botón dice "Ver" con texto, sin íconos.
- **Pruebas:** `login.component.spec.ts` y `register.component.spec.ts` son nuevas; también hay casos nuevos en `usuarios-tab` y `registrar-tab`. **103 pruebas del frontend, todas pasan** (eran 91: las 90 del 24/11 y 1 de Rosa). `ng build`: 670,85 kB.
- **Comprobado en el servidor publicado,** con Chrome imitando un celular (390 × 844) y una PC. Capturas en `docs/capturas/2026-11-28/usabilidad/`.
- **Marcador de búsqueda:** `ver contraseña`.

### Revisión final: tercer commit, despliegue, empaquetamiento y entrega (29/11) ✅

Pedidos del usuario para la exposición del lunes 30/11 (la última ronda de cambios):

- **Tercer commit = los 6 reportes (Anexo E).**
  - Se verificó con git qué commit subió cada programa de reportes: `e7d3f58` (comprobante y constancia), `bec3b25` (por fechas, indicadores, bajas, stock y tiempos), `269d4c7` (indicadores TAP e IPI), `4742236` (préstamos por día) y `74a5a84` (bajas por fecha de baja).
  - En el informe, el tercer commit va justo después del segundo; el de pruebas (`9f2e698`) pasa a llamarse "Commit de pruebas (semana 13)".
- **Despliegue y empaquetamiento, separados (Anexo F).**
  - El profe pidió no mezclarlos. El despliegue explica solo qué va en el servidor y qué en el cliente y los recursos mínimos de cada lado, ahora con el servidor de Oracle Cloud.
  - El empaquetamiento tiene sus dos capturas principales, en pantalla completa con la fecha y la hora (29/11, 09:18):
    - la **primera**: el paquete generado y, superpuesto, el HTML que hace referencia a él (`abrir-sistema.html`);
    - la **segunda**: los archivos extraídos del `.jar` (BOOT-INF, META-INF con MANIFEST.MF, y org) junto al paquete y al HTML.
  - Las capturas están en `docs/capturas/2026-11-29/despliegue/`.
  - No se usó el HTML del tutorial, porque llamaba a `localhost:8081/actuator`, que solo responde dentro del servidor: en el navegador fallaría.
- **Entrega para el profe.** El profe quiere recibir solo el `.jar`, pero sin las credenciales de Neon no arranca. Se armó una carpeta comprimida, **fuera del repo**, con:
  - el `.jar`;
  - el `.env`;
  - `iniciar.bat` (doble clic: arranca y abre el navegador);
  - `abrir-sistema.html`;
  - un `LEEME.txt` (requisito: Java 21).

  Se probó: arranca en 10 s conectado a Neon.
- **Coherencia con la migración 06 (Rosa, `74a5a84`).** El diccionario de datos del informe no tenía `fecha_baja` (libro y usuario) ni `fecha_anulacion` (préstamo); se agregaron. La Tabla 62 dice "migraciones 01 a 06".
- **Informe:** `docs/ProyectoFinal_Integrador_vZeta.docx`, con control de cambios sobre la vEpsilon. Antes de dejarlo, se probó aceptando todo en una copia.
  - 🐞 Al mover una leyenda de figura con su campo SEQ, el campo borrado quedaba vivo y corría la numeración de todas las figuras en uno. Se arregló sacando el texto del campo antes de marcarlo como borrado.
  - Comprobado: con todo aceptado, 235 páginas y las figuras numeradas como las cita el texto.
- **Monitoreo (M2), preparado pero sin correr.**
  - Hay un simulador de uso y un orquestador que levantan el `.jar` local, conectan JConsole (con el clic en "Insecure connection"), simulan unos 80 minutos de uso con los 6 reportes a horas planificadas, anotan la hora exacta de cada acción y capturan la pantalla completa.
  - Espera las credenciales de un encargado de prueba. Crear la cuenta directo en Neon fue bloqueado por el sistema de permisos, y se respetó.

### Monitoreo con los seis reportes, informe vEta y prototipo (29/11, noche) ✅

- **Medición (M2), de 22:32 a 23:50.**
  - Montaje: el `.jar` local se conectó a Neon con el horario de prueba (00:00 a 23:59) y JConsole se conectó a su proceso.
  - Uso simulado:
    - 5 minutos de reposo y dos rondas de 35 minutos, con un encargado y un prestatario de prueba;
    - cada ronda: préstamo con su comprobante, reportes por fechas, indicadores, máximos/mínimos/promedios, anulación con el reporte de registros eliminados, stock, Excel, y una reserva con su constancia, su cancelación y la devolución;
    - la ronda 2 cerró con una ráfaga de 30 reportes.
  - Resultado: 70 acciones anotadas con su hora, **sin errores del servidor**. Las 41 acciones medidas respondieron en menos de 2 s; la más lenta fue la de los indicadores, con 1,86 s.
  - Hubo 2 respuestas 401, que son la regla de seguridad: la sesión del prestatario se cerró a los 15 minutos sin actividad, la simulación volvió a iniciar sesión y siguió.
- **Qué causó cada cambio de las gráficas.** Se obtuvo cruzando la posición de cada punto de la captura con la hora de cada acción:

  | Hora | Acción | Efecto |
  |---|---|---|
  | 22:32 | Arranque de la medición | CPU 3,6 % |
  | 22:37 | Primer préstamo con su comprobante | CPU 1,1 %; el recolector baja el heap de 343 a 150 MB |
  | 23:02 | Primer Excel | Apache POI carga unas 1.800 clases; CPU 5,8 %, visible en la captura de respaldo de las 23:12 |
  | 23:42 | Ráfaga de 30 reportes | El heap sube unos 34 MB |
  | 23:50 | Sin uso | El recolector baja el heap a 131 MB |

  Según el panel final: Used 386,2 MB, Committed 503,3 MB, Max 6,3 GB; Live 48, Peak 50, Total 100; 23.624 clases. Hubo 0 recolecciones de la generación antigua, es decir, no hay fuga de memoria.
- **Capturas:** `docs/capturas/2026-11-29/monitoreo/`, todas de pantalla completa con la fecha y la hora:
  - Overview a las 23:48;
  - Memory y Threads a las 23:50;
  - la captura de respaldo de las 23:12, donde se ve el pico de CPU.
- **Informe vEta** (`docs/ProyectoFinal_Integrador_vEta.docx`): la vZeta con todos los cambios aceptados, los campos actualizados y los índices al día (239 páginas).
  - Anexo G: las Figuras 135 a 137 tienen las capturas nuevas (sin agregar figuras, así no se corre la numeración); la Tabla 64 y el texto, los números de esta medición; y un párrafo nuevo, "Qué pasó en cada momento".
  - Tabla 62: el rango de memoria (de 131 a 386 MB).
  - También tiene la bibliografía nueva y la sección 2.1.7, que suma Oracle Cloud, Caddy y JConsole.
- **Guía de la exposición del monitoreo:** `docs/guia_monitoreo_exposicion.pdf`. Dice, página por página, qué mostrar y qué decir, qué significa cada número de JConsole y las preguntas probables del profe.
- 🐞 **Prototipo de Pencil** (`Prototipo_Sistema/`): abierto con doble clic en Chrome, el menú de las 7 pantallas salía vacío.
  - Causa: Chrome no deja exportar un canvas con imágenes `file://` (error "Tainted canvases may not be exported").
  - Arreglo: `Resources/script.js` usa la imagen original cuando el canvas falla.
  - Se probó con Chrome sin ventana: 0 errores y las 7 miniaturas.
- **README:** ahora incluye el sistema en línea en Oracle Cloud, el informe final, la guía, el prototipo, la migración 06, las pruebas (342 y 103) y el monitoreo con JConsole.

### Observaciones de los compañeros en el servidor y datos para la demo del 02/12 (01/12, noche) ✅

- 🐞 **"Error sin detalle al crear una cuenta"**: era el bug de CORS del 28/11 (ver "Invalid CORS request"), que ya estaba arreglado.
  - Por qué salía sin detalle: el formulario muestra el `mensaje` del JSON que responde el backend (`mensajeDeError`). El rechazo de CORS de Spring responde texto plano ("Invalid CORS request"), sin `mensaje`, y por eso salía el genérico "Error al registrar usuario".
  - Comprobado en vivo el 01/12: un DNI de 3 dígitos responde 400 "El DNI debe tener 8 dígitos" y una contraseña débil, 400 con los requisitos. Desde el arreglo hubo un registro (30/11, 18:52) y salió bien. No hizo falta cambiar código.
- **Consulta de una tabla: pestaña "Autores" del admin** (sugerencia de los compañeros). Antes, la consulta de una tabla era solo el historial del prestatario ("Mis préstamos").
  - Backend: `AutorDao.consultarAutores` (SQL nativo, **solo la tabla `autor`**, con `ILIKE` en el nombre, el apellido o la nacionalidad), `AutorDTO`, `LibroService.consultarAutores` y `GET /api/autores/consulta?texto=` en `CatalogoController` (admin y encargado; el prestatario recibe 403).
  - Frontend: `tabs/autores/` con el buscador y la tabla de 4 columnas, al lado de "Libros por categoría" (la de dos tablas).
  - No cambia la BD: la tabla `autor` ya existía (30 autores en Neon).
  - Pruebas: `AutorDaoTest` (3, contra Neon), 1 en `SeguridadEndpointsTest` (403 / 200 y el filtro "peruana") y `autores-tab.component.spec.ts` (3).
- 🐞 **`ColaEsperaBdTest` fallaba** con `uq_usuario_dni`: usaba los DNI fijos 90000001 a 90000003, y el 29/11 la carga del monitoreo registró de verdad a "Prueba Monitoreo" con el 90000002. Ahora la prueba le pide a la BD el primer DNI libre desde el 99000001. No se borró al usuario de prueba, porque sus datos salen en el Anexo G.
- **Préstamos para la demo de Junior (miércoles 02/12, ~09:30)**: `database/datos_demo_prestamos_02_12.sql`, ejecutado en Neon el 01/12 a las 22:00.
  - No es una migración: no cambia ninguna tabla (la 06 ya estaba), solo agrega filas.
  - 3 **vencidos** (#510, #513 y #514: Lucía, Andrés y Camila, prestados el 01/12 en la tarde) y 3 **activos** (#509, #511 y #512: Juan Estudiante, Sebastián y Valeria, del 02/12 de 08:15 a 08:40, con límite de 11:15 a 11:40). Después de las 11:15, el sistema los pasa solo a `vencido`.
  - Cumple las reglas: 3 h sin pasar de las 20:00, cada uno descuenta 1 del stock, prestatarios activos y sin sanción, sin TAP inventado. Se puede volver a correr: no duplica nada (comprobado).
  - Además quedan 2 vencidos de "pepe grillo" (#503 y #504), que registraron los compañeros el 01/12.
- Pruebas: **346 del backend** (antes 342) y **106 del frontend** (antes 103), todas pasan contra Neon.
- ✅ **Publicado en Oracle** (01/12, 22:21; a pedido del usuario): el servicio arrancó en 23 s, la página responde 200, `/api/autores/consulta` sin sesión da 401 y el registro devuelve sus mensajes. El reinicio también desbloqueó al admin y al encargado.

### Botones de las tablas ordenados (01/12, noche) ✅

- **Qué pasaba** (lo notó el usuario en el servidor): cada botón medía según su texto, de 42 a 108 px. En Usuarios, "Editar" y "Contraseña" se corrían a la derecha cuando el tercero era "Reactivar" (más corto que "Dar de baja"), porque la celda estaba alineada a la derecha. En Libros y en Préstamos activos, los botones se partían en filas de distinto largo. Daba fatiga visual.
- **Arreglo, solo de estilo** (no cambia ningún botón, texto ni acción): una clase compartida, `acciones-tabla`, en `styles/bootstrap-paneles.less`. Pone los botones en una cuadrícula (CSS grid) de columnas del mismo ancho: 5,75 rem, o 7 rem con `ancho-grande` para "Comprobante", "Cambiar fecha" y "Registrar pago". Los anchos se eligieron midiendo cada botón en Chrome.
  - Usuarios: 3 columnas, alineadas a la izquierda.
  - Libros: uno debajo del otro, del mismo ancho.
  - Préstamos activos del encargado: 2 × 2.
  - Reservas del admin: "Cambiar fecha", "Cancelar"/"Eliminar" y "Constancia", siempre en la misma columna (`en-col-2`, `en-col-3`).
  - Reservas e incidencias del encargado: ya no hay filas corridas.
- Prueba: `usuarios-tab.component.spec.ts` comprueba que cada fila lleva sus 3 botones en la cuadrícula. **107 pruebas del frontend** y 346 del backend, todas pasan. Se revisó con una maqueta hecha con el CSS compilado.
- ⏳ El `.jar` está armado, pero falta publicarlo en Oracle y subirlo a GitHub: el clasificador pide el pedido explícito del usuario.

## Marcadores para la sustentación

En el código hay comentarios con estas palabras clave. En VS Code, **Ctrl+Shift+F** busca en todo el proyecto (Ctrl+F solo en el archivo abierto). Van sin tildes para que la búsqueda no falle.

| Pregunta del profe | Buscar |
|---|---|
| ¿Cuáles son los perfiles? | `perfiles` |
| ¿Dónde está el primer / segundo / tercer perfil? | `perfil 1` (admin), `perfil 2` (encargado), `perfil 3` (prestatario) |
| ¿Dónde se crea el administrador / el prestatario? | `crear perfil` (admin y encargado en el script SQL; prestatario en `AuthService.registro`) |
| ¿Cómo sabe el sistema qué perfil es? | `detectar rol` |
| ¿Dónde se valida la contraseña? | `regla contra` (backend y frontend) |
| ¿Dónde está cada criterio de la contraseña? | `criterio 1` … `criterio 5` |
| ¿Dónde están las contraseñas? | `contras en bd`, `bcrypt:` |
| ¿Cómo funciona el login? | `proceso login`, `token:` |
| Autorización: ¿qué puede hacer cada perfil? | `autorizacion`, `permisos admin`, `permisos encargado`, `permisos prestatario` |
| ¿Cuál es la ruta del CRUD? | `ruta crud` |
| CRUD de libros | `crud libro adicionar`, `crud libro consultar`, `crud libro actualizar`, `crud libro eliminar` |
| ¿Qué datos del libro registran? | `datos del libro` |
| CRUD de préstamos (el del negocio) | `crud prestamo adicionar`, `crud prestamo consultar`, `crud prestamo actualizar`, `crud prestamo eliminar` |
| Consulta de una tabla | `consulta una tabla` (backend y pantalla "Mis préstamos"; desde el 01/12 también la pestaña "Autores" del admin: `AutorDao.consultarAutores`) |
| Consulta de dos tablas (JOIN) | `consulta dos tablas` |
| ¿Por qué la eliminación es lógica? | `eliminacion logica`, `por q logica` |
| ¿Dónde está la eliminación física? | `eliminacion fisica` (reservas canceladas o vencidas) |
| ¿Cómo se actualiza el stock / estado del libro? | `stock automatico`, `estado del libro` |
| Regla de las 3 horas | `3 horas` |
| Sanciones | `sancion activa` |
| Reservas | `reserva crear`, `reserva cancelar`, `reserva actualizar` (RF15) |
| Librerías | `guava`, `logback`, `apache poi`, `commons csv`, `openpdf`, `actuator`, `reporte prestamos` |
| ¿Por qué no usan la hora de la BD? ¿Dónde se fija la hora de Lima? | `hora de lima` (incluye `BibliotecaApplication.fijarZonaHoraria`) |
| ¿Dónde validan el DNI y el correo? | `validar datos` |
| ¿Qué pasa si hay un error? | `manejo de errores` |
| ¿Cuándo se cierra la sesión? | `sesion 15 min` |
| ¿Quién puede llamar a la API? | `cors` |
| ¿La ampliación cuánto suma? | `ampliacion` |
| ¿Dónde están las alertas de 15 minutos? | `alertas 15 min` |
| ¿Qué pasa si devuelven un libro dañado? | `mantenimiento` |
| ¿Dónde está el dashboard y cómo se calculan los indicadores? | `dashboard`, `indicadores` |
| ¿De dónde salen las portadas? | `portadas` |
| ¿Dónde se valida el horario de 8:00 a 20:00? | `horario de atencion` |
| ¿Cómo funciona la cola de espera? | `cola de espera` |
| ¿Dónde se busca por título, autor, categoría o ISBN? | `consulta disponibilidad` |
| ¿Dónde está el historial con filtros? | `historial`, `filtro de fechas` |
| ¿Dónde están los reportes del RF08? | `reportes rf08`, `reporte devoluciones`, `reporte reservas`, `reporte incidencias`, `reporte bajas logicas`, `reporte stock`, `reporte indicadores`, `reporte tiempos`, `reporte por dia` |
| ¿Dónde se crea el encargado desde el panel? | `crear perfil 2` |
| ¿Cómo se evita que un usuario tenga dos perfiles? | `perfil unico` |
| ¿Por qué la contraseña se mide en bytes? | `criterio 1 en bytes` |
| ¿Por qué la lista de libros carga rápido? ¿Qué es el problema N+1? | `entitygraph` |
| ¿Dónde se registran las incidencias y sanciones (RF06)? | `incidencias y sanciones`, `registrar incidencia`, `tipos de incidencia`, `tipos de sancion` |
| ¿Qué pasa cuando termina una suspensión o se paga una multa? | `fin de la suspension`, `pago de multa` |
| ¿Dónde está Spring Security? ¿Cómo se lee el token? | `spring security` (`SeguridadConfig`, `FiltroToken`) |
| ¿Cómo se validan los datos con anotaciones? | `bean validation`, `validar datos` |
| ¿Dónde están los getters de las entidades? | `lombok` |
| ¿Dónde se usa Bootstrap? | `bootstrap` |
| ¿Dónde se editan los datos de un usuario (RF12)? | `editar usuario` (backend y frontend) |
| ¿Dónde se da de baja a un usuario (RF13)? ¿Por qué no se borra? | `eliminacion logica`, `baja logica` |
| ¿Qué pasa con sus préstamos y reservas? ¿Y con su sesión? | `RF13` en `UsuarioService.darDeBaja`, `cerrarSesionesDe` |
| ¿Dónde se filtra la tabla de usuarios? | `gestion usuarios` |
| ¿Cómo se calcula el TAP? ¿Dónde empieza la atención? | `indicadores TAP` (backend y frontend) |
| ¿Cómo se calcula el IPI? ¿Dónde se registra el conteo físico? | `indicadores IPI`, `auditoria inventario` |
| ¿Dónde se edita una reserva (RF15)? | `reserva actualizar` |
| ¿Dónde reserva el encargado en la ventanilla? ¿Quién cancela? | `reserva ventanilla`, `reserva cancelar` |
| ¿Cómo se restablece una contraseña olvidada? | `restablecer contra` |
| ¿Cómo se comprueba el RNF03 (95 % en 2 s)? | `monitoreo RNF03` |
| ¿Con qué monitorean memoria, CPU e hilos? ¿Qué significa cada valor? | `docs/MONITOREO.md` (JConsole y la pestaña Monitoreo); en el código, `MonitoreoService.obtenerResumen` |
| ¿Qué pasa si dos encargados prestan el último ejemplar a la vez? | `ConcurrenciaStockTest`, `buscarParaActualizar` |
| ¿Cómo se despliega? ¿Por qué un solo .jar? | `despliegue` (`FrontendController`, `environment`, `docs/DESPLIEGUE.md`) |
| ¿Por qué `buscarPorAutor` recibe un solo texto? ¿Qué SQL hace cada consulta de libros? | `D14` (`LibroDao`) |
| ¿Y si las 3 horas cruzan la medianoche? | `D20` (`HorarioAtencion.limitarAlCierre`) |
| ¿Por qué las pruebas de la búsqueda no usan un título fijo? | `D24` (`LibroDaoTest`) |
| ¿Cuándo vencen las reservas que nadie recogió? ¿El catálogo muestra el stock real? | `D26` (los 4 controllers), `liberarVencidas` |
| ¿Cuánta memoria usa Java en Render? | `D25` (`Dockerfile`) |
| ¿Por qué el prestatario no descarga el panel del admin? | `D19` (`app.routes.ts`, `loadComponent`) |
| ¿Dónde se crea el BCrypt? ¿Hay uno solo? | `D28`, `bcrypt` (`SeguridadConfig.codificadorDeContrasenas`) |
| ¿Qué es un préstamo "en curso"? | `D29` (`PrestamoService.EN_CURSO`) |
| ¿Cómo se descarga un archivo desde el backend? | `D30` (`controller/Descarga`) |
| ¿Por qué el % del RNF03 cuenta desde el inicio? | `D34`, `monitoreo RNF03` (`MonitoreoConfig`) |
| ¿Dónde está el reporte de una operación (el comprobante)? ¿Quién lo descarga? | `comprobante prestamo`, `constancia reserva` (backend y frontend), `comprobante (s15)` |
| ¿Cómo se descarga un archivo en el navegador? | `descarga (front)` (`utils/descarga.ts`) |

---

## Pendientes generales

Lo que falta está separado en dos archivos locales (no se suben a GitHub):
- [PLAN_CODIGO.md](PLAN_CODIGO.md): errores, reglas, eliminación física, limpieza y sustentación (se trabaja con Claude Code).
- [PLAN_INFORME.md](PLAN_INFORME.md): correcciones del documento, con el diccionario de datos ya corregido y los datos del código para redactar (se trabaja junto con el informe vAlpha, `docs/ProyectoFinal_Integrador_vAlpha.docx`, desde el 10/11; antes la V8).

Cada tarea del código dice si cambia algo en el informe. Esos cambios se anotan en la sección 6 de `PLAN_INFORME.md`, y el detalle de lo que hay que reescribir en la sección 7. Los dos planes se actualizaron el 27/10. El 17/11 se comparó esta bitácora con `PLAN_INFORME.md` (ver "Revisión de la bitácora contra el plan del informe").

- [x] Commit del login (`44597ad`), del CRUD (`263c935`) y de librerías (`f15dd2a`)
- [x] Prioridad 5: `.jar`, README y comentario de `123456`
- [x] Commits del 27/10 en la rama `claude/lucid-galileo-7xcs2c`: `bec3b25` (RF que funcionaban en parte) y `a2fb017` (stock 0)
- [x] Ejecutar `database/migraciones/migracion_03_reserva_cola.sql` en Neon y correr `./mvnw test` contra Neon (27/10: 158 pruebas, todas pasan)
- [x] Commits del 27/10 (noche): hora de Lima, base de datos y documentación. La rama `claude/lucid-galileo-7xcs2c` pasó a `main` con un commit de unión (`git merge --no-ff`, igual que "Create a merge commit" de GitHub), así que `bec3b25` y `a2fb017` conservan su código
- [x] Tercer avance en GitHub (04/11): `9f2e698`, junto con los commits del 03/11 y el merge `5c76d16`
- [x] 10/11 (el equipo): depuración del 04/11 (`729b6f6`), informe vAlpha (`91f8ece`) y prototipo de Pencil en `Prototipo_Sistema/` + resúmenes de clases en `docs/clases/` (`58920cd`)
- [ ] 🔴 Actualizar el informe con la sección 7 de `PLAN_INFORME.md` (orden al inicio del plan; la última tarea es I75)

## Capturas para el anexo

| Prioridad | Captura | Estado |
|---|---|---|
| 1 | Diff de `application.properties` sin credenciales | ⬜ |
| 1 | Pantalla de login sin el botón ADMIN | ✅ `login.png` |
| 1 | DevTools: encabezado `Access-Control-Allow-Origin: http://localhost:4200` | ⬜ |
| 2 | Registro con contraseña débil (✗ en rojo) y válida (✓ en verde) | ✅ `registro-contrasena-debil.png`, `registro-contrasena-valida.png` |
| 2 | Login de cada perfil llegando a su pantalla | ⬜ |
| 2 | Prestatario escribiendo `/admin` y siendo redirigido a `/catalogo` | ⬜ (comprobado el 21/10; la captura tiene que mostrar la barra de direcciones, tómenla en vivo) |
| 2 | `GET /api/reservas` sin token → 401; con un prestatario → 403 | ⬜ |
| 2 | Token reusado después del logout → 401 | ⬜ |
| 3 | Migración ejecutada en Neon (8 ALTER correctos) | ✅ |
| 3 | Encargado: registrar préstamo con mensaje "Hora límite: ..." | ✅ `encargado-registrar-prestamo.png` |
| 3 | Encargado: tabla de préstamos activos (consulta con JOIN) | ✅ `encargado-prestamos-activos.png`, `admin-prestamos-activos.png` |
| 3 | Encargado: Ampliar (y el botón desactivado al segundo intento) | ✅ `encargado-prestamo-ampliado.png` |
| 3 | Encargado: modal de devolución (bueno / dañado) | ✅ `encargado-devolucion-danado.png` |
| 3 | Encargado: error al prestar un libro sin stock | ⬜ |
| 3 | Stock antes y después de prestar o devolver (tabla de libros del admin o Neon) | ⬜ |
| 3 | Admin: registrar, editar y dar de baja un libro (y que desaparezca del catálogo) | 🟡 editar: `admin-libros-editar.png` (registrar y dar de baja: en vivo) |
| 3 | Prestatario: reservar → aparece en "Mis Reservas" → cancelar | 🟡 `prestatario-mis-reservas.png` (reservar y cancelar: en vivo) |
| 3 | Código: `PrestamoDao` (consulta de una tabla + consulta con JOIN) y `PrestamoService.registrar` | ⬜ |
| 4 | Login bloqueado tras 3 intentos (mensaje "Demasiados intentos fallidos") | ✅ `login-bloqueado.png` |
| 4 | Contenido de `backend/logs/biblioteca.log` con logins fallidos y préstamos | ⬜ |
| 4 | Excel descargado y abierto (encabezado con color) | ⬜ |
| 4 | CSV descargado; importación de `ejemplo_importar_libros.csv` con el resultado | ⬜ |
| 4 | PDF descargado y abierto | ⬜ |
| 4 | Pestaña Monitoreo del admin con las métricas | ✅ `admin-monitoreo.png` |
| 4 | Navegador en `http://localhost:8081/actuator/health` (db: UP) | ⬜ |
| 4 | ~~Terminal con `./mvnw test` → 160 pruebas, BUILD SUCCESS~~ | ➖ ya no sirve: la reemplaza la de 306 y 76 (prioridad 11) |
| 6 | Código de `BibliotecaApplication.fijarZonaHoraria` y `ZonaHorariaTest` pasando (hora de Lima) | ⬜ |
| 5 | Dashboard del admin (ya está en `docs/capturas/admin-dashboard.png`) | ✅ |
| 5 | Alertas del encargado (ya está en `docs/capturas/encargado-alertas-15min.png`) | ✅ |
| 5 | Catálogo con portadas reales (ya está en `docs/capturas/prestatario-catalogo.png`) | ✅ |
| 5 | ~~Terminal con `npx ng test --watch=false` → 24 pruebas del frontend (eran 16 hasta el 02/11)~~ | ➖ ya no sirve: la reemplaza la de 306 y 76 (prioridad 11) |
| 5 | Encargado: préstamos activos con una fila amarilla (por vencer) y una roja (vencida) y los avisos arriba | ⬜ |
| 5 | Encargado: modal de devolución con "Dañado" y el aviso de mantenimiento; admin: el libro en `mantenimiento` | 🟡 el modal: `encargado-devolucion-danado.png` (el libro en mantenimiento: en vivo) |
| 5 | Prestatario → Mis Préstamos (uno activo y uno devuelto), junto al código de `buscarPorPrestatario` | ✅ `prestatario-mis-prestamos.png` (el código: captura aparte) |
| 5 | Admin → pestaña Reservas: eliminar una cancelada (antes y después) y el mensaje al intentar con una pendiente | ✅ `admin-reservas.png` (antes), `admin-reserva-eliminada.png` (después) |
| 5 | Encargado: pestaña Reservas pendientes | ✅ `encargado-reservas-pendientes.png` |
| 5 | Admin: pestaña Reportes (Excel, PDF, CSV, importar CSV) | ✅ `admin-reportes.png` |
| 5 | `logs/biblioteca.log` con "eliminada físicamente de la BD" | ⬜ |
| 6 | Encargado: buscar libro por autor en Registrar préstamo (RF03) | ✅ `encargado-buscar-libro.png` |
| 6 | Encargado: reservas pendientes y tabla "En cola de espera" (RF04) | ✅ `encargado-cola-espera.png` |
| 6 | Encargado: historial filtrado por DNI, con hora límite 20:00 (RF07 y RF01) | ✅ `encargado-historial.png` |
| 6 | Encargado: pestaña Reportes (RF08) | ✅ `encargado-reportes.png` |
| 6 | Admin: pestaña Encargados con el registro y la tabla (RF09) | ✅ `admin-encargados.png` |
| 6 | Admin: historial (RF07) | ✅ `admin-historial.png` |
| 6 | Admin: reservas con una en cola (RF04) | ✅ `admin-reservas-cola.png` |
| 6 | Admin: reportes con el selector de los 8 tipos (RF08) | ✅ `admin-reportes-rf08.png` |
| 6 | Prestatario: Mis Préstamos con filtros (RF07) | ✅ `prestatario-mis-prestamos-filtros.png` |
| 6 | Prestatario: catálogo con estado y stock, botón "Unirme a la cola", modal de la cola y "Mis Reservas" con el puesto | ⬜ tómenlas en vivo (en la prueba no cargaron las portadas) |
| 6 | Un PDF o Excel de los reportes nuevos abierto (por ejemplo, reservas o tiempos) | ⬜ |
| 6 | Admin: "Registrar libro" con stock 0 y el error "Un libro nuevo debe tener al menos 1 ejemplar" (corrección del stock 0) | ⬜ |
| 6 | Admin: dashboard, historial, reservas y encargados **con los datos de la demo** (reemplazan a las capturas vacías) | ⬜ |
| 6 | Encargado: préstamo registrado después de las 17:00 con el aviso "ajustada a la hora de cierre" (RF01) | ⬜ (solo se puede tomar después de las 17:00; `encargado-historial.png` ya muestra un préstamo de las 18:21 con límite 20:00) |
| 4 | Código: `LimitadorIntentosLogin` (Guava), `ReporteService` (POI y CSV), `logback-spring.xml` | ⬜ |
| 5 | Terminal con `./mvnw clean package` → BUILD SUCCESS | ✅ (25/11) `2026-11-24/despliegue/01-empaquetado-pantalla-completa.png` |
| 5 | Explorador mostrando `backend/target/biblioteca-alejandria.jar` | ✅ (25/11) la misma captura lista el `.jar` con su tamaño y su hora |
| 5 | Terminal con `java -jar target/biblioteca-alejandria.jar` arrancando ("Started BibliotecaApplication") | ⬜ |
| 5 | README del repositorio en GitHub | ⬜ |
| 7 | **Rehacer** las capturas de los paneles con Bootstrap y los datos de la demo | ✅ (02/11) `admin-dashboard`, `admin-libros`, `admin-prestamos-activos`, `admin-historial`, `admin-reservas`, `admin-reservas-cola`, `admin-encargados`, `admin-reportes`, `admin-monitoreo`, `encargado-prestamos-activos`, `encargado-devolucion-danado`, `encargado-buscar-libro`, `encargado-reservas-pendientes`, `encargado-cola-espera`, `encargado-historial`, `encargado-reportes`, `prestatario-catalogo` (con portadas) |
| 8 | RF06: pestaña Incidencias con la lista y el formulario con suspensión y con multa | ✅ (02/11) `encargado-incidencias`, `encargado-incidencia-suspension`, `encargado-incidencia-multa` |
| 8 | RF06 en vivo: registrar una suspensión → intentar prestarle → mensaje "El prestatario está suspendido"; registrar el pago de una multa | ⬜ (cambia datos: en la demo) |
| 8 | Código: `IncidenciaService.registrar` y `PrestatarioService.cerrarSuspensionesTerminadas` | ⬜ |
| 7 | Capturas de paneles que **todavía tienen el diseño anterior**, porque muestran una acción que cambia datos (se toman en vivo en la demo): `admin-libros-editar`, `admin-reserva-eliminada`, `admin-reportes-rf08`, `encargado-registrar-prestamo` (mensaje "Hora límite"), `encargado-prestamo-ampliado`, `encargado-alertas-15min` (fila amarilla: hoy no hay préstamos por vencer) y `admin-dashboard-celular` | ⬜ |
| 7 | Código: `SeguridadConfig` + `FiltroToken` y un controller con `@RolesAllowed` y `@AuthenticationPrincipal` | ⬜ |
| 7 | Código: un DTO con anotaciones (`RegistroDTO`) y la respuesta 400 "El DNI debe tener 8 dígitos" (Postman, DevTools o el registro) | ⬜ |
| 7 | Código: una entidad con `@Getter @Setter` (Lombok) | ⬜ |
| 7 | ~~Terminal con `./mvnw test` → 205 pruebas, BUILD SUCCESS (reemplaza a la de 160)~~ | ➖ ya no sirve: la reemplaza la de 306 y 76 (prioridad 11) |
| 9 | RF12/RF13: pestaña **Usuarios** con la tabla (prestatarios y encargados, uno `inactivo` con "Reactivar") — reemplaza a `admin-encargados.png` | ⬜ `admin-usuarios.png` |
| 9 | RF12: formulario "Editar encargado" con el turno, y el mensaje "El DNI ya se encuentra registrado" al poner el DNI de otro | ⬜ `admin-usuario-editar.png`, `admin-usuario-dni-repetido.png` |
| 9 | RF13: confirmación de "Dar de baja", el mensaje de éxito con el estado `inactivo` y el rechazo "tiene un libro prestado" | ⬜ `admin-usuario-baja.png`, `admin-usuario-baja-rechazada.png` (cambia datos: en la demo) |
| 9 | RF13: el usuario dado de baja intenta entrar → "El usuario se encuentra inactivo" | ⬜ `login-usuario-inactivo.png` |
| 9 | Reporte de bajas lógicas con el usuario `inactivo` | ⬜ |
| 9 | Código: `UsuarioService.darDeBaja` y `UsuarioController` (`DELETE` que no borra) | ⬜ |
| 9 | ~~Terminal con `./mvnw test` → **265** pruebas y `npx ng test --watch=false` → **62** pruebas (reemplaza a las de 232 y 38)~~ | ➖ ya no sirve: la reemplaza la de 306 y 76 (prioridad 11) |
| 10 | RF15: "Mis Reservas" → modal "Cambiar fecha de recojo" y la tarjeta con la nueva fecha; admin → Reservas → "Cambiar fecha" | ⬜ `prestatario-cambiar-fecha.png`, `admin-reserva-cambiar-fecha.png` |
| 10 | TAP: registrar un préstamo en vivo y el dashboard con el TAP del mes | ⬜ `admin-dashboard-tap-ipi.png` |
| 10 | IPI: pestaña Auditoría con el IPI del mes, un conteo que coincide y otro que no (mensaje "NO coincide…") | ⬜ `admin-auditoria-ipi.png` |
| 10 | Neon: SQL Editor con la migración 05 ejecutada (la columna `inicio_atencion` y `auditorias = 0`). La migración ya se ejecutó el 03/11 desde la PC: para la captura basta con pegar en el SQL Editor **solo las dos consultas de comprobación** del final del archivo (son de solo lectura) | ⬜ |
| 10 | Código: `IndicadoresGestion.calcular`, `AuditoriaInventarioDao.contarCoincidentesEntre` (DISTINCT ON) y `marcarInicio` del frontend | ⬜ |
| 11 | B1/B2: admin → Reservas con "Cancelar"; encargado → "Reservar en ventanilla" y "Cancelar" en la cola | ⬜ |
| 11 | B7: Usuarios → "Contraseña" con los requisitos y el mensaje "Contraseña de … restablecida" | ⬜ |
| 11 | B3: Monitoreo con "Peticiones en 2 s o menos — Cumple RNF03" | ✅ (25/11) `2026-11-24/sistema/16-admin-monitoreo-en-uso.png` (95,1 %) |
| 11 | B4: terminal con `ConcurrenciaStockTest` en verde (y opcional: el rojo sin el `@Lock`) | ⬜ |
| 11 | B6 (RNF06): ya están en `docs/capturas/rnf06/` (escritorio y celular, Chromium). **Firefox: hecho el 25/11** (`docs/capturas/2026-11-24/rnf06-firefox/`, 66 de 66) | ✅ |
| 11 | ~~B5: el sistema en Render (`https://<su-app>.onrender.com`) con el login y el dashboard, cuando lo desplieguen~~ | ➖ Render descartado el 24/11 (el despliegue se presenta con el `.jar`) |
| 11 | ~~Terminal con `./mvnw test` → **306** y `npx ng test --watch=false` → **76** (reemplaza a todas las anteriores: 160, 205, 265 y 285)~~ | ➖ la reemplaza la de 341 y 90 (prioridad 14) |
| 11 | Anexo F (I75.4): el sistema abierto en `http://localhost:8080` desde el `.jar` único, sin `npm start` (reemplaza a la Figura 104) | ⬜ |
| 12 | D20: terminal con `HorarioAtencionTest` en verde (8 pruebas, incluidas las 2 de la medianoche) y el código de `limitarAlCierre(inicio, limite)` | ⬜ |
| 12 | D14: `LibroDao` con el comentario del SQL equivalente encima de `buscarPorAutor` | ⬜ |
| 12 | D8: terminal de `./mvnw test` con los nombres de las pruebas con tildes ("Actualización de reservas") | ⬜ |
| 13 | Semana 13: `AuthServiceLoginTest` en verde (5) y el código de una prueba (`conLaContrasenaIncorrectaNoEntra`) | ⬜ |
| 13 | Semana 13: `ValidacionDtoTest` en verde (31), con los métodos de rangos (`laSuspensionRechazaMenosDe1OMasDe30Dias`) | ⬜ |
| 13 | Semana 13: una prueba de integración con la BD en verde (`UsuarioBdTest` o `ConcurrenciaStockTest`) | ⬜ |
| 13 | Casos de prueba funcionales (I73, Tabla 35 de la vBeta): una captura por mensaje (CP01 a CP19) | ✅ (17/11) Anexo H de la vBeta |
| 13 | GitHub: la lista de commits con el **tercer commit** (para el Anexo E) | ✅ (17/11) Figuras del tercer commit en el Anexo E |
| 14 | Semana 15: encargado → registrar un préstamo → el mensaje con "Descargar comprobante (PDF)" → el PDF abierto (pantalla completa, con la fecha y la hora de Windows) | ✅ `2026-11-24/sistema/01-…` y `02-…` |
| 14 | Semana 15: prestatario → reservar → modal "Reserva Realizada" con "Descargar constancia (PDF)" → el PDF abierto | ✅ `sistema/05-…` y `06-…` |
| 14 | Semana 15: prestatario → Mis Préstamos con la columna "Comprobante" y Mis Reservas con "Constancia" | ✅ `sistema/07-…` y `08-…` |
| 14 | Semana 15: admin → Reservas e Historial con los botones "Constancia" y "PDF" | ✅ `sistema/09-…` y `10-…` |
| 14 | Código: `ComprobanteService.comprobantePrestamo` y el `if` del 403 en `PrestamoController.comprobante` | ✅ `figuras/code-comprobante-service.png`, `code-comprobante-controller.png` |
| 14 | Terminal con `ComprobanteServiceTest` (8) y `ComprobanteEndpointsTest` (9) en verde | ✅ `pruebas/pruebas-comprobante-constancia.png` |
| 14 | Terminal con `./mvnw test` → **341**, BUILD SUCCESS, y `npx ng test --watch=false` → **90** (reemplaza a la de 306 y 76 de la prioridad 11) | ✅ `pruebas/backend-341-pruebas.png`, `frontend-90-pruebas.png` |
| 14 | D19: `npx ng build` con "Initial total 668 kB" y los 3 *Lazy chunk files* (paneles del admin, del encargado y catálogo) | ✅ `pruebas/frontend-build-lazy-loading.png` |
| 14 | Los 6 reportes de las semanas 15 y 16 en PDF con datos nuevos (préstamos de hoy, indicadores, por día, bajas lógicas y stock) | ✅ `sistema/11-…` a `15-…` |
| 15 | Semana 16: **JConsole → Overview** con las curvas de memoria, hilos, clases y CPU **mientras se usa el sistema**, pantalla completa con la fecha y la hora de Windows. Es la captura principal del Anexo G | ✅ `monitoreo/jconsole-overview-en-uso.png` |
| 15 | Semana 16: JConsole → **Memory** (*Used*, *Committed*, *Max*) y **Threads** (*Live*, *Peak*, *Daemon*) | ✅ `monitoreo/jconsole-memoria.png`, `jconsole-hilos.png` |
| 15 | Semana 16: la pestaña **Monitoreo** del admin en el mismo momento (memoria, CPU, hilos y "Peticiones en 2 s o menos") | ✅ `sistema/16-admin-monitoreo-en-uso.png` (95,1 % "Cumple RNF03") |
| 15 | RNF06 en **Firefox** (B6b): 22 pantallas × 3 tamaños | ✅ `rnf06-firefox/` (66 de 66) |
| 15 | Anexo E: GitHub con los commits `e7d3f58` y `1aa01ba` | ✅ `commits/` |
| 16 | Anexo F (semana 15): empaquetado, `.jar` desempaquetado e `index.html`, en **pantalla completa con la fecha y la hora de Windows** (reemplazan a las Figuras 113 a 115 de la vBeta) | ✅ (25/11, 00:37) `2026-11-24/despliegue/01-…`, `02-…` y `03-…` |
| 16 | Anexo E: GitHub con los commits del 25/11 (`db4adaa` y `b301105`) | ✅ `commits/github-commits-25-11.png`, `github-commit-recortes-db4adaa.png` |
| 16 | Todas las de las prioridades 14 a 16 ya están puestas en el informe | ✅ `docs/ProyectoFinal_Integrador_vGamma.docx` (25/11) |
| 17 | Consulta de una tabla (01/12): admin → **Autores** con los 30 autores y con la búsqueda "peruana" (3), en el servidor de Oracle | ✅ `2026-12-01/sistema/17-admin-autores.png`, `18-admin-autores-busqueda-peruana.png` |
| 17 | Código: `AutorDao.consultarAutores` (el SQL de una tabla) y el endpoint `GET /api/autores/consulta` | ✅ `2026-12-01/figuras/code-autor-dao-consulta-una-tabla.png`, `code-catalogo-controller-autores.png` |
| 17 | Encargado → Préstamos activos con los préstamos de la demo: 5 vencidos y los 3 activos del 02/12 (tomada el 01/12 a las 22:37) | ✅ `2026-12-01/sistema/19-encargado-prestamos-demo-02-12.png` |
| 17 | Terminal con `./mvnw test` → **346** y `npx ng test --watch=false` → **106** (reemplaza a la de 341 y 90) | ✅ `2026-12-01/pruebas/backend-346-pruebas.png`, `frontend-106-pruebas.png` |
| 17 | Mañana 02/12, entre las 08:40 y las 11:15: Encargado → Préstamos activos con los 3 en verde (en vivo, Junior) | ⬜ (opcional) |
