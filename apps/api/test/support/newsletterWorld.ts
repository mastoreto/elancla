import { createDbClient, db } from "@ancla/db";
import type { createFixtures } from "./fixtures";

type Fixtures = ReturnType<typeof createFixtures>;
type Status = "PENDING" | "CONFIRMED" | "UNSUBSCRIBED";

export interface SubscriberSpec {
  email?: string;
  name?: string | null;
  locale?: string;
  status?: Status;
  confirmSentAt?: Date | null;
  consentAt?: Date;
}

const NEWSLETTER_BASE_URL = "https://web.newsletter-world.example.test";

/**
 * An isolated church (own organization, es + en) with its site settings (newsletter section on,
 * public address set) and a site key, for the public newsletter API. The trail of that church
 * cannot be removed by the runtime role, so `cleanup()` uses the owner one before the fixtures
 * drop the organization.
 */
export async function createNewsletterWorld(fixtures: Fixtures) {
  const organization = await fixtures.createOrganization("newsletter-world");
  await db.organization.update({
    where: { id: organization.id },
    data: { locales: ["es", "en"] },
  });
  const settings = await db.siteSettings.create({
    data: {
      organizationId: organization.id,
      name: "Newsletter World",
      url: "https://newsletter-world.example.test",
      publicSiteUrl: NEWSLETTER_BASE_URL,
      sectionStatuses: { newsletter: "active" },
    },
  });
  const { key } = await fixtures.createSiteKey(organization.id);

  async function createSubscriber(spec: SubscriberSpec = {}) {
    const status = spec.status ?? "PENDING";
    const now = new Date();
    return db.newsletterSubscriber.create({
      data: {
        organizationId: organization.id,
        email: spec.email ?? fixtures.uniqueEmail("subscriber"),
        name: spec.name ?? null,
        locale: spec.locale ?? "es",
        status,
        confirmSentAt: spec.confirmSentAt ?? null,
        consentVersion: "2026-12",
        consentSource: "/blog",
        consentAt: spec.consentAt ?? now,
        confirmedAt: status === "CONFIRMED" ? now : null,
        unsubscribedAt: status === "UNSUBSCRIBED" ? now : null,
      },
    });
  }

  async function cleanup(): Promise<void> {
    const owner = createDbClient(process.env.DATABASE_MIGRATION_URL as string);
    try {
      await owner.auditLog.deleteMany({
        where: { organizationId: organization.id },
      });
    } finally {
      await owner.$disconnect();
    }
  }

  return {
    organizationId: organization.id,
    slug: organization.slug,
    key,
    baseUrl: NEWSLETTER_BASE_URL,
    createSubscriber,
    findSubscriber: (email: string) =>
      db.newsletterSubscriber.findFirst({
        where: { organizationId: organization.id, email },
      }),
    setSection: (status: "active" | "maintenance" | "outOfService") =>
      db.siteSettings.update({
        where: { id: settings.id },
        data: { sectionStatuses: { newsletter: status } },
      }),
    setPublicSiteUrl: (publicSiteUrl: string | null) =>
      db.siteSettings.update({
        where: { id: settings.id },
        data: { publicSiteUrl },
      }),
    cleanup,
  };
}

export type NewsletterWorld = Awaited<ReturnType<typeof createNewsletterWorld>>;
