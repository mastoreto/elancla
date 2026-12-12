# Seguridad de comunicaciones: API ↔ CRM ↔ Web

Decisiones de origen: D-07, D-08, D-10, D-11, D-16, D-21, D-24, D-25.

## Topología

```
                    Navegador (miembro con sesión)
                               │ HTTPS, cookie de sesión host-only
                               ▼
  crm.<dominio> ──────── Next (CRM) ── /api/* ──► Hono (API) ──► Supabase Postgres (TLS)
                               │  RSC: llamada en proceso            │
                               │  reenviando cookies                 └──► B2 privado (URL firmada)
                               │
  <dominio> ─────────── Astro (web) ── server-to-server ──► /public/v1 (API)
                    Navegador (visitante)   Authorization: Bearer <site key>
                    nunca llama a la API
                    (excepto informe de asamblea y subidas firmadas)

  media.<dominio> ───── Cloudflare CDN ──► B2 público
```

- **Fase 1**: la API se monta dentro del CRM. Mismo origen: sin CORS, cookies host-only.
- **Fase 2** (API en su propio deploy): el CRM sigue exponiendo `/api/*` con un rewrite de Vercel
  hacia la API. El navegador sigue viendo un solo origen; no se abren cookies a `.<dominio>` ni CORS
  con credenciales.

## 1. CRM ↔ API (usuarios autenticados)

| Control | Implementación |
|---|---|
| Transporte | Solo HTTPS; HSTS `max-age=63072000; includeSubDomains; preload` |
| Sesión | Cookie de Better Auth `__Secure-`, `HttpOnly`, `Secure`, `SameSite=Lax` (lo exige el callback de Google), host-only |
| Validación de sesión | En **cada** request de la API contra BD (con caché de cookie corta de Better Auth, ≤ 5 min) |
| Política por rol | D-16, la más restrictiva entre los roles del usuario. Duración máxima: `requireSession` revoca la sesión y responde 401 si `now - session.createdAt` la supera (en cada request). Sesión no persistente: el plugin `roleSessionPolicy` (`core/auth`) reescribe tras cada login (`/sign-in/email`, `/sign-in/social`, `/callback/:id`, `/two-factor/verify-*`) la cookie de sesión sin `Max-Age`/`Expires` y fija la cookie `dont_remember` de Better Auth, que también mantiene sin vencimiento los refrescos posteriores. Verificado contra Better Auth 1.7.25 y cubierto de punta a punta (incluido el login con 2FA) |
| Re-autenticación | `freshAge` para operaciones sensibles: aprobar, exportar, cambiar roles, configurar MFA |
| CSRF | Mutaciones solo con `Content-Type: application/json` (si no, 415); toda mutación con `Origin` distinto de `CRM_ORIGIN` o con `Sec-Fetch-Site` distinto de `same-origin`/`none` → 403. `hono/csrf` solo mira tipos de formulario y acepta si pasa *cualquiera* de los dos chequeos, por eso hay un chequeo propio previo (`core/http/csrf`). Requests sin ninguno de los dos headers (clientes no navegador, llamadas en proceso) pasan: no llevan cookies ambientales. Better Auth valida `trustedOrigins` en sus rutas |
| CORS | Fase 1: no hay (mismo origen). Nunca `*`, nunca credenciales a orígenes no listados |
| Autorización | `requirePermission()` / `allowAnySession` / `allowPublic` declarado en cada ruta + policy de recurso en el use case + `scopeWhere` en las consultas. Una ruta sin declaración hace fallar el test de introspección del router (`app.test.ts`); no es un chequeo de arranque. El CRM oculta menú y secciones con `GET /me/permissions`, pero la API es la autoridad |
| Entrada | Zod `.strict()`; tamaño máximo de body; fechas y montos con formato estricto |
| Salida | Solo DTOs; `Cache-Control: private, no-store` en toda respuesta salvo la de una ruta que declara el suyo (la API pública, §2) |
| Rate limit | Better Auth (login, 2FA) con almacenamiento en BD; los endpoints públicos propios (vista previa y aceptación de invitación) usan `core/http/rateLimit` sobre la misma tabla; reglas de Vercel Firewall por ruta sensible. Ambos se llavean por la IP de `X-Forwarded-For`: el proxy de producción debe sobrescribirla (1.11) |
| 2FA en login social | El plugin `twoFactor` oficial solo intercepta login por credencial. `socialTwoFactorGuard` (`core/auth`) hace lo mismo tras `/callback/:id` y `/sign-in/social`: borra la sesión recién creada y emite la cookie `two_factor`, de modo que `verifyTotp`/`verifyBackupCode` terminan el login. Replica comportamiento de Better Auth 1.7.25; un test lo cubre de punta a punta |
| Alta de usuarios | `POST /api/auth/sign-up/email` público responde 404. El único alta es una invitación pendiente: `databaseHooks.user.create.before` rechaza cualquier otro caso (email o Google). Vínculo de cuentas solo explícito |
| Operaciones sensibles | `freshAge` de 10 min: vincular proveedor, configurar 2FA y crear contraseña exigen sesión reciente (`freshSessionGuard`, `requireFreshSession`) |
| Errores | Problem Details sin detalles internos; `requestId` para correlacionar |

