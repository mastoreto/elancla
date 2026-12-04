# Runbook — Rotación de secretos

Cuándo rotar: sospecha de filtración, salida de una persona con acceso, o calendario (una vez por año
como mínimo). Regla general: **generar el nuevo valor, cargarlo, desplegar, verificar y recién entonces
revocar el viejo** (salvo que haya filtración activa: ahí se revoca primero y se acepta el corte).
Los valores nuevos van directo a Vercel/GitHub/gestor de contraseñas, nunca al repo ni al chat.

Dónde vive cada cosa: variables de la app en Vercel (proyecto `crm` o `web`, entorno Production);
secretos de CI en GitHub (Settings → Environments → `staging`/`production`). Después de cambiar una
variable de Vercel hay que **redeployar** el proyecto (Deployments → Redeploy) para que la tome.

## Resumen

| Secreto | Dónde | Qué invalida | Corte de servicio |
|---|---|---|---|
| `BETTER_AUTH_SECRET` | Vercel `crm` | Todas las sesiones; los secretos de 2FA guardados | Sí: todos vuelven a iniciar sesión |
| Contraseñas de Postgres (`app_runtime`, `app_migrator`) | Supabase, Vercel, GitHub | Conexiones abiertas con la vieja | Breve, si se ordena bien |
| Keys de B2 (pública, privada, backups) | B2, Vercel, GitHub | Subidas/lecturas con la key vieja | Ninguno si se cambia en orden |
| `CRON_SECRET` | Vercel `crm` | Llamadas a `/api/internal/*` con el bearer viejo | Los crons fallan hasta el redeploy |
| `NEWSLETTER_TOKEN_SECRET` | Vercel `crm` | **Todos los enlaces de baja de correos ya enviados** | Los enlaces viejos dejan de funcionar |
| `VIEW_HASH_SECRET` | Vercel `crm` | Los hashes anónimos de visitas del día en curso | Ninguno relevante |
| Site key de la web (`SITE_API_KEY`) | CRM y Vercel `web` | La web con la key vieja deja de leer contenido | Ninguno si se cambia en orden |
| `GOOGLE_CLIENT_SECRET`, `YOUTUBE_API_KEY`, `SMTP_URL` | Google Cloud / Resend, Vercel | Login con Google, plataformas de video, correos | Ninguno si se cambia en orden |
| Clave `age` de backups | Repo (pública) y fuera de línea (privada) | La lectura de los backups futuros | Ninguno |

## `BETTER_AUTH_SECRET`

Firma las cookies de sesión y cifra datos sensibles de Better Auth (entre ellos los secretos de 2FA).

1. Avisar al equipo: **todas las sesiones se cierran** y las personas con 2FA activo tendrán que volver a
   configurarlo (su secreto cifrado con el valor viejo deja de poder leerse).
2. Generar: `openssl rand -base64 32`.
3. Cambiar `BETTER_AUTH_SECRET` en Vercel `crm` (Production) y redeployar.
4. Verificar: iniciar sesión, y para quien tenía 2FA, reconfigurarlo desde su perfil (o que un
   administrador lo reinicie).

Mejor hacerlo en un horario de poco uso. Better Auth admite `BETTER_AUTH_SECRETS` (lista versionada) para
rotar sin cortar sesiones, pero la app hoy lee un único secreto validado en `getApiEnv`; si se necesita
rotación sin corte, es un cambio de código aparte.

## Credenciales de Postgres

Se rotan las contraseñas de los roles, no el usuario de Supabase `postgres` (esa se cambia aparte desde
Project Settings → Database).

1. En el SQL Editor: `ALTER ROLE app_runtime PASSWORD '<nueva>';` (o `app_migrator`).
2. **Runtime**: actualizar `DATABASE_URL` en Vercel `crm` y redeployar enseguida. Entre el `ALTER` y el
   redeploy las conexiones nuevas del pooler fallan: hacerlo seguido, en horario tranquilo.
3. **Migrator**: actualizar `DATABASE_MIGRATION_URL` en los environments de GitHub (`staging` y/o
   `production`) y `DATABASE_BACKUP_URL` en `production` si usa ese rol. No hay corte: solo corre en
   deploys y en el backup diario.
