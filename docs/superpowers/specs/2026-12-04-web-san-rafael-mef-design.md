# Web San Rafael MEF — diseño

Fecha: 2026-12-04 · Estado: borrador para aprobación

## 1. Intención

La delegación mantiene hoy un tablero de Padlet (recursos, casas, calendarios en Excel) y un Google Apps Script con el calendario de actividades. No resulta útil: la información está en ficheros sueltos y pedir una casa exige escribir a la responsable.

Queremos una web pública (cualquiera con el enlace) pensada sobre todo para el móvil, con:

1. **Calendario de actividades**, lo primero que se ve: actividades de las casas y las que organiza la delegación.
2. **Casas**: ficha de cada casa con su ocupación (fechas, tipo de actividad y centro que la organiza), búsqueda y filtros; las casas dlmEf se **solicitan** desde la web.
3. **Recursos**: lo que hoy está en el Padlet (temario de círculos, libros, guiones en PDF, vídeos, enlaces), editable.
4. **Panel** para la responsable de la delegación, a la que solo se entra con la cuenta genérica `srdlmef@gmail.com`, para que el traspaso sea pasar esa cuenta.

Contexto de producto completo: `PRODUCT.md`. Diseño visual elegido: `prototipos/b-credencial.html` (propuesta B · Credencial, sellos rectos).

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos**
- Una directora, desde el móvil, ve en segundos qué actividades hay y cuándo.
- Puede pedir una casa dlmEf sin escribir a nadie, y la web no le deja elegir fechas ocupadas ni pendientes.
- La responsable recibe un correo por cada solicitud y la acepta o deniega desde el panel; la solicitante recibe un correo en cada paso (recibida, aceptada, denegada con motivo).
- La responsable mantiene casas, centros, actividades y recursos sin ayuda técnica.

**No objetivos (por ahora)**
- Inscripción de chicas o directoras en las actividades de la delegación.
- Cuentas para las directoras; la parte pública no tiene login.
- Pagos, precios o gestión de plazas por habitación.
- Sincronizar la ocupación de casas externas (Torreciudad, Solavieya, El Llendón…).
- Varios idiomas.

**Anti-objetivos (sería un fracaso aunque funcione)**
- Que dos solicitudes acaben con las mismas fechas en la misma casa.
- Que una solicitud se pierda porque falló un correo.
- Que el panel necesite explicación para usarse, o que cambiar de responsable obligue a tocar código.
- Publicar credenciales o datos personales en la parte pública (el correo y el nombre de la solicitante solo se ven en el panel).

## 3. Restricciones

- **Stack (decidido por la usuaria):** Vercel para el despliegue, Neon (Postgres) como base de datos, inicio de sesión con Google, correos enviados desde `srdlmef@gmail.com`. Proyecto JavaScript con **pnpm**.
- Todas las cuentas (GitHub `srdlmef/web`, Vercel, Neon, Google) a nombre de la delegación.
- Coste cero o casi: planes gratuitos de Vercel (Hobby) y Neon (Free).
- Móvil primero; también se usará desde ordenador.
- Repositorio público: ningún secreto en el código; todo en variables de entorno de Vercel.

## 4. Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| Web estática (GitHub Pages) + Google Sheets/Apps Script como backend | 0 €, todo en Google, la responsable ve los datos en una hoja | 1–2 s por petición, control frágil de solapes, dos sitios con código |
| Web + Supabase + servicio de correo | Rápida, base de datos con restricciones | Más cuentas; el plan gratuito se pausa tras una semana sin uso; correos desde "no-reply" |
| Todo en Apps Script | Mínimo montaje | Aviso fijo de Google, lenta en móvil, URL fea |
| **Next.js en Vercel + Neon + Gmail (elegido)** | Rápida, base de datos de verdad con restricción de solapes, correos desde la cuenta de la delegación, despliegue automático desde GitHub | Hay que mantener la contraseña de aplicación de Gmail y las variables de entorno |

La usuaria eligió el último.

## 5. Lo decidido

### 5.1 Tecnología
- **Next.js (App Router, TypeScript)** con pnpm, desplegado en Vercel desde la rama `main` de `srdlmef/web`.
- **Neon Postgres**. ORM a elección del builder (recomendado Drizzle por ser ligero y con migraciones en SQL).
- **Auth.js (NextAuth) con Google**. Lista de correos permitidos en la variable de entorno `ADMIN_EMAILS` (hoy solo `srdlmef@gmail.com`). Cualquier otro correo ve "Esta cuenta no tiene acceso".
- **Correo:** Nodemailer por SMTP de Gmail con una contraseña de aplicación de `srdlmef@gmail.com` (requiere verificación en dos pasos en esa cuenta). Límite de Gmail: unos 500 correos al día, de sobra.
- **Ficheros (PDF):** Vercel Blob. Un recurso también puede ser un enlace externo (Drive, YouTube, web).
- **Diseño:** el de la propuesta B. Fuentes Bitter (títulos) y Source Sans 3 (texto), tinta azul `#2446b3`, rojo de sello `#c0392b` para lo pendiente, sellos rectos. Pez propio como logo. El prototipo es la referencia visual y de comportamiento.