## 2. Web ↔ API (contenido público)

- La web llama a `/api/public/v1/...` **desde el servidor** (SSR), nunca desde el navegador del
  visitante.
- Se identifica con una **site key** por sitio: `Authorization: Bearer sk_<keyId>_<secreto>` (`keyId` = UUID del registro, `secreto` = 32 bytes aleatorios en base64url). El guard busca la key por id y compara `sha256(secreto)` en tiempo constante; sin key, mal formada, inexistente, revocada, secreto incorrecto, de otra iglesia o de un sitio de otro tipo (D-60: cada ruta declara si es del sitio principal o del desafío) → el **mismo** 401.
  - Se guarda solo el hash (SHA-256) en BD; el secreto se muestra una vez al crearla.
  - Alcance mínimo: leer contenido **publicado** de su organización. No puede escribir ni ver
    borradores.
  - Rotable sin downtime (máximo dos claves activas **por sitio**, D-60; la tercera es 409) y revocable (`revokedAt`, la fila queda y la revocación se audita).
  - Vive en variables de entorno del servidor del sitio (`SITE_API_KEY` en la web, `CHALLENGE_SITE_API_KEY` en el desafío; nunca `PUBLIC_`).
- El contenido publicado es público por naturaleza: la key no protege un secreto, sirve para
  **identificar el sitio** (qué organización, qué secciones), limitar abuso y poder cortar el acceso.
- Respuestas con `Cache-Control: public, s-maxage=60, stale-while-revalidate=300`. Variación por
  iglesia incluida en la URL (`/api/public/v1/:churchSlug/...`), así el caché nunca mezcla iglesias.
  Consecuencia aceptada: una key revocada puede seguir sirviendo desde el CDN hasta ~6 minutos
  (el contenido es público por naturaleza). Los errores (401, 404) no se cachean.
- **Sin rate limit propio hasta 1.11**: `rateLimit` se llavea por IP y aquí la IP es la del
  servidor web, así que limitaría a todo el sitio. En 1.11: regla de Vercel Firewall por ruta, o un
  límite por `keyId` si hay abuso.
- Los DTOs públicos son un subconjunto explícito: nunca incluyen IDs de usuarios, emails, notas
  internas ni datos de tesorería.

## 3. Navegador ↔ API sin sesión (casos acotados)

**Informe de asamblea** (D-11):

1. La página `/informe/[code]` no contiene datos del informe.
2. El navegador pide ubicación y hace `POST /public/v1/assembly-reports/:code/open` con coordenadas.
3. La API valida: código con entropía alta (≥ 128 bits, no adivinable), vigencia, geocerca en
   servidor, rate limit por IP y por código.