4. Verificar: la app carga datos; `migrate.yml` en un push de prueba (o `prisma migrate status` con la URL
   nueva); disparar `backup.yml` a mano.

## Keys de B2

Una key por bucket. Para cada una (primero la que se va a usar, después se borra la vieja):

1. En B2 → Application Keys, crear una key **nueva** con las mismas capacidades y el mismo bucket (tabla
   de `provisioning.md`, sección 2).
2. Cargarla:
   - privada: `S3_PRIVATE_KEY_ID` y `S3_PRIVATE_SECRET` en Vercel `crm`;
   - pública: `S3_PUBLIC_KEY_ID` y `S3_PUBLIC_SECRET` en Vercel `crm`;
   - backups: `BACKUP_S3_KEY_ID` y `BACKUP_S3_SECRET` en el environment `production` de GitHub.
3. Redeployar `crm` (o correr `backup.yml` a mano para la de backups) y verificar una subida de
   multimedia y una descarga, o la corrida verde del backup.
4. Recién entonces borrar la key vieja en B2.

## `CRON_SECRET`

Vercel envía este valor como `Authorization: Bearer` a los crons y la API lo compara en tiempo constante.

1. Generar y cargar el nuevo en Vercel `crm`; redeployar (el cron toma el valor del despliegue activo).
2. Verificar: `curl -H "Authorization: Bearer <nuevo>" https://crm.elancla.uy/api/internal/media/purge` → `200`;
   con el viejo → `401`.

## `NEWSLETTER_TOKEN_SECRET`

Firma los enlaces de baja. **Rotarlo invalida los enlaces de baja de todos los correos ya enviados**:
quien haga clic en un correo viejo verá el enlace como inválido.

- Rotar solo ante filtración confirmada. Si se rota, avisar que la baja de correos viejos se hace
  respondiendo el correo, y que desde el próximo envío los enlaces nuevos funcionan.
- Generar, cargar en Vercel `crm`, redeployar, y verificar con un envío de prueba y su enlace de baja.

## `VIEW_HASH_SECRET`

Alimenta el hash anónimo (día + IP + user agent) de las vistas del blog; nunca se guardan la IP ni el UA.
Cambiarlo solo hace que las visitas del día en curso se cuenten otra vez como nuevas. Generar, cargar,
redeployar.

## Site key de la web

1. Crear una key nueva en el CRM (Configuración → Sitio web) o con
   `bun run --filter @ancla/api site-key:create -- --name "web produccion"`.
2. Cargarla en `SITE_API_KEY` del proyecto `web` en Vercel y redeployar `web`.
3. Verificar que el sitio muestra contenido y recién entonces **revocar la key vieja** en el mismo
   panel del CRM (los `DELETE` quedan en la auditoría).

## Google OAuth, YouTube y SMTP

Rotar el secreto en la consola del proveedor (Google Cloud, Resend), cargar el nuevo en Vercel `crm`
(`GOOGLE_CLIENT_SECRET`, `YOUTUBE_API_KEY`, `SMTP_URL`), redeployar y verificar (login con Google, una
precarga de sermón, un correo de prueba). Revocar el viejo al final.

## Clave `age` de los backups

Rotar cuando la privada se perdió, se filtró o cambia quien la custodia. **Los backups ya hechos
siguen cifrados con la clave vieja: sin ella no se pueden leer.** Por eso:

1. Generar el par nuevo: `age-keygen -o ancla-backup-AAAA.key` y guardar la privada fuera de línea.
2. Reemplazar `ops/backup/age-recipient.txt` por la pública nueva (`age-keygen -y …`) vía PR a `develop`
   y luego a `main`. Desde el siguiente backup diario se cifra con la nueva.
3. **No destruir la privada vieja** mientras existan backups cifrados con ella (retención de 30 días: o
   sea, hasta 30 días después del cambio). Si la vieja se **filtró**, tratar esos backups como expuestos:
   sacarlos del bucket (o esperar el lifecycle) y asumir que el contenido que tenían ya no es secreto.
4. Probar: correr `backup.yml` a mano y restaurar ese backup con la clave nueva
   (`provisioning.md`, "Restauración mensual").

## Después de rotar

Anotar la fecha y qué se rotó (un comentario en el issue del mes o el cuaderno de operación) y verificar
con `curl -I` y un `backup.yml` manual que todo siga verde.
