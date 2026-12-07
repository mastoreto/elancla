# Runbook — Aprovisionamiento de producción (1.11b)

Paso a paso para dejar **El Ancla** en producción. Lo ejecuta una persona con acceso a las cuentas; el
asistente acompaña cada paso (valida, prueba conexiones, corre `migrate status`). El orden importa:
cada sección usa lo que dejó la anterior.

Decisiones de partida (2026-12-04):

- Producción en un **proyecto Supabase nuevo**. `crmtest` queda como **staging**.
- Vercel: `main` publica producción; `develop` publica el sitio de prueba contra `crmtest`.
- Dominios: `elancla.uy` (web), `crm.elancla.uy` (CRM y API) y `media.elancla.uy` (Cloudflare delante del
  bucket público de B2).
- Los secretos **nunca** se pegan en el repo, en issues ni en el chat: van directo a Supabase, Vercel,
  GitHub y un gestor de contraseñas.

## 0. Antes de empezar

Herramientas en tu máquina: `age` (≥ 1.1), `gh` (autenticado con permisos de admin sobre el repo),
`openssl`, `bun` y, opcional, `vercel`. Cuentas a crear: Supabase, Vercel, Backblaze B2, Cloudflare (con
el dominio `elancla.uy`) y Resend (SMTP). Anotá cada credencial en el gestor de contraseñas apenas la
generes.

Generá los secretos propios de la app (uno por variable, ≥ 32 caracteres, todos distintos):

```bash
openssl rand -base64 32   # BETTER_AUTH_SECRET
openssl rand -base64 32   # CRON_SECRET
openssl rand -base64 32   # VIEW_HASH_SECRET
openssl rand -base64 32   # NEWSLETTER_TOKEN_SECRET
```

## 1. Supabase (producción)

1. Crear un proyecto nuevo (región cercana a los usuarios, contraseña fuerte para el usuario `postgres`).
   El proyecto Postgres debe ser de la versión **17** (el backup usa el cliente 17).
2. **Apagar la Data API** (Project Settings → Data API → desactivar). La app solo habla con Postgres;
   la Data API de Supabase expondría las tablas por HTTP (D-21).
3. En el SQL Editor, crear los dos roles de aplicación. Es el equivalente de
   `packages/db/docker/init-roles.sh`, con la diferencia de que `app_migrator` no necesita `CREATEDB`
   (solo lo usa el shadow database de `migrate dev`, que no corre en producción):

   ```sql
   CREATE ROLE app_migrator LOGIN PASSWORD '<contraseña-migrator>';
   CREATE ROLE app_runtime LOGIN PASSWORD '<contraseña-runtime>';
   GRANT CONNECT ON DATABASE postgres TO app_migrator, app_runtime;
   GRANT USAGE, CREATE ON SCHEMA public TO app_migrator;
   GRANT USAGE ON SCHEMA public TO app_runtime;
   ```

   Las migraciones crean las tablas con dueño `app_migrator`, activan RLS en todas y dan a
   `app_runtime` solo los privilegios de datos (sin DDL y sin `UPDATE`/`DELETE` en `audit_logs`).
4. Armar las dos cadenas de conexión (Project Settings → Database → Connection string):
   - **Runtime** (`DATABASE_URL`, Vercel): pooler en modo transacción, **puerto 6543**, con
     `?pgbouncer=true`. Usuario `app_runtime.<project-ref>`.
     `postgresql://app_runtime.<ref>:<contraseña-runtime>@<host-del-pooler>:6543/postgres?pgbouncer=true`
   - **Migración** (`DATABASE_MIGRATION_URL`, GitHub): conexión **directa, puerto 5432**, usuario
     `app_migrator`: `postgresql://app_migrator:<contraseña-migrator>@db.<ref>.supabase.co:5432/postgres`.
     Si el job de GitHub falla por red (la conexión directa de Supabase es solo IPv6 y los runners de
     GitHub son IPv4), usar el **session pooler** (mismo host del pooler, puerto 5432, usuario
     `app_migrator.<ref>`): sigue siendo una conexión de sesión y soporta migraciones.
5. Verificar desde tu máquina, sin aplicar nada todavía:

   ```bash
   DATABASE_MIGRATION_URL='<url-migración>' bun run --cwd packages/db prisma migrate status
   ```

   Debe decir que hay migraciones pendientes (la base está vacía). Las migraciones las aplica el
   workflow `migrate.yml` al hacer merge a `main`; para la primera vez se puede correr a mano con
   `DATABASE_MIGRATION_URL='<url>' bun run --filter @ancla/db db:migrate:deploy`.
