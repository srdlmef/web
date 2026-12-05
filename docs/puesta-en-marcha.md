# Puesta en marcha de San Rafael MEF

Guía paso a paso para dejar la web funcionando. Todo se hace con la cuenta **srdlmef** (`srdlmef@gmail.com`). Las claves se copian directamente a Vercel; nunca se pegan en el repositorio ni se mandan por correo o chat.

Tiempo estimado: una hora. Ve apuntando cada valor en un bloc de notas temporal y bórralo al terminar.

## 1. Crear la base de datos (Neon)

1. Entra en <https://neon.com> e inicia sesión con la cuenta de Google de srdlmef.
2. Pulsa **Create project**. Nombre: `san-rafael-mef`. Región: **Europe (Frankfurt)**. Plan gratuito (Free).
3. En el panel del proyecto pulsa **Connect**. Activa la opción **Connection pooling** (conexión «pooled»).
4. Copia la cadena que empieza por `postgresql://` y contiene `-pooler` en el nombre del servidor. Será el valor de `DATABASE_URL`.

## 2. Contraseña de aplicación de Gmail

La web manda los correos desde `srdlmef@gmail.com`. Para ello Gmail necesita una contraseña de aplicación (no es la contraseña normal).

1. Entra en <https://myaccount.google.com/security> con srdlmef.
2. Activa la **Verificación en dos pasos** si no lo está (es obligatoria para el paso siguiente).
3. Entra en <https://myaccount.google.com/apppasswords>, escribe como nombre `web san rafael` y pulsa **Crear**.
4. Copia las 16 letras que aparecen (sin espacios). Será el valor de `GMAIL_APP_PASSWORD`. Google solo la muestra una vez.

## 3. Importar el proyecto en Vercel

1. Entra en <https://vercel.com> con srdlmef y pulsa **Add New… → Project**.
2. Elige el repositorio `srdlmef/web` y pulsa **Import**.
3. Pulsa **Deploy**. El primer despliegue puede fallar porque aún faltan las variables: no pasa nada, se redespliega en el paso 6. La versión de Node (26) la toma Vercel de `package.json`.
4. Cuando termine (aunque sea con error), abre el proyecto y anota su dirección, del tipo `https://<proyecto>.vercel.app` (en **Settings → Domains**). Se usa en el paso siguiente y en `APP_URL`.

## 4. Cliente OAuth de Google (para entrar al panel)

1. Entra en <https://console.cloud.google.com> con srdlmef y crea un proyecto nuevo: `San Rafael MEF`.
2. Menú **APIs y servicios → Pantalla de consentimiento de OAuth**. Tipo de usuario: **Externo**. Rellena el nombre de la aplicación (`San Rafael MEF`) y el correo de contacto (srdlmef). Guarda.
3. Menú **Credenciales → Crear credenciales → ID de cliente de OAuth**. Tipo de aplicación: **Aplicación web**.
4. En **URI de redireccionamiento autorizados** añade exactamente:
   `https://<proyecto>.vercel.app/api/auth/callback/google`
   (con la dirección real de Vercel del paso 3).
5. Crea el cliente. Copia el **ID de cliente** (`AUTH_GOOGLE_ID`) y el **Secreto** (`AUTH_GOOGLE_SECRET`).
6. Vuelve a **Pantalla de consentimiento de OAuth** (o **Público**) y pulsa **Publicar aplicación**, para que pase de «Prueba» a «En producción». Con los permisos básicos (correo y perfil) no hace falta verificación de Google. Si no la publicas, solo podrán entrar los usuarios de prueba que añadas a mano y los demás verán «Acceso bloqueado» de Google.

## 5. Almacén de ficheros (Blob)

Las fotos, imágenes y PDF que se suben desde el panel van a Vercel Blob.

1. En el proyecto de Vercel: pestaña **Storage → Create Database → Blob**. Nombre: `san-rafael-blob`. En **Access** elige **Public** (con un Blob privado la subida falla y no se puede cambiar después).
2. Conéctalo al proyecto (**Connect Project**). Vercel crea solo la variable `BLOB_READ_WRITE_TOKEN`.
3. Para la importación (paso 8) necesitas ese valor: en **Settings → Environment Variables** pulsa el ojo junto a `BLOB_READ_WRITE_TOKEN` y cópialo. Si no se puede ver, la persona técnica puede ejecutar `vercel env pull` o copiarlo de la página del almacén (pestaña **.env.local**).