### 5.2 Datos

- **casas**: `id`, `slug`, `nombre`, `codigo` (2 letras, p. ej. MV), `color`, `zona`, `lugar`, `plazas` (opcional), `descripcion`, `fotos` (opcional, lista de URL de Blob), `contacto` (opcional), `solicitable` (bool: «Se solicita por esta web»), `url_externa` (opcional), `visible` (bool; se oculta en vez de borrar), `orden`.
- **centros**: `id`, `nombre`, `activo`. Lista editable desde el panel; el formulario muestra los activos más «Otro…».
- **reservas** (ocupación de una casa): `id`, `casa_id`, `desde`, `hasta` (fechas sin hora, ambos días incluidos), `tipo_actividad` (curso de retiro sr, curso de retiro sg, convivencia, jornadas de reflexión, o el texto que se escriba al elegir «Otro»), `centro_id` o `centro_otro`, `contacto_nombre`, `contacto_email`, `estado` (`pendiente`, `aprobada`, `denegada`, `cancelada`), `motivo` (al denegar o cancelar), `origen` (`web`, `panel` o `actividad`), `actividad_id` opcional, `correo_pendiente` (bool), fechas de creación y resolución.
  - **Regla dura en base de datos:** no puede haber dos reservas `pendiente` o `aprobada` de la misma casa con días en común. Se implementa con `btree_gist` y una restricción `EXCLUDE USING gist (casa_id WITH =, daterange(desde, hasta, '[]') WITH &&) WHERE (estado IN ('pendiente','aprobada'))`. Si dos personas piden a la vez, la segunda recibe «Alguien acaba de pedir esas fechas; elige otras».
  - La responsable también puede **añadir ocupaciones desde el panel** (origen `panel`, aprobadas directamente, sin correos), para cargar lo que ya está comprometido.
- **actividades** (calendario, distintas de las reservas): `id`, `titulo`, `desde`, `hasta`, `lugar` (texto) y `casa_id` opcional, `organiza` (`delegacion` u `otro`; solo las de la delegación llevan la etiqueta y entran en el filtro «Delegación»), `para` (universitarias, bachillerato, ESO, directoras, todas…), `descripcion`, `enlace` opcional, `visible`. Sirven para las actividades de la delegación y para apuntar actividades de casas externas. *(Decisión del builder-check: campo `organiza`.)*
  - **Una actividad en una casa solicitable ocupa la casa.** Al guardarla, el servidor crea, en la misma transacción, una reserva `aprobada` enlazada (`reservas.actividad_id`, origen `actividad`) que pasa por la misma restricción de solapes. Si choca, no se guarda y el panel dice con qué choca. El calendario muestra la actividad y no su reserva enlazada, para no duplicarla. Editar o borrar la actividad actualiza o borra su reserva. *(Decisión del builder-check.)*
- **recursos**: `id`, `categoria_id`, `titulo`, `descripcion`, `tipo` (PDF, vídeo, web), `url` (Blob o externa), `orden`, `visible`. Las «listas de libros» del Padlet son PDF o enlaces; no hay contenido editable dentro de la web. *(Decisión del builder-check.)*
- **categorias_recurso**: `id`, `nombre`, `orden` (al principio: Círculos, Libros, Formación, Vídeos, Webs).

### 5.3 Parte pública

Navegación: barra inferior en el móvil (Calendario, Casas, Recursos) y superior en el ordenador. El panel no aparece en la navegación pública; se entra por `/panel`, y un enlace discreto en el pie lleva a él.

