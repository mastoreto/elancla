import { defaultLocale, type Locale } from '../config';

/** The path in a language: the default one has no prefix (`/devocionales/x`, `/en/devocionales/x`). */
export function localizePath(path: string, locale: Locale): string {
  const clean = path === '/' ? '' : path;
  if (locale === defaultLocale) return clean || '/';
  return `/${locale}${clean}`;
}

/** The path of a devotional in a language. */
export function devotionalPath(slug: string, locale: Locale): string {
  return localizePath(`/devocionales/${slug}`, locale);
}
