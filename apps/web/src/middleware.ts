import { defineMiddleware } from 'astro:middleware';
import { checkPreview, getPodcasts, getSiteConfig } from '@ancla/content';
import { isProductionRequest } from '@ancla/utils';
import type { APIContext, MiddlewareNext } from 'astro';
import { getLocaleFromUrl, localizePath } from 'src/i18n/utils';
import { hideEmptySections } from 'src/utils/hideEmptySections';
import {
  asPreviewSite,
  needsPreview,
  PREVIEW_COOKIE,
} from 'src/utils/maintenancePreview';
import { markCacheable } from 'src/utils/markCacheable';
import { markSiteOffline } from 'src/utils/markSiteOffline';
import { sectionForPath } from 'src/utils/sectionForPath';

/** Whether the visitor holds a preview token that still holds; a revoked one is dropped. */
async function hasPreview(context: APIContext): Promise<boolean> {
  const token = context.cookies.get(PREVIEW_COOKIE)?.value;
  if (!token) return false;
  if (await checkPreview(token)) return true;
  context.cookies.delete(PREVIEW_COOKIE, { path: '/' });
  return false;
}

/** The real site, but only for this visitor: never cached and never indexed. */
function markPreview(response: Response): Response {
  response.headers.set('Cache-Control', 'private, no-store');
  response.headers.set('X-Robots-Tag', 'noindex');
  return response;
}

// SSR: lee el estado del sitio (online/maintenance/closed) en vivo por request y
// lo deja en locals. Así el Layout muestra la pantalla de mantenimiento/cerrado
// al instante cuando el admin cambia el estado, sin necesidad de rebuild.
// Si el sitio no está online, las páginas salen como 503 + Retry-After + noindex.
// Lo mismo por sección (D-33): en mantenimiento el Layout muestra la pantalla de
// sección (503); fuera de servicio se reescribe a la 404.
async function routeRequest(
  context: APIContext,
  next: MiddlewareNext
): Promise<Response> {
  const locale = getLocaleFromUrl(context.url);
  try {
    // Sections with nothing public (no podcasts yet) are treated as out of service.
    context.locals.site = await hideEmptySections(
      await getSiteConfig(locale),
      async () => (await getPodcasts(locale)).shows.length
    );
  } catch {
    // getSiteConfig ya cae a SITE_FALLBACK; si algo falla, no bloqueamos el render.
  }
  const loaded = context.locals.site;
  if (!loaded) return next();
  const section = sectionForPath(context.url.pathname);
  // Someone with the maintenance preview key sees the real site, live (only maintenance, never closed).
  if (needsPreview(loaded, section) && (await hasPreview(context))) {
    context.locals.site = asPreviewSite(loaded);
    return markPreview(await routeSite(context, next, section));
  }
  return routeSite(context, next, section);
}

async function routeSite(
  context: APIContext,
  next: MiddlewareNext,
  section: ReturnType<typeof sectionForPath>
): Promise<Response> {
  const site = context.locals.site;
  if (!site) return next();
  const locale = getLocaleFromUrl(context.url);
  if (site.status !== 'online') return markSiteOffline(await next());

  const sectionStatus = section ? site.sections[section] : 'active';
  if (sectionStatus === 'outOfService') {
    return context.rewrite(localizePath('/404', locale));
  }
  if (sectionStatus === 'maintenance') {
    context.locals.sectionMaintenance = true;
    return markSiteOffline(await next());
  }
  return markCacheable(context.request, await next());
}

// Staging, previews and local runs are never indexed, whatever each page says (see robots.txt).
const NOT_INDEXABLE = 'noindex, nofollow';

export const onRequest = defineMiddleware(async (context, next) => {
  const response = await routeRequest(context, next);
  const siteUrl = context.locals.site?.url;
  const indexable =
    siteUrl && isProductionRequest({ requestUrl: context.url, siteUrl });
  // A page that already set its own (maintenance, closed: `noindex`) keeps it.
  if (!indexable && !response.headers.has('X-Robots-Tag')) {
    response.headers.set('X-Robots-Tag', NOT_INDEXABLE);
  }
  return response;
});