- **`/` Calendario:** lista de próximas actividades agrupadas por mes, que mezcla las **reservas aprobadas y pendientes** (título = tipo de actividad, casa, centro) y las **actividades** (marcadas «Delegación» cuando son de la delegación). Filtros: Todo, Delegación y una opción por casa. Lo pendiente se marca como tal. En el ordenador, a la derecha, las casas dlmEf con su próxima ocupación. No se muestran actividades pasadas.
- **`/casas`:** filtros por zona, plazas y «libre del… al…». Primero las casas solicitables y después «Otras casas». Con fechas puestas, las otras casas llevan la nota de que no conocemos su ocupación.
- **`/casas/[slug]`:** ficha con datos y fotos. Si es solicitable: mes de ocupación (ocupado / pendiente / libre) navegable por meses, lista de fechas ocupadas con tipo y centro, y botón «Solicitar fechas». Si no lo es: botón «Reservar en su web» o, sin URL, «Enlace pendiente».
- **`/casas/[slug]/solicitar`:** formulario del prototipo:
  1. Fechas: selector de rango sobre el mes; no se pueden elegir días pasados, ocupados ni pendientes, y un rango que los cruza se rechaza con un mensaje. Se permite un solo día.
  2. Centro: lista de centros activos + «Otro…» con campo obligatorio.
  3. Tipo: Curso de retiro sr, Curso de retiro sg, Convivencia, Jornadas de reflexión, u «Otro» con campo obligatorio para escribir cuál. *(Decidido por la usuaria.)*
  4. Nombre y apellidos, correo.
  5. Enviar. La validación es la misma en cliente y servidor; los errores aparecen junto a cada campo.
  - Antiabuso mínimo: campo trampa oculto y un límite de solicitudes por IP (por ejemplo, 5 por hora).
- **`/solicitud-enviada`:** confirmación con casa, fechas y aviso de que llegará un correo.
- **`/recursos`:** buscador por texto y filtros por categoría; cada recurso abre su PDF, vídeo o web en una pestaña nueva.

### 5.4 Correos

Todos salen de `srdlmef@gmail.com`; las respuestas llegan a esa bandeja.

1. **A la solicitante, al enviar:** solicitud recibida (casa, fechas, tipo, centro); la responsable confirmará.
2. **A srdlmef@gmail.com, al enviar:** nueva solicitud, con todos los datos y un enlace directo a esa solicitud en el panel.
3. **A la solicitante, al aceptar:** aprobada.
4. **A la solicitante, al denegar:** denegada, con el motivo escrito por la responsable.
5. **A la solicitante, si la responsable cancela una reserva ya aprobada:** cancelada, con motivo.
6. **Recordatorio a srdlmef@gmail.com:** una vez al día, una tarea programada (Vercel Cron, permitida en el plan Hobby) busca solicitudes pendientes con más de 3 días y manda un único correo con todas ellas. No caducan: siguen bloqueando hasta que la responsable conteste. Si sus fechas ya han pasado, en el panel salen como «sin respuesta» y no se recuerdan más; no bloquean nada porque ya no se pueden elegir días pasados. *(Decidido por la usuaria.)*

La reserva se guarda **antes** de enviar los correos. Si un correo falla, la reserva sigue en pie, se marca «correo no enviado» y el panel muestra un botón «Reenviar». Los textos de los correos viven en el código (no se editan desde el panel por ahora).

### 5.5 Panel (`/panel`, solo `ADMIN_EMAILS`)

- **Solicitudes:** pendientes primero, de la más antigua a la más nueva, con un contador. Para cada una: Aceptar, o Denegar con un motivo obligatorio. Debajo, el historial (aprobadas, denegadas, canceladas) con búsqueda. Una aprobada se puede **cancelar** con motivo, y entonces sus fechas quedan libres.
- **Ocupación:** añadir, editar y borrar ocupaciones de una casa directamente (aprobadas, sin correos). Solo las de origen `panel`; las que vinieron de la web solo se aceptan, deniegan o cancelan, siempre con correo, y las de origen `actividad` se gestionan desde su actividad. *(Decisión del builder-check.)*
- **Casas:** crear, editar y ocultar; interruptor «Se solicita por esta web»; URL externa; subir fotos.
- **Centros:** añadir, renombrar y desactivar.
- **Actividades:** crear, editar y ocultar.
- **Recursos y categorías:** crear, editar, ordenar y ocultar; subir un PDF o pegar un enlace.

Todas las acciones del panel comprueban la sesión en el servidor, no solo en la interfaz.

### 5.6 Fechas

Fechas sin hora (`date`) en la base de datos. «Hoy» se calcula en `Europe/Madrid`. Formato en español («viernes 15 de enero», «15–17 ene»).

### 5.7 Carga inicial

Un script de importación (una sola vez, idempotente) carga los datos reales. Las fuentes son dos: el Excel de la responsable y el Padlet.

**Casas** (decidido por la usuaria):
- Se solicitan por la web: **Los Fresnos, Azuqueca, Molino Pb y Airaga**.
- Externas, con enlace a su web: **Torreciudad**, y las del Padlet (Solavieya, El Llendón).
- Los datos de cada casa (dirección, plazas, descripción, contacto) salen de los documentos del Padlet ("Casas dlmEf", "Alojamientos Torreciudad", "Solavieya y El Llendón"). Lo que falte, la responsable lo completa desde el panel.

