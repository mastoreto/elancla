const CONFIRM_PATH = "/newsletter/confirmar";
const UNSUBSCRIBE_PAGE_PATH = "/newsletter/baja";
const UNSUBSCRIBE_ENDPOINT_PATH = "/api/newsletter/unsubscribe";

export interface NewsletterLinksInput {
  /** Origin of the public web (`SiteSettings.publicSiteUrl`). */
  publicSiteUrl: string;
  /** Language of the reader: the web puts every language but the default under `/<locale>`. */
  locale: string;
  defaultLocale: string;
}

export interface PostAddress {
  /** `YYYY-MM-DD`, the date of the post URL. */
  urlDate: string;
  slug: string;
}

const withToken = (url: string, token: string): string =>
  `${url}?token=${encodeURIComponent(token)}`;

/** Every link an email carries, built on the public origin the church configured. */
export function buildNewsletterLinks({
  publicSiteUrl,
  locale,
  defaultLocale,
}: NewsletterLinksInput) {
  const origin = publicSiteUrl.replace(/\/+$/, "");
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  return {
    /** The page with the "Confirm" button (it posts: a link scanner opening it confirms nothing). */
    confirmUrl: (token: string): string =>
      withToken(`${origin}${prefix}${CONFIRM_PATH}`, token),
    /** The page with the "Unsubscribe" button. */
    unsubscribePageUrl: (token: string): string =>
      withToken(`${origin}${prefix}${UNSUBSCRIBE_PAGE_PATH}`, token),
    /** What `List-Unsubscribe` points to: the web endpoint that accepts the RFC 8058 one-click POST. */
    unsubscribeEndpointUrl: (token: string): string =>
      withToken(`${origin}${UNSUBSCRIBE_ENDPOINT_PATH}`, token),
    postUrl: ({ urlDate, slug }: PostAddress): string =>
      `${origin}${prefix}/blog/${urlDate.replaceAll("-", "/")}/${slug}`,
  };
}