6. Datos iniciales (después de migrar): organización, ajustes, roles, horario de culto, calendario anual
   y el borrador de la política de privacidad. **Siempre con `SEED_PROFILE=production`**: sin esa
   variable el seed carga contenido de ejemplo (equipo, ministerios, posts, sermones, podcasts, avisos y
   suscriptores de prueba). El cliente del seed usa `DATABASE_URL`: apuntala a la URL de **migración**
   (dueña de las tablas), nunca dejes que tome la del `.env` local.

   ```bash
   DATABASE_URL='<url-migración>' DATABASE_MIGRATION_URL='<url-migración>' SEED_PROFILE=production \
     PUBLIC_SITE_URL=https://elancla.uy YOUTUBE_CHANNEL_ID=<UC…> bun run --filter @ancla/db db:seed
   ```

   El primer administrador se crea por invitación, nunca con contraseña de seed. Se hace **después
   de la sección 4 (Vercel)**: el script valida toda la configuración de la API y arma el enlace con
   `CRM_ORIGIN`, así que corre con las variables de producción del proyecto `crm`, bajadas a un
   archivo temporal que no se commitea:

   ```bash
   vercel env pull /tmp/ancla-crm-production.env --environment=production --cwd apps/crm
   cd apps/api && bun --env-file=/tmp/ancla-crm-production.env src/scripts/invite/invite.ts <email> --role admin; cd ../..
   rm /tmp/ancla-crm-production.env
   ```

   - Corre el script **directo, sin `bun run --filter`**: con `--filter` la salida se resume y el
     enlace no se ve (la invitación queda creada y la siguiente corrida responde "pending
     invitation"). El script no manda correo: el enlace solo existe en esa salida.
   - `vercel env pull` no baja las variables *Sensitive* (quedan `[SENSITIVE]`). El script solo usa
     de verdad `DATABASE_URL` (rol `app_runtime`, pooler 6543) y `CRM_ORIGIN`; las demás necesitan
     un valor válido para pasar la validación (los secretos, 32 caracteres o más). Si la contraseña
     tiene `#`, `$`, `@`, `/` o `:`, va codificada en la URL y el valor entre comillas simples.
   - Si quedó una invitación pendiente sin enlace, se revoca con `app_migrator` (el dueño de las
     tablas; `postgres` del SQL Editor de Supabase no tiene permiso) y se vuelve a invitar.

   Imprime el enlace de invitación (válido 7 días, `https://crm.elancla.uy/…`). Cuando esa persona aceptó la invitación, **volvé a correr el mismo seed**: los eventos del calendario
   y el borrador de privacidad necesitan un autor y se saltean mientras no hay usuarios (el seed es
   idempotente, el resto no cambia).

## 2. Backblaze B2 (archivos y backups)

Tres buckets y **una application key por bucket**, con las capacidades mínimas (B2 limita una key a un
bucket). Anotá el *keyID* y la *applicationKey* de cada una: la clave se muestra una sola vez.

| Bucket | Visibilidad | Key | Capacidades |
|---|---|---|---|
| `ancla-public` | Público | `ancla-public-key` | `readFiles`, `writeFiles`, `deleteFiles` |
| `ancla-private` | Privado | `ancla-private-key` | `listBuckets`, `readFiles`, `writeFiles`, `deleteFiles` |
| `ancla-backups` | Privado | `ancla-backups-key` | `listBuckets`, `writeFiles` (solo escritura desde Actions) |

(Los nombres de bucket son únicos en todo B2: si están tomados, usá un sufijo y ajustá las variables.)

1. **CORS del bucket privado** (subidas directas del navegador). En B2 (Bucket Settings → CORS Rules o con
   `b2 bucket update --cors-rules`):
   - origen permitido: `https://crm.elancla.uy`;
   - operaciones: `s3_put` (y `s3_get`, `s3_head` si hace falta);
   - cabeceras permitidas: `Content-Type` (el `*` también sirve);
   - cabeceras expuestas: `ETag`.
2. **Lifecycle de `ancla-backups`**: regla "borrar versiones a los 30 días" (*Keep only the last version*
   más "delete after 30 days"). La retención de 30 días vive acá, no en el código.
3. Anotar el **endpoint S3** del bucket (por ejemplo `https://s3.us-west-004.backblazeb2.com`): va tal
   cual en `S3_ENDPOINT` y en `BACKUP_S3_ENDPOINT`. La región (`us-west-004`) sale del endpoint.

## 3. Cloudflare (`media.elancla.uy`)

1. Zona `elancla.uy` en Cloudflare, con los nameservers del registrador apuntando a Cloudflare.
2. Registro DNS `media` → CNAME al *friendly URL* del bucket público de B2 (`f004.backblazeb2.com`),
   proxied (nube naranja).
3. Regla de transformación de la ruta: reescribir a `/file/ancla-public/<ruta>` (para que
   `https://media.elancla.uy/<clave>` sirva `/file/ancla-public/<clave>`), o usar un Worker con ese
   mapeo si preferís dejar la URL sin prefijo.
4. Cache Rule para `media.elancla.uy`: *Eligible for cache*, Edge TTL **1 año** y Browser TTL 1 año.
   Es seguro porque las claves llevan el `fileId` (el contenido de una clave nunca cambia):
   `Cache-Control: public, max-age=31536000, immutable`.
5. SSL/TLS en modo **Full (strict)**. HSTS lo manda cada app; no lo actives además en Cloudflare para el
   dominio raíz sin revisar `includeSubDomains` + `preload`.
6. `MEDIA_PUBLIC_BASE_URL=https://media.elancla.uy`.

## 4. Vercel

Dos proyectos desde el mismo repositorio, con la **rama de producción `main`**:

| Proyecto | Root Directory | Dominio de producción |
|---|---|---|
| `web` | `apps/web` | `elancla.uy` (y `www` redirigiendo) |
| `crm` | `apps/crm` | `crm.elancla.uy` |

1. Importar el repo dos veces (una por proyecto), poniendo el *Root Directory* correspondiente y
   *Production Branch* = `main`. `develop` queda como la rama de *preview* estable (sitio de prueba
   contra `crmtest`).
2. **Variables de entorno por entorno** (Production / Preview). Ningún preview recibe credenciales de
   producción: en *Preview* van los valores de staging (`crmtest`); en *Production*, los reales.

   Proyecto `crm` (API incluida):

   | Variable | Production |
   |---|---|
   | `DATABASE_URL` | URL runtime (pooler 6543, `pgbouncer=true`) |
   | `BETTER_AUTH_SECRET` | secreto propio (≥ 32) |
   | `BETTER_AUTH_URL` / `NEXT_PUBLIC_BETTER_AUTH_URL` / `CRM_ORIGIN` | `https://crm.elancla.uy` |
   | `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | cliente OAuth (redirect `https://crm.elancla.uy/api/auth/callback/google`) |
   | `SMTP_URL` / `MAIL_FROM` | SMTP de Resend / `El Ancla <no-reply@elancla.uy>` |
   | `YOUTUBE_API_KEY` | key de Google Cloud con YouTube Data API v3 |
   | `S3_ENDPOINT`, `S3_PRESIGN_ENDPOINT`, `S3_REGION` | endpoint de B2 (dos veces) y su región |
   | `S3_PRIVATE_BUCKET`, `S3_PRIVATE_KEY_ID`, `S3_PRIVATE_SECRET` | bucket y key privados |
   | `S3_PUBLIC_BUCKET`, `S3_PUBLIC_KEY_ID`, `S3_PUBLIC_SECRET` | bucket y key públicos |
   | `MEDIA_PUBLIC_BASE_URL` | `https://media.elancla.uy` |
   | `CRON_SECRET` | secreto propio (≥ 32); Vercel lo envía como `Authorization: Bearer` a los crons |
   | `VIEW_HASH_SECRET`, `NEWSLETTER_TOKEN_SECRET` | secretos propios (≥ 32) |

   Proyecto `web`:

   | Variable | Production |
   |---|---|
   | `API_URL` | `https://crm.elancla.uy` |
   | `SITE_API_KEY` | site key (ver sección 7) |
   | `SITE_CHURCH_SLUG` | `el-ancla` |
   | `PUBLIC_GSC_VERIFICATION` / `PUBLIC_BING_VERIFICATION` | códigos de verificación (opcionales) |

   Ningún secreto lleva prefijo `NEXT_PUBLIC_`/`PUBLIC_` (solo las URLs públicas y los códigos de
   verificación). Los previews **no** deben tener `DATABASE_URL` de producción.
3. **Migraciones fuera de Vercel**: el *Build Command* de ambos proyectos no corre `prisma migrate`; las
   aplica `migrate.yml` desde GitHub. Verificar que ningún *Build Command* personalizado lo haga.
4. **Dominios**: agregar `elancla.uy`/`www.elancla.uy` al proyecto `web` y `crm.elancla.uy` al proyecto
   `crm`; crear en Cloudflare (o el DNS que corresponda) los registros que Vercel indique. Dejarlos en
   *DNS only* (nube gris) para Vercel, salvo que se decida otra cosa.
5. **Crons**: los de `apps/crm/vercel.json` se registran solos al desplegar `main` (recordatorios del
   calendario 13:00, plataformas 05:00, newsletter 06:00, media 04:00 y vistas del blog 04:30, todos UTC).
   El plan Hobby admite crons diarios; si Vercel reporta que el uso no entra en Hobby, pasar a Pro.
6. **IP de auditoría**: confirmar que el proxy de producción sobrescribe `X-Forwarded-For` (la IP de la
   auditoría y del rate limit sale de ahí): probar con
   `curl -s -H 'X-Forwarded-For: 1.2.3.4' https://crm.elancla.uy/api/...` y revisar la IP en la auditoría
   de la acción; no debe ser `1.2.3.4`.

## 5. GitHub (environments y secretos)

Crear los dos *environments* (Settings → Environments) y cargar los secretos **por environment**. Los
nombres son exactos: los usan `migrate.yml` y `backup.yml`.

| Environment | Secreto | Valor |
|---|---|---|
| `staging` | `DATABASE_MIGRATION_URL` | conexión directa de `crmtest` (rol `app_migrator`) |
| `production` | `DATABASE_MIGRATION_URL` | conexión directa de producción (sección 1) |
| `production` | `DATABASE_BACKUP_URL` | rol `app_migrator`, conexión directa (ver abajo) |
| `production` | `BACKUP_BUCKET` | `ancla-backups` |
| `production` | `BACKUP_S3_ENDPOINT` | endpoint de B2 |
| `production` | `BACKUP_S3_KEY_ID` | keyID de `ancla-backups-key` |
| `production` | `BACKUP_S3_SECRET` | applicationKey de `ancla-backups-key` |

Sobre `DATABASE_BACKUP_URL`: usar la conexión de **`app_migrator`** (dueño de las tablas). Las migraciones
activan RLS con `ENABLE` (no `FORCE`), así que el dueño ve todas las filas y `pg_dump` sale completo.
Un rol de solo lectura común **no** sirve: RLS le ocultaría las filas (o `pg_dump` fallaría). Si se prefiere
mínimo privilegio, crear un rol `app_backup` con `GRANT SELECT` sobre las tablas del esquema `public` y
`BYPASSRLS` (si Supabase permite crearlo) y comprobar con el roundtrip de la sección "Restauración mensual"
que el backup tiene los mismos conteos que producción.

Opcional pero recomendado: en `production`, *Required reviewers* y *Deployment branches: main*, para que
solo `main` use los secretos de producción.

Cargar un secreto sin que aparezca en el historial de la shell:

```bash
gh secret set DATABASE_MIGRATION_URL --env production   # pega el valor cuando lo pida
```

## 6. Clave `age` (backups)

El backup se cifra con la **clave pública** versionada en el repo; solo quien tenga la privada puede
leerlo. Mientras `ops/backup/age-recipient.txt` tenga el marcador, `backup.yml` falla con un mensaje
claro.

```bash
age-keygen -o ancla-backup.key        # imprime "Public key: age1…"
age-keygen -y ancla-backup.key        # vuelve a mostrar solo la pública
```

1. Guardá `ancla-backup.key` (la **privada**) **fuera de línea**: gestor de contraseñas + copia en un
   pendrive/papel en un lugar seguro, con el administrador del sistema. **Sin esa clave los backups no se
   pueden leer**; si se pierde, hay que generar otro par (ver `secrets-rotation.md`).
2. Reemplazá la línea del marcador en `ops/backup/age-recipient.txt` por la pública (`age1…`) en una
   rama `chore/…` y hacé el PR a `develop`.
3. **Nunca** commitees la privada ni la pegues en un issue o en el chat.

## 7. Site key de la web y ajustes del sitio

1. Con el CRM en producción y tu usuario administrador creado (sección 1, paso 6): Configuración → Sitio
   web → crear una site key. Se muestra **una sola vez**: copiala a `SITE_API_KEY` del proyecto `web` en
   Vercel y redeployá `web`.
2. En **Ajustes del sitio** del CRM:
   - `publicSiteUrl` = `https://elancla.uy` (con https): de ahí salen los enlaces de confirmación y de baja
     del newsletter y los de los artículos;
   - `youtubeChannelId` del canal (empieza con `UC`) si el seed no lo tomó;
   - publicar la página **`privacidad`** antes de activar la sección `newsletter` (arranca apagada).
3. Verificar la cuota de **Resend**: el envío va en el mismo request, a 2 correos por segundo, para
   listas de unos 250 como máximo; los límites diarios y mensuales del plan tienen que cubrir la lista
   real.

## 8. Importar los sermones

Necesita `YOUTUBE_API_KEY`, el `youtubeChannelId` cargado y un usuario admin en la organización. Corre
desde la raíz del monorepo con un `.env` que apunte a producción (**borrar el `.env` temporal después**):

```bash
bun run --filter @ancla/api import:sermons -- --org el-ancla --playlist <id> --dry-run   # primero
bun run --filter @ancla/api import:sermons -- --org el-ancla --playlist <id>
```

El script es idempotente: lo que ya está enlazado a un video se omite. Los programas y episodios de
podcast se cargan a mano desde `/podcasts` en el CRM.

## 9. Verificación final

1. **Migraciones al día** en producción:
   `DATABASE_MIGRATION_URL='<url>' bun run --cwd packages/db prisma migrate status`.
2. **Cabeceras** (deben coincidir con `docs/implementation/architecture/security.md` §4):

   ```bash
   for url in https://elancla.uy https://crm.elancla.uy/login https://media.elancla.uy/<una-clave>; do
     echo "== $url"; curl -sI "$url" | grep -iE 'strict-transport|content-security|x-content-type|referrer|permissions|cross-origin-opener|x-robots|cache-control'
   done
   ```

   Web: HSTS (`max-age=63072000; includeSubDomains; preload`), CSP, COOP `same-origin`, `nosniff`. CRM:
   además `X-Robots-Tag: noindex` y CSP con nonce. Media: `Cache-Control: … immutable`.
3. **Crons**: en Vercel → Settings → Cron Jobs, comprobar los cinco y disparar uno a mano:
   `curl -H "Authorization: Bearer $CRON_SECRET" https://crm.elancla.uy/api/internal/media/purge` → `200`.
   Sin el header debe responder `401`.
4. **Primera corrida del backup**: Actions → *Backup* → *Run workflow*. Debe terminar verde y dejar
   `daily/AAAA-MM-DD.dump.age` en el bucket de backups.
5. **Restaurar ese backup** en una base vacía y verificarla (siguiente sección). Sin esto el backup no
   cuenta como probado.

## 10. Desafío de verano (1.12, D-60/D-61)

Se hace una sola vez, después del release que trae la 1.12 a `main` (`migrate.yml` aplica
`20261207000000_sites` y `20261207100000_challenges`). El sitio viejo (Astro + Sanity) sigue
desplegado hasta el paso 6 y queda pausado como rollback; Sanity no se toca.

1. **Key y dirección del sitio**: CRM → Configuración → Sitio web → crear una site key con
   *Sitio* = **Desafío de verano** (se muestra una sola vez) y cargar *Dirección* =
   `https://desafio.elancla.uy` en la tarjeta "Sitio del Desafío de verano". Sin dirección, la web
   principal no muestra el acceso aunque haya edición activa.
2. **Proyecto `desafio` en Vercel**: importar el repo otra vez con *Root Directory* `apps/desafio` y
   *Production Branch* `main`. Variables (Production; en Preview, las de `crmtest`):

   | Variable | Production |
   |---|---|
   | `API_URL` | `https://crm.elancla.uy` |
   | `CHALLENGE_SITE_API_KEY` | la key del paso 1 (una key `main` responde 401) |
   | `SITE_CHURCH_SLUG` | `el-ancla` |

   Desplegar y probar en la URL `*.vercel.app` del proyecto: sin edición activa muestra "pronto"
   (`noindex`).
3. **Importar los devocionales de Sanity** desde la raíz, con un `.env` temporal que apunte a
   producción (base **y** variables `S3_*`/`MEDIA_PUBLIC_BASE_URL`, porque sube las imágenes; **borrarlo
   después**). El dataset es público, no hace falta token:

   ```bash
   bun run --filter @ancla/api import:devotionals -- --org el-ancla --dry-run   # revisar la tabla
   bun run --filter @ancla/api import:devotionals -- --org el-ancla
   ```

   Crea la edición 2025 (Efesios) con sus 11 devocionales publicados con la fecha original y da de
   alta a los autores con el rol de autor de devocional (los que ya existen por nombre se reutilizan;
   si un nombre coincide con más de una persona, el devocional se saltea con un aviso). Es
   idempotente: re-ejecutarlo no duplica nada. Revisar en `/challenges` autores, pasajes e imágenes.
4. **Edición activa**: el sitio muestra solo la edición activa. Activar la 2025 (para que las URLs
   viejas sigan respondiendo) o crear y activar la del año en curso cuando esté lista; las URLs de
   devocionales de otra edición redirigen (302) a la portada.
5. **Privacidad**: el desafío usa GTM (`GTM-MLQJV3RN`) y Hotjar (5277188) solo en producción, sin
   banner. Agregar la mención de Hotjar a la página **`privacidad`** del CRM (el pie del desafío
   enlaza a `https://elancla.uy/privacidad`) y publicarla **antes** del paso 6.
6. **Dominio**: quitar `desafio.elancla.uy` del proyecto viejo, agregarlo al proyecto `desafio` y
   ajustar el DNS que indique Vercel. Pausar el proyecto viejo (no borrarlo) como rollback.
7. **GTM**: en el contenedor `GTM-MLQJV3RN`, confirmar que las etiquetas disparan en
   `desafio.elancla.uy` (Vista previa) y, si GA4 filtra por hostname, sumar el dominio.
8. **Verificación**:

   ```bash
   curl -sI https://desafio.elancla.uy | grep -iE 'content-security|x-robots|strict-transport'
   curl -s https://desafio.elancla.uy/robots.txt
   curl -s -o /dev/null -w '%{http_code} %{redirect_url}\n' https://desafio.elancla.uy/devocionales/no-existe
   ```

   Sin `X-Robots-Tag: noindex` en producción (sí en previews), `robots.txt` con el sitemap, y una URL
   desconocida → `302` a la portada. En `elancla.uy` aparecen la pastilla del Nav y el bloque de la
   portada mientras haya edición activa (tardan hasta un minuto por el caché de ajustes).

## Restauración mensual

El primer día de cada mes `restore-reminder.yml` abre el issue "Probar restauración del backup". Se hace
siempre contra una base **vacía y temporal**, nunca contra producción.

1. Crear una base vacía (otro proyecto Supabase gratuito, o un Postgres 17 local):
   `docker run -d --name restore-test -e POSTGRES_PASSWORD=restore -p 5440:5432 postgres:17-alpine`
   y, si hace falta, los roles `app_migrator`/`app_runtime` (sección 1, paso 3), porque el backup
   conserva los `GRANT`.
2. Tener a mano la clave privada `age` (el administrador la guarda fuera de línea).
3. Correr el script. La key de `ancla-backups-key` solo escribe: para bajar el backup usá una key de B2 con
   `readFiles` sobre `ancla-backups` (temporal, bórrala después) o bajá el archivo a mano y pasalo con `--file`.
   El script baja el backup, lo descifra, lo restaura y verifica migraciones y conteos:

   ```bash
   BACKUP_S3_ENDPOINT=<endpoint> BACKUP_S3_KEY_ID=<keyID-de-lectura> BACKUP_S3_SECRET=<clave> \
   bun run ops:restore -- \
     --file s3://ancla-backups/daily/AAAA-MM-DD.dump.age \
     --identity ./ancla-backup.key \
     --target postgresql://postgres:restore@localhost:5440/postgres
   ```

   También acepta un archivo local (`--file ./AAAA-MM-DD.dump.age`). Sin `age`/`pg_restore` instalados,
   el script usa un contenedor (necesita Docker). La base destino debe estar vacía y el usuario del
   `--target` debe ser dueño del esquema `public` (el script aborta si ya hay tablas).
4. Resultado esperado: `OK: Database schema is up to date.` y los conteos de `organizations`, `users` y
   `content_revisions` (comparalos con producción: deben ser parecidos, no idénticos si pasó un día).
5. Borrar la base temporal (`docker rm -f restore-test`) y la copia local del backup; cerrar el issue
   anotando la fecha y el archivo probado.

La prueba local equivalente, sin cuentas ni claves reales (usa `db-test`, SeaweedFS y un par `age`
descartable), es `bun run test:infra && bun run test:db && bun run ops:backup-roundtrip`.