## 6. Variables de entorno en Vercel

En **Settings → Environment Variables** crea cada una (solo en **Production**: los despliegues de Preview no deben usar la base de datos real ni mandar correos):

| Variable | Valor |
| --- | --- |
| `DATABASE_URL` | La cadena *pooled* de Neon (paso 1) |
| `AUTH_SECRET` | Genera uno con `openssl rand -base64 32` en una terminal |
| `AUTH_GOOGLE_ID` | ID de cliente (paso 4) |
| `AUTH_GOOGLE_SECRET` | Secreto del cliente (paso 4) |
| `AUTH_TRUST_HOST` | `true` |
| `ADMIN_EMAILS` | `srdlmef@gmail.com` (varios correos separados por comas) |
| `GMAIL_USER` | `srdlmef@gmail.com` |
| `GMAIL_APP_PASSWORD` | La contraseña de aplicación (paso 2) |
| `MAIL_TRANSPORT` | `smtp` |
| `CRON_SECRET` | Otro valor generado con `openssl rand -base64 32` |
| `APP_URL` | `https://<proyecto>.vercel.app` |
| `BLOB_READ_WRITE_TOKEN` | Ya creada por Vercel en el paso 5 |

Después, en **Deployments**, abre el último despliegue y pulsa **Redeploy** para que tome las variables. Cada vez que cambies una variable hay que redesplegar.

El recordatorio diario de solicitudes pendientes lo lanza Vercel solo (está en `vercel.json`) y usa `CRON_SECRET` automáticamente.

## 7. Crear las tablas (migraciones)

Se hace una sola vez, desde un ordenador con el código y Node 26 y pnpm (lo hace la persona técnica de la delegación):

1. `pnpm i`
2. `DATABASE_URL="<cadena directa de Neon>" pnpm db:migrate`

Para las migraciones Neon recomienda la cadena directa: en Neon desactiva **Connection pooling** y copia la cadena sin `-pooler` solo para este comando (la de Vercel sigue siendo la *pooled*).

La migración activa la extensión `btree_gist` en Neon (está permitida) y crea todas las tablas.

## 8. Importar los datos del Excel y los recursos

También una sola vez, desde el mismo ordenador:

1. Crea un fichero `.env.local` (no se sube al repositorio) con:
   ```
   DATABASE_URL=<cadena pooled de Neon>
   BLOB_READ_WRITE_TOKEN=<token del paso 5>
   ```
   El token es necesario para subir los ficheros de recursos; sin él se importa todo lo demás y los ficheros salen como «sin subir».
2. Deja los 12 ficheros de recursos (9 PDF y 3 imágenes de listas de libros) en la carpeta `.import/recursos/`. Esa carpeta no está en el repositorio: los ficheros solo existen en el ordenador de quien desarrolló la web, hay que pedírselos.
3. Ejecuta: `pnpm importar <ruta-al-Excel>` (por ejemplo `pnpm importar ~/Descargas/eventos.xlsx`). El Excel nunca se sube al repositorio.
4. Al terminar muestra un resumen: reservas y actividades nuevas, choques y filas a revisar. Se puede repetir sin miedo: no duplica lo ya importado.
5. Los ficheros «sin subir» se suben volviendo a ejecutar el comando con el token puesto.

## 9. Comprobaciones finales (a mano, en el despliegue de producción de Vercel)

- [ ] Mandar una solicitud real de casa con un correo propio.
- [ ] Comprobar que llegan los dos correos (a la solicitante y a la delegación).
- [ ] Entrar al panel con `srdlmef@gmail.com` y aceptar la solicitud.
- [ ] Comprobar que llega el correo de «aprobada».
- [ ] Entrar con otra cuenta de Google y ver «Esta cuenta no tiene acceso».
- [ ] En Vercel, **Settings → Cron Jobs**, pulsar **Run** en `/api/cron/recordatorio` y comprobar que responde bien.
- [ ] Subir una foto y un PDF desde el panel.
