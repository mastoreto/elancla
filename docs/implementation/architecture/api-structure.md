# Estructura de la API (`apps/api`)

**Aceptada** (D-24). Toda implementación del backend sigue esta estructura. Capas, patrones y estándar
de consultas: [`backend.md`](./backend.md). Seguridad: [`security.md`](./security.md).

Nombres de código (carpetas, archivos, funciones, variables, tipos) **siempre en inglés**. Los
comentarios de este documento están en español solo como explicación.

## Hoy: dónde está el "backend"

No existe como tal; está repartido:

```
apps/api/src/core/auth/                      Better Auth (Google + email/contraseña, 2FA, rate limit)
apps/api/src/scripts/invite/                 alta del primer admin (crea su invitación)
packages/db/prisma/schema.prisma             schema (sin migraciones)
packages/db/src/index.ts                     cliente Prisma
apps/crm/app/api/[[...route]]/route.ts       monta Hono, incluido /api/auth/* (Better Auth)
apps/crm/app/(dashboard)/layout.tsx          chequeo de sesión
apps/crm/app/informe/[code]/utils/           geocerca y vigencia (corren en el cliente)
apps/crm/app/(dashboard)/*/data/             datos de ejemplo en lugar de API
```

## Objetivo

```
apps/api/
├── package.json
├── tsconfig.json
└── src/
    ├── index.ts                         # barrel: export { app, type AppType } (AppType refleja solo las rutas privadas: con la API pública dentro, `hc<AppType>` supera el límite de profundidad de TypeScript; la pública tiene su OpenAPI)
    ├── app.ts                           # composición: middlewares globales + montaje de módulos
    ├── server.ts                        # entrypoint standalone (fase 2, deploy propio)
    │
    ├── core/                            # transversal; sin lógica de negocio
    │   ├── auth/                        # Better Auth: createAuth/getAuth, socialTwoFactorGuard, puerta de invitaciones, requireSession/Admin
    │   ├── context/                     # request → ctx { user, organization, permissions, requestId }
    │   ├── authz/                       # catálogo de permisos, requirePermission(), scopeWhere()
    │   ├── tenancy/                     # resolución de tenant + filtro automático por organización
    │   ├── audit/                       # writeAudit(client, source, event), auditSource, redact
    │   ├── errors/                      # errores de dominio → Problem Details (HTTP)
    │   ├── http/                        # middlewares: cabeceras, CSRF, rate limit, idempotencia, paginación
    │   ├── db/                          # cliente por request y transacción (unit of work)
    │   ├── sequences/                   # correlativos MOV-2026-000123
    │   ├── storage/                     # puerto FileStorage (uno por bucket), adaptador S3 (createS3Storage), getStorage, getStorageEnv y suite de contrato
    │   ├── ids/                         # uuidV7 (cuando la clave del objeto se deriva del id antes del insert)
    │   ├── mail/                        # interfaz Mailer + adaptador SMTP (Mailpit en dev); plantillas en packages/emails
    │   └── platforms/                   # puerto VideoPlatform (1.7a): createYoutubePlatform({ apiKey, fetch }) con getVideo(s), listRecentUploads, listPlaylistVideos y listChannelPlaylists (paginados, tope 500), getPlaylist y getLiveStream, getVideoPlatform/setVideoPlatformForTests, PlatformRequestError (transporte → 503; en `live`, 200 `{ live: false }` con caché de 15 s) y suite de contrato runVideoPlatformContract; `createRecordedYoutubeFetch` (`recordedYoutubeFetch/`, fixtures grabados) sirve el e2e y la suite de contrato sin red; no hay `PodcastPlatform` hasta que exista el adaptador de Spotify for Creators
    │
    ├── modules/
    │   ├── identity/
    │   │   ├── users/
    │   │   ├── invitations/                 # crear, listar, reenviar, revocar, vista previa y aceptar
    │   │   ├── roles/                   # roles, permisos y política de sesión por rol
    │   │   └── mfa/
    │   ├── content/
    │   │   ├── posts/                   # blog (+ series y categorías)
    │   │   ├── ministryProfile/         # lado de contenido del ministerio (D-20)
    │   │   ├── events/                  # calendario
    │   │   ├── sermons/
    │   │   ├── podcasts/
    │   │   ├── gallery/
    │   │   └── siteSettings/
    │   ├── treasury/
    │   │   ├── accounts/                # dónde está el dinero (efectivo, caja fuerte, bancos)
    │   │   ├── banks/                   # catálogo por país + bancos propios (D-51)
    │   │   ├── funds/                   # de quién es el dinero: general, ministerio, proyecto (D-49)
    │   │   ├── categories/              # rubros (D-44)
    │   │   ├── movements/
    │   │   ├── periods/                 # cierre mensual (D-46)
    │   │   ├── requests/                # solicitudes de dinero
    │   │   ├── purchaseOrders/          # órdenes de compra y rendición (D-42)
    │   │   ├── budgets/
    │   │   ├── projects/                # incluye aportantes cifrados (D-50)
    │   │   ├── ministryFinance/         # lado financiero del ministerio (D-20)
    │   │   ├── reconciliation/          # extractos bancarios (D-47)
    │   │   └── inventory/
    │   ├── governance/
    │   │   ├── reports/
    │   │   ├── assembly/
    │   │   └── voting/
    │   ├── media/                       # subidas firmadas, finalize, variantes de imagen, descarga privada, purga (data/ domain/ lib/ mappers/ policies/ useCases/ guards/)
    │   ├── audit/                       # consulta del log (solo lectura)
    │   ├── siteKeys/                    # alta, listado y revocación de site keys (domain/ data/ mappers/ useCases/)
    │   ├── site/                        # configuración del sitio (GET/PATCH /site/settings, lock por version, auditoría; domain/ data/ mappers/ useCases/)
    │   ├── people/                      # perfiles públicos de persona (D-40): /content/people CRUD, auditoría personProfile.*, initials; domain/ data/ mappers/ useCases/
    │   ├── visit/                       # Visítanos (D-38): GET/PUT /site/visit, reemplazo en transacción, auditoría visit.updated; domain/ data/ mappers/ useCases/
    │   ├── ministries/                  # ministerios (D-29): GET /ministries (0.4), GET/POST /content/ministries, PATCH …/:id/settings, PUT …/:id/leaders, PATCH …/landing, CRUD /content/ministry-categories; auditoría ministry.* y ministryCategory.*; el perfil va por /editorial/ministry; configuración con alcance `all` (requireAllScope); domain/ (resolveMinistryHref, resolveSeo, sortLanding, slugifyMinistryName, requireAllScope) data/ mappers/ useCases/
    │   ├── treasury/                    # tesorería (D-69; 2.1, configuración): GET|PATCH /treasury/settings (fecha de arranque, quórum, años de conservación; PATCH con `settings:edit`, versión 0 = nunca guardado) y /treasury/legal (nombre legal, RUT, personería, domicilio de `Organization`), GET|POST /treasury/banks (catálogo del país con `organizationId` nulo + bancos propios), CRUD /treasury/accounts, /treasury/funds (solo reparar el general o el de un ministerio; sin fondos de proyecto hasta la 2.5) y /treasury/categories (+ PUT …/order), con `…/:id/archive` (`<recurso>:delete`) y `…/unarchive` (`<recurso>:edit`); las lecturas también las abre `movements:view`; bloqueo optimista por `version` (409 `stale_version`); createMinistry crea el fondo del ministerio en la misma transacción (`provisionMinistryFund`); auditoría treasurySettings.*, treasuryLegal.*, bank.*, treasuryAccount.*, fund.*, treasuryCategory.*; tipo de app propio `TreasuryAppType` (montado aparte por la profundidad de TypeScript); cierres: GET /treasury/periods, POST /treasury/periods/:año/:mes/close|reopen, POST /treasury/fiscal-years/:año/close y POST /treasury/retention/purge (`periods:*`, `treasury.retention:purge`), con tipo propio `TreasuryPeriodsAppType`; datos de impresos (`reports:export`, auditados con `report.exported`): GET /treasury/ledger, GET /treasury/movements/pending-documents y GET /treasury/movements/:id/document, con tipo propio `TreasuryPrintablesAppType` y montados antes de `/treasury/movements/:id`; toda escritura de asientos pasa por `assertPeriodOpen`; domain/ (errores, mapUniqueViolation) data/ mappers/ useCases/
    │   ├── calendar/                    # horarios (D-27, D-31; 1.6a): CRUD /content/calendar/schedule-sets, /activities, /exceptions y /places con `content.events:view|edit`; auditoría scheduleSet.*, recurringActivity.*, scheduleException.*, place.*; getPublicServiceTimes y getMinistrySchedule alimentan la API pública; eventos y año (1.6b): GET/POST /content/calendar/events (`events:view|create`), PATCH …/events/:id/settings (visibilidad y audiencia, directo con auditoría), DELETE …/events/:id (solo sin revisión en vivo, `event_live`), GET/POST /content/calendar/years, POST …/years/:year/publish (`calendar.year:publish`, publica el año y pone en vivo los borradores en una transacción), …/copy y …/reviews; el contenido del evento va por /editorial/event (tipo `event`, hook `entityVisibleTo` para los internos); auditoría event.*, calendarYear.*, activityReview.confirmed; recordatorios (1.6d): GET|PUT /content/calendar/reminders (`events:view|edit`, destinatarios por rol o persona), GET /content/calendar/pending (el año por empezar y sus revisiones anuales sin confirmar) y el cron GET /internal/calendar/reminders (`requireCronSecret`, diario en `apps/crm/vercel.json`; email por `packages/emails`; auditoría calendarReminder.*); loadPublicCalendar alimenta GET /public/v1/:churchSlug/calendar; sus rutas tienen tipo propio (`CalendarAppType`) porque con `AppType` el cliente `hc` supera el límite de profundidad de TypeScript; domain/ (localDateIn, resolveScheduleForDate, resolveWeek, selectDayActivities, dateOnly, shiftDateKeepingWeekday, shiftEventDates, selectCopyItems, shouldRemind) data/ mappers/ useCases/
    │   ├── sermons/                     # sermones (D-35; 1.7a): /content/sermons (lista, alta desde un video, DELETE `sermon_live`, platform/refresh), /content/sermon-series (CRUD directo + import de lista de YouTube), /content/platform-lookup y /content/platform/suggestions, GET /internal/platforms/refresh (cron 05:00); `content.sermons:*`; auditoría sermon.* y sermonSeries.*; tipo de app propio `SermonsAppType`; domain/ data/ mappers/ useCases/ (withVideoPlatform: sin plataforma o PlatformRequestError → 503 `platform_unavailable`)
    │   ├── podcasts/                    # podcasts (D-36; 1.7d): CRUD directo /content/podcasts/shows (`show_in_use`, `invalid_host`; `podcasts:view|edit`), /content/podcasts/episodes (lista, alta con video precargado o sin él, `invalid_show`; DELETE `episode_live`), PUT …/episodes/:id/links (enlaces manuales de Spotify y Apple, 204, `link_already_used`); el contenido del episodio va por /editorial/podcast-episode (tipo `podcast-episode`, hook `beforeGoLive`: programa de la org y medios); auditoría podcastShow.* y podcastEpisode.*; tipo de app propio `PodcastsAppType`; getPublicPodcasts y getPublicPodcastShow (sobre loadPodcastCorpus) alimentan GET /public/v1/:churchSlug/podcasts y …/podcasts/:slug; el cron de refresco de sermones también cubre los enlaces de YouTube de los episodios; domain/ (buildEpisodeDraft, deriveManualLinkId, errors) data/ mappers/ useCases/
    │   ├── pages/                       # páginas simples (D-41): GET/POST /content/pages, auditoría simplePage.created; el contenido va por /editorial/simple-page; domain/ data/ mappers/ useCases/
    │   ├── blog/                        # blog (D-32): GET/POST /content/posts, CRUD /content/categories y /content/series, visitas (recordPostView) y GET /internal/blog/views/purge; domain/ (readingStats, buildToc, issueNumbers, seriesState, pickRelated, isVisible, urlDate, isKnownBot, visitorHash…) data/ mappers/ useCases/
    │   ├── editorial/                   # flujo editorial (D-30): domain/ (máquina de estados, availableActions) registry/ (hooks opcionales por tipo: entityExists, validateSnapshot, beforeGoLive; registrados simplePage, blogPost, ministry, event y sermon; slugs/ y media/ son los chequeos genéricos de slugs libres/fijos y medios) guards/ data/ mappers/ notifications/ useCases/
    │   └── public/                      # API pública v1 para sitios (solo contenido publicado): guards/requireSiteKey, useCases, mappers
    │
    └── test/                            # helpers: BD de test, factories, cliente HTTP, matriz de permisos
```

