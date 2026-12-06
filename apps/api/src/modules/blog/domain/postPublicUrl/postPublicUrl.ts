import { urlDate } from "../urlDate";

interface PostAddress {
  /** Origin of the public web (`https://elancla.org`), without a trailing slash. */
  origin: string;
  firstLiveAt: Date;
  /** IANA zone of the organization: the URL date is computed in it. */
  timeZone: string;
  slug: string;
}

/** Where a post is read on the public web: `<origin>/blog/2026/04/29/<slug>` (default language). */
export function postPublicUrl({
  origin,
  firstLiveAt,
  timeZone,
  slug,
}: PostAddress): string {
  const date = urlDate(firstLiveAt, timeZone).replaceAll("-", "/");
  return `${origin.replace(/\/+$/, "")}/blog/${date}/${slug}`;
}