4. Si pasa, devuelve el informe con `Cache-Control: no-store` y lo audita (código, hora, distancia,
   IP, user agent). Si no, 403 genérico, sin decir qué falló.
5. La página de informe es la única con `Permissions-Policy: geolocation=(self)`.

**Escrituras anónimas desde la web** (visitas D-32, newsletter D-34):

1. El navegador nunca llama a la API: envía a un endpoint del **mismo dominio de la web**
   (`/api/views`, `/api/newsletter`), que reenvía a la API desde el servidor con la site key.
2. Visitas: `sendBeacon` tras cargar el artículo; deduplicación diaria con hash de IP + user agent +
   sal que rota cada día y **no se guarda** (no hay forma de recuperar la IP); se descartan bots
   conocidos; rate limit. Solo se persiste el conteo agregado por artículo y día.
   *Como quedó (1.4a):* la web reenvía `{ ip, userAgent }` a `POST /public/v1/:churchSlug/posts/:slug/views`
   y la API guarda `HMAC-SHA256(VIEW_HASH_SECRET, día + ip + ua)` en `PostViewVisitor` (el día en la
   zona horaria de la organización); si es nuevo suma en `PostViewDaily`. `GET /internal/blog/views/purge`
   (secreto de cron) borra los hashes de días anteriores, y cada visita limpia los del mismo artículo.
   Rate limit de 30/min por IP reenviada (`x-forwarded-for`), 429 al excederlo.
3. Newsletter: doble opt-in, rate limit por IP, respuesta idéntica exista o no el email.
   *Como quedó (1.9):* la web reenvía a `POST /public/v1/:churchSlug/newsletter/{subscribe,confirm,unsubscribe}`
   con la site key. `subscribe` responde siempre 202 con el mismo cuerpo, exista o no el email, y tiene rate limit
   de 5 cada 10 minutos por IP reenviada (429); la IP **no se guarda** y la auditoría pública no lleva IP ni user
   agent. La confirmación usa 32 bytes aleatorios de los que solo se guarda el sha256 (vence a los 7 días); el token
   de baja no se guarda: es `<id>.<HMAC-SHA256(NEWSLETTER_TOKEN_SECRET, "unsubscribe:" + id)>`, se compara con
   `timingSafeEqual` y funciona sin sesión. `confirm` y `unsubscribe` responden 200 sin datos o 410 `invalid_token`,
   y nunca devuelven el email. La web no actúa con un GET (los escáneres de correo abren los enlaces): las páginas
   `/newsletter/{confirmar,baja}` muestran un botón dentro de un `<form method="post">` y llevan `noindex`. Los
   envíos llevan `List-Unsubscribe` y `List-Unsubscribe-Post` (RFC 8058). El CRM no da altas (el consentimiento tiene
   que venir del suscriptor), no exporta la lista y permite borrar a un suscriptor con sus entregas; la auditoría
   de ese borrado guarda solo el id. Un honeypot (`website`) frena a los bots simples; sin Turnstile por ahora.

**Participantes del Desafío** (D-62, D-63, D-64; desde 1.13):

1. El navegador solo habla con `desafio.elancla.uy`: `/api/challenge/*` (`apps/desafio/src/pages/api/challenge/[...path].ts`)
   reenvía a `/public/v1/:churchSlug/challenge/...` con la key `CHALLENGE`, la IP del visitante en
   `X-Challenge-Client-Ip` (la API la usa para el rate limit solo si la key es válida) y el token del participante
   en `X-Participant-Token`. Una tabla cerrada de rutas (`utils/participantRoute`) define qué se reenvía; el resto es 404.
2. El token del dispositivo vive en una cookie `HttpOnly`, `SameSite=Lax`, `Secure` en https: los scripts de la página
   nunca lo ven. El participante anónimo se crea en la primera escritura (marcar una lectura), no al visitar.
   Si la API ya no reconoce el token (lo borró el CRM), la escritura crea uno nuevo; si al verificar un correo la API
   entrega un token de otra cuenta, la cookie lo reemplaza y la respuesta no lo incluye.
