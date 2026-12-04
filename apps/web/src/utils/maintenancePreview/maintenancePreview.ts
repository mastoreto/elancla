import type { SiteConfig } from '@ancla/content';

/** HttpOnly cookie with the token the API gave for the maintenance preview key. */
export const PREVIEW_COOKIE = 'ancla_preview';
/** Query param the maintenance screen reads to explain why the key was not accepted. */
export const PREVIEW_STATE_PARAM = 'vista-previa';
export type PreviewState = 'clave-incorrecta' | 'limite' | 'error';

/** Whether a page in this state could be shown to someone holding the preview key. */
export function needsPreview(
  site: SiteConfig,
  section: string | null
): boolean {
  if (site.status === 'maintenance') return true;
  if (site.status !== 'online' || !section) return false;
  return (
    site.sections[section as keyof SiteConfig['sections']] === 'maintenance'
  );
}

/**
 * The site as someone with the preview key sees it: online, with every section in maintenance
 * open. Closed sites and sections out of service stay as they are.
 */
export function asPreviewSite(site: SiteConfig): SiteConfig {
  if (site.status === 'closed') return site;
  const sections = Object.fromEntries(
    Object.entries(site.sections).map(([key, status]) => [
      key,
      status === 'maintenance' ? 'active' : status,
    ])
  ) as SiteConfig['sections'];
  return { ...site, status: 'online', sections };
}