**Calendario: `Calendario Actividades.xlsx`, hoja `EVENTOS_WEB`** (76 filas con datos, del 28-08-2026 al 16-05-2027).
- Columnas: `FECHA_INICIO` y `FECHA_FIN` (número de serie de Excel), `ACTIVIDAD`, `TIPO`, `LUGAR` (casa), `ASOCIACION` (centro), `DESCRIPCION` (vacía), `ESTADO`, `OBSERVACIONES`.
- Las 31 filas sin `ACTIVIDAD` son huecos de relleno y **no se importan**, aunque traigan observaciones (por ejemplo, «Semana Santa»). *(Decidido por la usuaria.)*
- `ESTADO = Anulado` (4 filas): no se importan.
- `ESTADO = Confirmado`: reserva `aprobada` de origen `panel`, sin correos.
- `ASOCIACION` en `dl`, `dlmef` o `dlmEf`: **actividad de la delegación** (`organiza = delegacion`). Si es en una casa solicitable, crea su reserva enlazada; si es en Torreciudad, va solo al calendario. La única fila «Pendiente de confirmar» (Jornadas Universitarias, Molino Pb, `dl`) se importa así y se le señala a la responsable para que la confirme.
- **Centros** (lista oficial, decidida por la usuaria): Zurbarán, Torrelaguna, Recoletos, Traina, Somosierra, Abedul, Roca, Naira, Gara, Peñalén, Anchara y Zinglar. Al importar: `ZBN` → Zurbarán, `TLG` → Torrelaguna, `Peñalen` → Peñalén y el resto por su nombre. Las asociaciones del Excel que no están en la lista (Jarama, Alcala sg, Monteparís, Senara, dlnf) se importan como «Otro» con su nombre en texto libre, igual que haría el formulario.
- `TIPO`: `Curso de Retiro` → Curso de retiro sr; `sg` → Curso de retiro sg; `Convivencia` → Convivencia; `Jornadas de Reflexión` → Jornadas de reflexión. No hay campo de título: los añadidos de `ACTIVIDAD` («FOFU», «estudio», «Catequistas», «CATENARAS», «previa ce») se pierden y la fila queda con su tipo. La fila `Actividades` (Jornadas Universitarias) es de la delegación y entra como actividad con ese título. *(Decidido por la usuaria: tipos en vez de título.)*
- Comprobado: entre las filas confirmadas no hay solapes en una misma casa, así que la importación no chocará con la restricción.
- El Excel no se sube al repositorio; el script recibe su ruta como argumento.

**Recursos:** los del Padlet (títulos ya listados en `prototipos/shared/data.js`). Sus PDF se descargan y se suben a Blob; los vídeos y las webs quedan como enlaces. La contraseña de Noticias Digital **no** se migra.

Orden de trabajo: el panel va antes que la importación, para que, si algo de la importación tarda, la responsable pueda cargar los datos a mano. *(Decisión del builder-check.)*

### 5.8 Cuentas y dirección

- Dirección: la gratuita de Vercel (`*.vercel.app`); se podrá añadir un dominio propio más adelante. *(Decidido por la usuaria.)*
- La cuenta de Vercel de srdlmef ya existe. Neon, el cliente OAuth de Google Cloud y la contraseña de aplicación de Gmail los crean la usuaria y la responsable con la cuenta srdlmef, siguiendo una guía paso a paso que forma parte de la entrega (`docs/puesta-en-marcha.md`). Las claves van directamente a las variables de entorno de Vercel, nunca al repositorio. Mientras tanto, el desarrollo se hace en local con una base de datos Neon de desarrollo (o Postgres local) y un transporte de correo falso.
- GitHub `srdlmef` es una cuenta personal, así que el plan Hobby de Vercel puede desplegar el repositorio sin problema.

### 5.9 Traspaso

Un `README` con: cuentas que hay (todas de srdlmef), variables de entorno, cómo regenerar la contraseña de aplicación de Gmail y cómo añadir otro correo a `ADMIN_EMAILS`.

## 6. Pruebas

- Pruebas unitarias de la lógica de fechas (solapes, rango libre, formateo) y de la validación del formulario.
- Prueba de integración contra una base Postgres de prueba de la restricción de solapes, incluida una carrera de dos solicitudes.
- Una prueba de extremo a extremo (Playwright) del flujo principal en móvil: pedir casa → aparece pendiente → aceptar en el panel.
- Los correos se prueban con un transporte falso; el envío real se comprueba a mano en el entorno de preview.

## 7. Lo que queda en manos del builder

- ORM, estructura de carpetas, librería de componentes (o ninguna), cómo se organizan las server actions.
- El componente del selector de fechas (el del prototipo vale como referencia).
- El mecanismo concreto del límite por IP.
- La forma de subir y ordenar recursos en el panel, siempre que sea usable desde el móvil.