## Anatomía de un módulo (ejemplo: `treasury/movements`)

```
movements/
├── index.ts                             # barrel: exporta solo el router
├── movements.routes.ts                  # controller: HTTP → use case; permiso declarado por ruta
├── movements.policy.ts                  # quién puede qué sobre un movimiento (propiedad, alcance)
├── useCases/                            # un use case por carpeta, con su test
│   ├── createMovement/
│   │   ├── createMovement.ts
│   │   ├── createMovement.test.ts
│   │   └── index.ts
│   ├── editMovement/
│   ├── voidMovement/                    # contra-asiento
│   ├── getMovement/
│   └── listMovements/
├── domain/                              # reglas puras, sin BD ni HTTP
│   ├── movementRules.ts
│   ├── movementRules.test.ts
│   └── index.ts
├── data/                                # consultas Prisma del módulo
│   ├── movementsRepository.ts
│   └── index.ts
└── mappers/                             # fila de BD → DTO del contrato
    ├── toMovementDto.ts
    └── index.ts
```

Reglas:

- Solo se crean las subcarpetas que el módulo necesita (un módulo CRUD simple puede no tener
  `domain/`).
- Un módulo consume a otro **solo** por su barrel, que expone use cases, nunca repositorios.
- `core/` no importa de `modules/`.

