import { db } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";

/** The public address of the challenge site as set in the CRM (D-60), `null` until it is. */
export async function findChallengeSiteUrl(
  organizationId: string,
): Promise<string | null> {
  const site = await forOrganization(db, organizationId).site.findFirst({
    where: { kind: "CHALLENGE" },
    select: { url: true },
  });
  return site?.url ?? null;
}

/** The authors of the devotionals, with their photo and bio in the languages the response can use. */
export function findDevotionalAuthors(
  organizationId: string,
  profileIds: readonly string[],
  locales: string[],
) {
  return forOrganization(db, organizationId).personProfile.findMany({
    where: { id: { in: [...profileIds] } },
    include: {
      photo: true,
      translations: { where: { locale: { in: locales } } },
    },
  });
}

export type PublicDevotionalAuthorRow = Awaited<
  ReturnType<typeof findDevotionalAuthors>
>[number];

/** The church name and main site address, for the challenge site's header and footer. */
export function findChurchIdentity(organizationId: string) {
  return forOrganization(db, organizationId).siteSettings.findFirst({
    select: { name: true, url: true },
  });
}
