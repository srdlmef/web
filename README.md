# Reservas de casas

Web para consultar el calendario de unas casas, solicitar fechas y gestionar reservas, actividades y recursos desde un panel privado. Pensada para que puedas hacer un fork y adaptarla a tu organización.

Stack: Next.js, Postgres, Auth.js con Google, almacenamiento de ficheros (Vercel Blob) y correo por SMTP (Gmail). Despliegue pensado para Vercel, pero funciona en cualquier sitio con Node.

## Servicios necesarios

Cada uno puede ser una cuenta distinta o la misma:

- **Postgres**: cualquier proveedor (la versión actual usa Neon)
- **Google Cloud**: un cliente OAuth para entrar al panel
- **Gmail**: una cuenta con contraseña de aplicación para enviar los correos
- **Vercel** (opcional): alojamiento, almacén Blob para las subidas y tarea diaria de recordatorio

## Variables de entorno

Plantilla en `.env.example`. En producción defínelas en tu plataforma de despliegue.

| Variable | Para qué |
| --- | --- |
| `DATABASE_URL` | Cadena de conexión a Postgres (con *pooling* si el proveedor lo ofrece) |
| `AUTH_SECRET` | Firma de sesiones (`openssl rand -base64 32`) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Cliente OAuth de Google |
| `AUTH_TRUST_HOST` | `true` |
| `ADMIN_EMAILS` | Correos con acceso al panel, separados por comas |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Cuenta que envía los correos y su contraseña de aplicación. `GMAIL_USER` recibe además los avisos de administración |
| `MAIL_TRANSPORT` | `smtp` para enviar de verdad, `fake` para no enviar nada (local y tests) |
| `MAIL_DESTINO_PRUEBAS` | Opcional. Si se define, los correos de administración van a esta dirección en lugar de `GMAIL_USER`. Los correos a quien hace la solicitud no cambian |
| `BLOB_READ_WRITE_TOKEN` | Subida de fotos, imágenes y PDF (lo crea Vercel al conectar el Blob) |
| `CRON_SECRET` | Protege el endpoint del recordatorio diario |
| `APP_URL` | Dirección pública, p. ej. `https://<proyecto>.vercel.app` |
| `DEV_SKIP_LOGIN` | Solo en local: con `true` y `pnpm dev`, entras al panel sin iniciar sesión (como el primer correo de `ADMIN_EMAILS`, o `dev@localhost` si está vacío). Se ignora fuera de desarrollo |

Requiere Node 26 (`engines` en `package.json`).

## Desarrollo en local

1. `docker compose up -d` (Postgres local con las bases `sr_dev` y `sr_test`)
2. `pnpm i`
3. Copia `.env.example` a `.env.local` y rellena lo que haga falta (`pnpm db:migrate` también lee `DATABASE_URL` de ahí)
4. `pnpm db:migrate`
5. `pnpm dev`

Pruebas: `pnpm test` (necesita el Postgres de docker) y `pnpm e2e` (Playwright). No las lances a la vez: las dos usan la base `sr_test`. En GitHub, el workflow `Checks` las ejecuta en cada PR.

## Personalizar

- **Nombre y textos**: el nombre de la organización, los textos y las plantillas de correo están en `src/` (los correos en `src/lib/correo.ts` y `src/lib/correo-html.ts`).
- **Colores**: variables CSS en `src/app/globals.css`; los correos usan los mismos tonos, definidos en `src/lib/correo-html.ts`.
- **Datos iniciales** (casas y recursos): `scripts/datos/`, que importa `pnpm importar`.

## Operaciones habituales

**Regenerar la contraseña de aplicación de Gmail**

1. Entra en <https://myaccount.google.com/apppasswords> con la cuenta de `GMAIL_USER` (hace falta la verificación en dos pasos).
2. Elimina la contraseña antigua y crea una nueva. Copia las 16 letras.
3. Actualiza `GMAIL_APP_PASSWORD` en tu plataforma de despliegue y redespliega.

**Añadir otro correo al panel**

1. Añade el correo a `ADMIN_EMAILS`, separado por coma: `uno@gmail.com,otro@gmail.com`.
2. Redespliega (el cambio no se aplica sin redesplegar).
3. La persona debe entrar con una cuenta de Google con ese correo verificado.