3. Las escrituras con `Origin` de otro sitio se rechazan (403); el cuerpo tiene un máximo de 8 KB; todo es `no-store`.
4. Web Push: el service worker (`public/sw.js`) solo muestra el aviso y abre el sitio; no cachea nada.
5. **Modo app** (D-65): la app Android habla con el mismo BFF y se identifica con `X-Desafio-Client: android`. Como no
   tiene cookie, manda el token en `X-Participant-Token` (solo se lee si no hay cookie) y lo guarda en el almacén seguro
   del teléfono. El BFF le devuelve el token **solo a ella**: en la cabecera `X-Participant-Token` cuando creó un
   participante (primera escritura o reintento tras un 401) y también en el cuerpo al verificar el código de email. La
   web nunca recibe el token. La app no manda `Origin`, así que las reglas de 403, 8 KB, timeout de 5 s y reenvío de IP
   no cambian. Con ese header el participante nuevo se crea con `client: android`. La site key nunca viaja en el APK.
6. **Contenido para la app**: `GET /api/challenge/content?locale=` (edición activa y días) y
   `GET /api/challenge/devotionals/{slug}?locale=` (un día) están en la tabla cerrada como solo `GET`, sin participante,
   con el mismo DTO público que usa Astro.
7. **Ingreso con Google**: `POST /api/challenge/google` reenvía el ID token de Google a
   `POST /participants/google`, que hace lo mismo que verificar un código de email (vincular, reusar o fusionar) con el
   email que prueba el token. La API lo valida con `jose` contra el JWKS de Google (`iss` de Google, `aud` en
   `GOOGLE_OAUTH_CLIENT_IDS`, `exp`, `email_verified === true`); sin client IDs configurados responde 503
   `google_unavailable`, y un token inválido 401 `google_token_invalid`. El BFF no trata ese 401 como "participante
   borrado" (no crea uno nuevo): el visitante conserva su avance. El client ID de OAuth es público y puede ir al
   navegador y a la app; no hay secreto de Google en ninguno de los dos. El sitio carga `accounts.google.com/gsi/client`
   solo en "Mi desafío" y su CSP lo permite (`script-src`, `style-src`, `frame-src`, `connect-src`); el
   `Cross-Origin-Opener-Policy` del sitio es `same-origin-allow-popups` porque el botón de Google abre una ventana.

**Subida de archivos** (D-06):

1. El CRM pide `POST /api/media/uploads` (autenticado y con el permiso del **propósito**, p. ej.
   `content:create` o `vouchers:create`) con tipo y tamaño declarados. Fuera de lo que permite el
   propósito → 400.
2. La API genera la clave del objeto (`<organizationId>/<fileId>`; el cliente nunca elige la ruta) y
   una URL prefirmada de PUT que vence en 5 min. **Toda subida va al bucket privado (cuarentena)**: un
   PUT directo al público serviría HTML o SVG arbitrario desde nuestro dominio antes de `finalize`.
   La URL firma `content-type` y `content-length`: el storage rechaza otro tipo o tamaño.
3. El navegador sube directo al storage (CORS limitado al origen del CRM).
4. `POST /api/media/uploads/:id/finalize` (solo quien subió; si no, 404; doble `finalize`, 409): la API
   verifica el objeto con `head` (tamaño = declarado ≤ máximo), lo lee, comprueba el **tipo real por
   magic bytes** (`detectContentType`, tabla de firmas solo de la allowlist: sin dependencia) y calcula
   SHA-256. Si algo falla borra objeto y fila, audita `media.rejected` y responde 422. Si pasa, las
   imágenes públicas generan variantes `webp`/`avif` en el bucket público; el original **queda
   privado** (permite regenerar y no publica el EXIF).
