/** An image URL the API may give relative to the site; absolute ones pass through. */
export function resolveMediaUrl(url: string, baseUrl: string): string {
  return url.startsWith('/') && !url.startsWith('//')
    ? `${baseUrl}${url}`
    : url;
}
