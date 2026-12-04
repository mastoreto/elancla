import type { db, Prisma } from "@ancla/db";

type Client = Prisma.TransactionClient | typeof db;

export interface NewsletterOrganizationConfig {
  name: string;
  defaultLocale: string;
  locales: string[];
  sectionStatuses: unknown;
  publicSiteUrl: string | null;
}

/** What every email and the availability check need: the church, its languages and its web address. */
export async function findNewsletterConfig(
  client: Client,
  organizationId: string,
): Promise<NewsletterOrganizationConfig | null> {
  const organization = await client.organization.findUnique({
    where: { id: organizationId },
    select: {
      name: true,
      defaultLocale: true,
      locales: true,
      siteSettings: {
        select: { sectionStatuses: true, publicSiteUrl: true },
      },
    },
  });
  if (!organization) return null;
  return {
    name: organization.name,
    defaultLocale: organization.defaultLocale,
    locales: organization.locales,
    sectionStatuses: organization.siteSettings?.sectionStatuses ?? {},
    publicSiteUrl: organization.siteSettings?.publicSiteUrl ?? null,
  };
}
