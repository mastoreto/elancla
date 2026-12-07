import { z } from "zod";

const SITE_KEY_NAME_MAX_LENGTH = 60;
const SITE_URL_MAX_LENGTH = 200;

/** The public sites a church can have (D-60): its main web and the summer challenge (D-61). */
export const SITE_KINDS = ["main", "challenge"] as const;
export const siteKind = z.enum(SITE_KINDS);

/** A site key as the admin list shows it. The secret and its hash never leave the API. */
export const siteKeyDto = z.strictObject({
  id: z.uuid(),
  name: z.string(),
  /** The site that reads the public API with this key. */
  site: siteKind,
  /** `sk_` plus the first characters of the id: enough to recognize a key, useless to use it. */
  hint: z.string(),
  createdAt: z.iso.datetime(),
  revokedAt: z.iso.datetime().nullable(),
});

export const createSiteKeyBody = z.strictObject({
  name: z.string().trim().min(1).max(SITE_KEY_NAME_MAX_LENGTH),
  site: siteKind.default("main"),
});

/** The only response that carries the full key; it is shown once and cannot be recovered. */
export const createdSiteKeyDto = siteKeyDto.extend({ key: z.string() });

/**
 * A public site. `url` is only stored for the secondary sites: the main site's address lives in its
 * settings, so it is always `null` here.
 */
export const siteDto = z.strictObject({
  kind: siteKind,
  url: z.url().nullable(),
});

export const updateSiteBody = z.strictObject({
  url: z
    .url({ protocol: /^https?$/ })
    .max(SITE_URL_MAX_LENGTH)
    .nullable(),
});

export type SiteKind = z.infer<typeof siteKind>;
export type SiteKeyDto = z.infer<typeof siteKeyDto>;
export type CreateSiteKeyBody = z.infer<typeof createSiteKeyBody>;
export type CreatedSiteKeyDto = z.infer<typeof createdSiteKeyDto>;
export type SiteDto = z.infer<typeof siteDto>;
export type UpdateSiteBody = z.infer<typeof updateSiteBody>;