5. Variantes con `sharp`: `limitInputPixels: 40_000_000` (bombas de descompresión), sin metadatos
   (EXIF/GPS fuera) y con la orientación ya aplicada. Claves con el `fileId` (UUIDv7, nunca se reutiliza)
   y contenido inmutable: caché largo en el CDN sin hash en la clave.
6. Descargas privadas (`GET /api/media/:id/download`): URL firmada de **60 s** con
   `response-content-disposition=attachment`, emitida solo después de autorizar y de escribir la
   auditoría de forma **estricta** (si el insert de auditoría falla, no hay URL). Alcance `all` ve
   todo; `own` y `ministry` solo lo que subió el usuario (hasta que 2.3 enlace archivos a su orden).
7. Limpieza: un cron diario (`GET /api/internal/media/purge` con `Authorization: Bearer CRON_SECRET`,
   comparación en tiempo constante, sin sesión) borra las subidas pendientes de más de 1 h
   (auditadas como `media.purged`, actor `cron`). También se corre a mano con `media:purge`.

## 4. Cabeceras

| Cabecera | CRM | Web |
|---|---|---|
| `Strict-Transport-Security` | sí (`max-age=63072000; includeSubDomains; preload`, desde `proxy.ts`) | sí (mismo valor, en `apps/web/vercel.json`) |
| `Content-Security-Policy` | estricta con nonce (generado en `proxy.ts`), `frame-ancestors 'none'`; `connect-src` suma el origen de subida (`S3_PRESIGN_ENDPOINT`) e `img-src` el de `MEDIA_PUBLIC_BASE_URL`, ambos desde env; `img-src` suma también `https://i.ytimg.com` (1.7b: miniaturas de YouTube en la vista previa, las sugerencias y la tarjeta de plataforma del sermón) | estricta; orígenes de YouTube/Spotify/media explícitos. **Requisito para la web de 1.7c** (la API ya sirve `videoId` y miniaturas): `frame-src https://www.youtube-nocookie.com` (reproductor del sermón) e `img-src https://i.ytimg.com` (miniaturas de YouTube cuando el sermón no tiene portada propia), sin abrir `youtube.com` ni `*.ytimg.com`. La web de podcasts (1.7d) usa las mismas dos fuentes (reproductor del episodio bajo demanda y miniatura de YouTube cuando no hay portada propia) y no suma otras: los botones de Spotify y Apple son enlaces salientes, no recursos incrustados. **Estado:** aplicada en `apps/web/vercel.json` (cabecera de Vercel; el server Node local no la manda): `default-src 'self'`, `frame-src https://www.youtube-nocookie.com https://www.google.com` (Maps), `font-src`/`style-src` con Google Fonts, `connect-src 'self'` más GA4 (`*.google-analytics.com`, `analytics.google.com` y `*.analytics.google.com` —el comodín no cubre el dominio a secas, adonde GA4 manda los hits—, `www.googletagmanager.com`, y `www.google.com` + `*.g.doubleclick.net` por Google Signals), `script-src` y `frame-src` suman `https://www.googletagmanager.com` (Google Tag Manager, que solo se carga en producción: `VERCEL_ENV=production`), `object-src 'none'`, `base-uri`/`form-action 'self'`, `frame-ancestors 'self'`. Techos conocidos: `script-src` lleva `'unsafe-inline'` porque `<ClientRouter />` no es compatible con la CSP por hashes de Astro (subir a hashes/nonce si se deja de usar), y `img-src` admite `https:` porque el origen de medios (`MEDIA_PUBLIC_BASE_URL` de la API) no se conoce en el build de la web |
| `X-Content-Type-Options: nosniff` | sí | sí |
| `Referrer-Policy: strict-origin-when-cross-origin` | sí | sí |
| `Permissions-Policy` | todo deshabilitado salvo geolocalización en `/informe` | ya existe en `vercel.json` |
| `Cross-Origin-Opener-Policy: same-origin` | sí | sí (en `apps/web/vercel.json`) |
| `X-Robots-Tag: noindex` | sí (todo el CRM) | solo fuera de producción (staging y previews, desde `middleware.ts`) |

