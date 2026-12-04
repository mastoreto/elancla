import { updateSiteSettingsBody } from "@ancla/contracts";

const INVALID_PUBLIC_SITE_URL_MESSAGE =
  "Usa solo la dirección, sin ruta: https://miiglesia.org (sin barra final).";

/** Why a public site URL cannot be saved (same rule as the API); `undefined` when fine. Blank means "none". */
export function publicSiteUrlError(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed === "") return undefined;
  return updateSiteSettingsBody.shape.publicSiteUrl.safeParse(trimmed).success
    ? undefined
    : INVALID_PUBLIC_SITE_URL_MESSAGE;
}
