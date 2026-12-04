import { nonDefaultLocales } from 'src/i18n/config';

export type SectionLink =
  /** A section of the page the visitor is on: glide to it. */
  | { kind: 'same-page'; id: string }
  /** A section of the home (`/#doctrinas`) from another page: go home, then glide. */
  | { kind: 'home'; id: string; path: string };

const HOME_PATH = new RegExp(`^/(?:(?:${nonDefaultLocales.join('|')})/?)?$`);
const trimSlash = (path: string): string => path.replace(/\/$/, '') || '/';

/** What a link with a `#section` should do, or null when it is not one we glide to. */
export function resolveSectionLink(
  href: string,
  currentHref: string
): SectionLink | null {
  const current = new URL(currentHref);
  const url = new URL(href, current);
  if (url.origin !== current.origin || url.hash.length < 2) return null;
  const id = decodeURIComponent(url.hash.slice(1));
  if (trimSlash(url.pathname) === trimSlash(current.pathname))
    return { kind: 'same-page', id };
  // Other pages keep their own hash handling (`/sermones#vivo`): only the home sections glide.
  if (!HOME_PATH.test(url.pathname)) return null;
  return { kind: 'home', id, path: `${url.pathname}${url.search}` };
}
