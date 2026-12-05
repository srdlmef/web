# San Rafael MEF

Web de la delegación para consultar el calendario de las casas, pedir fechas y gestionar reservas, actividades y recursos desde un panel privado. Next.js, Postgres (Neon), Auth.js con Google, Vercel Blob y correo por Gmail.

Para desplegarla desde cero: [docs/puesta-en-marcha.md](docs/puesta-en-marcha.md).

## Cuentas

Todas son de **srdlmef** (`srdlmef@gmail.com`):

- GitHub: `srdlmef/web` (código)
- Vercel: alojamiento, almacén Blob y recordatorio diario
- Neon: base de datos Postgres
- Google Cloud: cliente OAuth para entrar al panel
- Gmail: cuenta que envía los correos (con contraseña de aplicación)

## Variables de entorno

En Vercel (**Settings → Environment Variables**, solo en Production). Plantilla en `.env.example`.

| Variable | Para qué |
| --- | --- |
| `DATABASE_URL` | Cadena *pooled* de Neon |
| `AUTH_SECRET` | Firma de sesiones (`openssl rand -base64 32`) |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Cliente OAuth de Google |
| `AUTH_TRUST_HOST` | `true` |
| `ADMIN_EMAILS` | Correos con acceso al panel, separados por comas |
| `GMAIL_USER`, `GMAIL_APP_PASSWORD` | Envío de correos |
| `MAIL_TRANSPORT` | `smtp` en producción (`fake` en local) |
| `BLOB_READ_WRITE_TOKEN` | Subida de fotos, imágenes y PDF (lo crea Vercel al conectar el Blob) |
| `CRON_SECRET` | Protege el recordatorio diario |
| `APP_URL` | Dirección pública, p. ej. `https://<proyecto>.vercel.app` |
| `DEV_SKIP_LOGIN` | Solo en local: con `true` y `pnpm dev`, entras al panel sin iniciar sesión (como el primer correo de `ADMIN_EMAILS`, o `dev@localhost` si está vacío). Se ignora fuera de desarrollo |

Requiere Node 26 (`engines` en `package.json`; Vercel lo toma de ahí).

## Desarrollo en local

1. `docker compose up -d` (Postgres local con las bases `sr_dev` y `sr_test`)
2. `pnpm i`
3. Copia `.env.example` a `.env.local` y rellena lo que haga falta (`pnpm db:migrate` también lee `DATABASE_URL` de ahí)
4. `pnpm db:migrate`
5. `pnpm dev`

Pruebas: `pnpm test` (necesita el Postgres de docker) y `pnpm e2e` (Playwright). No las lances a la vez: las dos usan la base `sr_test`.

## Regenerar la contraseña de aplicación de Gmail

1. Entra en <https://myaccount.google.com/apppasswords> con srdlmef (hace falta la verificación en dos pasos).
2. Elimina la contraseña antigua y crea una nueva. Copia las 16 letras.
3. En Vercel, **Settings → Environment Variables**, edita `GMAIL_APP_PASSWORD` y pega la nueva.
4. En **Deployments**, **Redeploy** del último despliegue.

## Añadir otro correo al panel

1. En Vercel, edita `ADMIN_EMAILS` y añade el correo separado por coma: `srdlmef@gmail.com,otra@gmail.com`.
2. **Redeploy** (el cambio no se aplica sin redesplegar).
3. Esa persona debe entrar con una cuenta de Google con ese correo verificado.