El test estático `scripts/ops/securityHeaders/securityHeaders.test.ts` (dentro de `bun run test`) compara esta tabla con `apps/web/vercel.json` y con lo que arma `buildSecurityHeaders` en `proxy.ts` (es estático porque el server Node local no manda las cabeceras de `vercel.json`). Tras el lanzamiento, `docs/runbooks/provisioning.md` (sección 9) suma un `curl -I` contra producción.

## 5. Secretos y conexiones

- Variables validadas al arrancar por `packages/env`, con un schema **por app** (la web no conoce los
  secretos de la API y viceversa). Faltante = la app no arranca.
- Ningún secreto con prefijo `NEXT_PUBLIC_` / `PUBLIC_`.
- Postgres: la API usa el rol `app_runtime` (sin DDL, sin `UPDATE`/`DELETE`/`TRUNCATE` en
  `audit_logs`: la inmutabilidad es por **privilegio**, porque RLS sin policy de `UPDATE` actualizaría
  0 filas en silencio) por el pooler; las migraciones usan `app_migrator` por conexión directa, solo en el pipeline de deploy.
- RLS activado en todas las tablas sin políticas para roles de la Data API (D-21).
- Storage: una key de aplicación **por bucket** con permisos mínimos (B2 restringe una key a un bucket; el puerto `FileStorage` es por bucket por eso). La API valida su esquema `S3_*` y `CRON_SECRET` (≥ 32) de forma perezosa en `core/storage`.
- Rotación documentada en `docs/runbooks/secrets-rotation.md`: `BETTER_AUTH_SECRET`, credenciales de Postgres, keys de B2, `CRON_SECRET`, `NEWSLETTER_TOKEN_SECRET`, site keys y la clave `age` de los backups.

## 6. Logs

- **Auditoría** (D-10): en BD, durable, append-only. Es la fuente de verdad de "quién hizo qué".
  - `audit_logs` queda fuera de la policy genérica de `app_secure_tables()` (tiene solo `SELECT` e
    `INSERT`); un test lee el catálogo (`has_table_privilege`, `pg_policy`) y falla si una migración
    devuelve `UPDATE`/`DELETE` o la policy `app_runtime_all`.
  - `organizationId` es `ON DELETE RESTRICT`: un cascade borraría el log, porque las acciones
    referenciales corren con los privilegios del dueño de la tabla.
  - `ip` es el primer salto de `X-Forwarded-For` y **se puede falsificar** hasta que el proxy de
    producción (1.11) lo sobrescriba: es una pista, no una prueba. `requestId` sirve para correlacionar,
    no es dato de confianza (el cliente puede mandar el suyo; los hooks reciben el generado por la API).
  - `actorLabel` (email) y el email de los logins fallidos quedan sin poder borrarse: la retención y la
    supresión de datos personales se deciden antes de producción.
  - Un 429 de login no se registra, para que un atacante no pueda llenar el log.
- **Logs de aplicación**: JSON estructurado con `requestId`, ruta, status, duración y usuario
  (ID, no email). Redacción automática de cookies, `Authorization`, tokens y montos de cuerpos. Sirven
  para depurar, no como registro legal (la retención de Vercel es corta).

## 7. Tests de seguridad obligatorios (bloquean el merge)

- Matriz de autorización completa por HTTP (rol × ruta × alcance).
- Cada ruta privada sin sesión → 401; con sesión sin permiso → 403/404.
- Aislamiento de tenant: datos de una organización de prueba B nunca aparecen para A.
- CSRF: mutación con `Origin` ajeno o `Content-Type` de formulario → rechazada.
- Site key: sin key / revocada / de otro sitio → 401; nunca devuelve borradores.
- Informe de asamblea: sin coordenadas o fuera de radio → 403 y ningún dato en la respuesta.
- Respuestas: ningún DTO expone campos fuera del contrato (snapshot del schema).
