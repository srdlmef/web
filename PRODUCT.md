# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) con pnpm, desplegado en Vercel. Base de datos Postgres en Neon. Inicio de sesión con Google (Auth.js), restringido por lista de correos permitidos (de momento solo srdlmef@gmail.com). Correos enviados desde la cuenta Gmail srdlmef@gmail.com. Ficheros (PDF) en Vercel Blob o enlaces externos (Drive, YouTube).

## Users

- **Directoras y encargadas de los centros de San Rafael** (asociaciones y colegios mayores que hacen actividades con universitarias y chicas de los últimos cursos del colegio). Usuaria principal. Entran sobre todo desde el móvil para ver qué actividades hay, buscar una casa libre para unas fechas, pedirla y coger recursos (guiones, libros, vídeos) para pasarlos.
- **Las chicas**, de rebote: les llega un enlace a un libro, un vídeo o una actividad.
- **La responsable de la delegación**, con la cuenta genérica srdlmef@gmail.com: mantiene calendario, casas y recursos desde un panel, y aprueba o deniega las solicitudes de casa. El puesto rota; el traspaso debe ser pasar la cuenta.

## Product Purpose

Sustituye a un tablero de Padlet que no resulta útil y a un Apps Script de calendario. Reúne en un solo sitio público (cualquiera con el enlace):

1. Calendario de actividades: las de las casas de retiro/convivencias y las que organiza la delegación. Es lo primero que se ve.
2. Casas: ficha de cada casa con su ocupación (fechas, tipo de actividad y centro), búsqueda y filtros (zona, plazas, fechas libres). Las casas dlmEf se solicitan desde la web; el resto enlaza a su propia web.
3. Recursos: temario de círculos, libros para universitarias y para chicas de colegio, guiones en PDF (p. ej. dirección espiritual), vídeos de YouTube, enlaces a otras webs.

Éxito: una directora encuentra en el móvil, en segundos, qué hay y cuándo, y puede pedir una casa sin escribir a nadie; la responsable deja de mantener Excel sueltos.

## Operating Context

- Flujo de solicitud: la directora elige centro (lista de la delegación u "Otro" con nombre libre), tipo de actividad (curso de retiro sr, curso de retiro sg, convivencia, jornadas de reflexión u "Otro" especificado), nombre y apellidos de contacto, correo de contacto y rango de fechas (no se pueden elegir fechas ocupadas). Al enviarla, las fechas quedan como pendientes; la solicitante recibe un correo diciendo que la responsable confirmará; srdlmef@gmail.com recibe un aviso para aprobar o denegar en el panel. Al resolver, la solicitante recibe correo de aprobada o denegada (con motivo).
- Las actividades de la delegación son solo informativas (sin inscripción por ahora).
- Los datos de partida vienen de Excel que la responsable irá pasando (calendario 26-27, fechas CRT, calendario de casas) y del Padlet actual.

## Capabilities and Constraints

- Web pública sin login; panel solo para correos permitidos vía Google.
- Las casas tienen un interruptor "se solicita por esta web": hoy solo las casas dlmEf; las externas (Torreciudad, Solavieya y El Llendón…) muestran enlace a su web y pueden pasar a solicitables en el futuro sin cambiar código.
- La responsable puede añadir, editar y ocultar casas, actividades y recursos.
- Móvil primero; también se usa en ordenador.
- No publicar credenciales (el Padlet actual expone un usuario/contraseña de Noticias Digital; no se migra).

## Brand Commitments

- Nombre visible: **San Rafael MEF**.
- Logo: un icono de pez, diseñado para este proyecto. No hay colores, tipografía ni identidad previa que respetar.
- Dirección visual elegida por la responsable (diciembre de 2026): **propuesta B · Credencial** (`prototipos/b-credencial.html`), con las fechas y los sellos rectos, sin girar.

## Evidence on Hand

- Contenido real del Padlet (recursos y casas) y Excel pendientes de recibir. No inventar casas, centros, fechas ni recursos más allá de datos de ejemplo claramente marcados en prototipos.

## Product Principles

1. Lo que hay y cuándo, antes que nada: el calendario abre la web.
2. Pedir una casa sin escribir a nadie, y sin poder pisar fechas ocupadas.
3. Lo mantiene una sola persona no técnica; cada pantalla del panel debe poder usarse sin explicación.
4. Fácil de traspasar: todo cuelga de la cuenta genérica de la delegación.
5. Sencillo y legible en el móvil por encima de cualquier adorno.