## Fuera de `apps/api`, parte del backend

```
packages/db/          schema Prisma + migraciones (se aplican en el deploy, no en runtime)
packages/contracts/   schemas Zod por módulo (inputs y DTOs); la API valida con ellos,
                      el CRM los usa en formularios y de ellos sale el OpenAPI
```

`packages/auth` se eliminó (0.3): el server de Better Auth está en `src/core/auth` (`createAuth()` fábrica, `getAuth()` instancia perezosa) y el cliente en `apps/crm/lib/auth`.

## Archivos y multimedia (`core/storage` + `modules/media`)

- `core/storage`: `FileStorage` (puerto por bucket), `createS3Storage` (único adaptador, `aws4fetch`:
  `fetch` + SigV4, corre en Node, Vercel y Bun), `getStorage("public" | "private")` (memoizado, cada
  bucket con su propia key) y `getStorageEnv()` (esquema propio y perezoso: el CLI `invite` y el resto
  de la API no necesitan credenciales de S3). `fileStorageContract` exporta la suite de contrato.
- `modules/media`: `requestUpload`, `finalizeUpload`, `issueDownload` y `purgeStaleUploads`.
  `media.routes.ts` solo exige sesión (`requireSession`, que también es su declaración de acceso): el
  permiso real lo decide el **propósito** del archivo dentro del use case. `internal.routes.ts`
  (`GET /internal/media/purge`) se protege con `requireCronSecret`, sin sesión; lo mismo hacen `GET /internal/blog/views/purge`, `GET /internal/calendar/reminders` y `GET /internal/platforms/refresh` (métricas de YouTube, 05:00; los crons declarados en `apps/crm/vercel.json` son `calendar/reminders` y `platforms/refresh`).
- **Cuándo agregar un propósito**: cuando un módulo nuevo necesita archivos (acta en Word, comprobante
  de otra orden, imagen de otro contenido). Se agrega una entrada a `MEDIA_PURPOSES`
  (`packages/contracts/src/media`) con visibilidad, tipos, tamaño máximo y permisos, y se agrega al enum
  `MediaPurpose` de Prisma con su migración. Si el tipo es nuevo, se agrega su firma a
  `detectContentType`. No hace falta un recurso `media` en el catálogo de permisos.
- Las claves siguen `<organizationId>/<fileId>` (original, bucket privado) y
  `<organizationId>/<fileId>/<ancho>.<formato>` (variantes, bucket público).
