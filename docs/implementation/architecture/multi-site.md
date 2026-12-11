# Multi-sitio: cada iglesia, su sitio

**Aceptada** (D-25, ampliada por D-60). Multi-sitio es la cara pública del multitenant (D-02): cada iglesia (tenant)
tiene **un** sitio web propio. Hoy existe una sola iglesia, El Ancla. Se prepara el modelo y el
contrato; el alta de iglesias y una plantilla web reutilizable se construyen después de que el
sistema esté 100 % operativo en El Ancla.

## Modelo

```
Organization (iglesia, tenant)          slug único (p. ej. "el-ancla")
 ├── SiteSettings      1:1             dominio, estado online/maintenance/closed, contacto, redes,
 │                                     horarios, SEO, secciones habilitadas (del sitio principal)
 ├── Site              1:N (uno por tipo)  MAIN (web de la iglesia) · CHALLENGE (Desafío, D-61)
 │    └── SiteApiKey   1:N             claves con las que ese sitio lee la API (rotación = 2 activas por sitio)
 └── contenido                         Post, Event, Ministry, Gallery… (todo con organizationId)
```

- D-60: existe la tabla `Site`, **uno por tipo** (`@@unique([organizationId, kind])`). La migración
  crea el `MAIN` y el `CHALLENGE` de cada iglesia y asigna las keys existentes al `MAIN`.
- Los datos del sitio principal siguen en `SiteSettings`; `Site.url` solo se completa en los sitios
  secundarios (la URL pública del desafío, editable en el CRM).
- `SiteSettings` deja de ser singleton (`id = "singleton"`) y pasa a tener `organizationId` único.

### Qué sitio lee qué ruta

| Tipo | Rutas | Variable de la web |
|---|---|---|
| `MAIN` | todas las de `/public/v1/:churchSlug/...` previas a D-60 (settings, posts, sermons, newsletter…) | `SITE_API_KEY` |
| `CHALLENGE` | `/public/v1/:churchSlug/challenge`, `/challenge/devotionals/:slug`, `/challenge/push-public-key` y `/challenge/participants/*` (D-62, a través del BFF del sitio, D-63; la app Android usa el mismo BFF con `X-Desafio-Client: android` y el token en `X-Participant-Token`, D-65) | `CHALLENGE_SITE_API_KEY` |

El guard `requireSiteKey(kind)` valida la key, el slug **y** el tipo del sitio; cualquier falla da el
mismo 401. Las rutas de cada tipo tienen caminos distintos, así que el CDN nunca comparte una
respuesta entre sitios.

## Contrato público

- Rutas: `/api/public/v1/:churchSlug/...` (settings, posts, events, ministries, sermons, gallery…; en 1.1 solo `settings`; desde 1.3a `settings` trae además `serviceTimes` (desde 1.6a derivados del calendario: la semana en curso, misma forma) y `timezone` (IANA), `sections` (estado por sección, siempre las 6 claves desde 1.7d) y `seoDescription`; desde 1.3b `people?context=team|blog-author|preacher|ministry-leader` (solo roles visibles del contexto, sin ids); desde 1.3c `visit?locale=` (indicaciones y FAQ editables resueltas por locale, sin ids); desde 1.3d `pages?locale=` y `pages/:slug?locale=` (páginas simples publicadas, slug en cualquier idioma, `alternates`, sin ids); desde 1.4a `posts?locale=` (índice: resumen, destacado, categorías con conteo, series, archivo, más leídos sin conteos, tags), `posts/:slug?locale=` (cuerpo JSON, `toc`, `issue`, relacionados, anterior/siguiente, serie, autor, `alternates`; el programado y el pausado no aparecen) y `POST posts/:slug/views`; desde 1.6a el detalle de ministerio trae `schedule` (`[{ weekday, start, end? }]`, `weekday` 0 = domingo); desde 1.6b `calendar?locale=&year=` (el calendario de un año, por defecto el actual en la zona de la iglesia: `weekly` y `exceptions` siempre; `events` solo si el año está publicado; sin eventos internos, pausados ni borradores; el único id que sale es el `uid` estable del evento, con `sequence` y `lastModified`, para el `.ics`); desde 1.5a `ministries?locale=` (los ministerios con perfil publicado y el mosaico de la landing ordenado, con `href` según el destino) y `ministries/:slug?locale=` (detalle: textos, `about` JSON, valores, datos prácticos, responsables visibles, portada, SEO resuelto y `alternates`; borrador, pausado, sin página y externo son 404; sin ids); desde 1.7a `sermons?locale=` (índice completo: destacado o último, lista resumida con portada propia o miniatura de YouTube, series con conteo y rango, predicadores, libros usados), `sermons/:slug?locale=` (detalle: `videoId`, comentarios y bosquejo en rich text base, adjuntos PDF `{ url, name, sizeBytes }`, anterior/siguiente de la serie, `alternates`; borrador y pausado no aparecen; sin ids ni vistas) y `live` (`{ live: false } \| { live: true, videoId, title }`, caché en memoria de 60 s por org y `Cache-Control: public, s-maxage=60, stale-while-revalidate=30`; si la plataforma falla responde 200 `{ live: false }` con caché de 15 s); desde 1.7d `podcasts?locale=` (los programas con al menos un episodio publicado, en el orden del CRM) y `podcasts/:slug?locale=` (programa con conductores y episodios publicados con enlaces por plataforma, slug en cualquier idioma; un programa sin episodios publicados es 404; sin ids); el resto llega con su subfase).
- La site key (`sk_<keyId>_<secreto>`) identifica a la iglesia; el `churchSlug` de la URL **debe coincidir** con la key
  (si no, 401). El slug va en la URL porque el CDN cachea por URL: así dos iglesias nunca comparten
  una respuesta cacheada.
- Solo contenido publicado de esa iglesia. Nunca borradores, datos internos ni de tesorería.
- OpenAPI público versionado. Cambio incompatible → `/public/v2`; `v1` se mantiene hasta migrar a
  todos los sitios.

## Consumidores

- `packages/content` es el **SDK**: cliente tipado del contrato público + helpers (fechas, rich text
  a HTML). La web de El Ancla lo usa; la web de otra iglesia lo reutiliza o genera su cliente desde
  el OpenAPI.
- Regla para `apps/web` desde ya: **ningún dato de la iglesia hardcodeado** en componentes (nombre,
  dirección, redes, horarios, coordenadas). Todo sale de `SiteSettings`. Las secciones
  deshabilitadas no se enrutan.
- Queda fijo en la web de El Ancla: diseño, doctrinas, confesión de fe y textos de estructura
  (i18n). Extraer un tema reutilizable se decide cuando exista la segunda iglesia.

## Notificación de cambios (futuro)

Cuando haya sitios que cacheen más agresivo: webhooks salientes firmados (HMAC-SHA256 con
timestamp, tolerancia 5 min, formato Standard Webhooks) al publicar contenido. Hasta entonces alcanza
con `s-maxage` corto + `stale-while-revalidate`.
