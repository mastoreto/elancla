// Idempotent seed: `bun run db:seed` (Prisma runs it via prisma.config.ts).
import { db } from "../../src";
import {
  EL_ANCLA_ORGANIZATION,
  EL_ANCLA_SEO_DESCRIPTIONS,
  EL_ANCLA_SITE_SETTINGS,
} from "./elAncla";
import { seedAnnouncements } from "./seedAnnouncements";
import { seedBlog } from "./seedBlog";
import { seedCalendar } from "./seedCalendar";
import { seedCalendarEvents } from "./seedCalendarEvents";
import { seedMinistries } from "./seedMinistries";
import { seedNewsletter, seedPublicSiteUrl } from "./seedNewsletter";
import { seedPeople } from "./seedPeople";
import { seedPodcasts } from "./seedPodcasts";
import { seedRoles } from "./seedRoles";
import { seedSermons } from "./seedSermons";
import { seedSimplePages } from "./seedSimplePages";
import { seedTreasury } from "./seedTreasury";
import { seedVisit } from "./seedVisit";

/**
 * `SEED_PROFILE=production` seeds only the church's real base: organization, site settings, roles,
 * the worship schedule and yearly calendar, and the privacy policy draft. Everything else (team,
 * ministries, FAQ, posts, sermons, podcasts, notices, newsletter) is example content for
 * development and is entered from the CRM in production. The calendar events and the privacy draft
 * need an author: they are skipped until the first admin exists, so seed again after the invite.
 */
const SEED_PROFILE =
  process.env.SEED_PROFILE === "production" ? "production" : "development";

async function seed(): Promise<void> {
  const organization = await db.organization.upsert({
    where: { slug: EL_ANCLA_ORGANIZATION.slug },
    create: {
      ...EL_ANCLA_ORGANIZATION,
      locales: [...EL_ANCLA_ORGANIZATION.locales],
      currencies: [...EL_ANCLA_ORGANIZATION.currencies],
    },
    update: {},
  });

  const siteSettings = await db.siteSettings.upsert({
    where: { organizationId: organization.id },
    create: {
      organizationId: organization.id,
      ...EL_ANCLA_SITE_SETTINGS,
    },
    update: {},
  });

  for (const [locale, seoDescription] of Object.entries(
    EL_ANCLA_SEO_DESCRIPTIONS,
  )) {
    await db.siteSettingsTranslation.upsert({
      where: {
        siteSettingsId_locale: { siteSettingsId: siteSettings.id, locale },
      },
      create: { siteSettingsId: siteSettings.id, locale, seoDescription },
      update: {},
    });
  }

  await seedRoles(db, organization.id);
  await seedPublicSiteUrl(db, organization.id);
  await seedCalendar(db, organization.id);
  await seedCalendarEvents(db, organization.id);
  await seedSimplePages(db, organization.id);
  await seedTreasury(db, organization.id, organization.country);

  if (SEED_PROFILE === "production") {
    console.info(
      `Seeded organization "${organization.slug}" (production: no example content).`,
    );
    return;
  }

  await seedPeople(db, organization.id);
  await seedMinistries(db, organization.id);
  // The example ministries were just created: they get their funds too.
  await seedTreasury(db, organization.id, organization.country);
  await seedVisit(db, organization.id);
  await seedBlog(db, organization.id);
  await seedSermons(db, organization.id);
  await seedPodcasts(db, organization.id);
  await seedAnnouncements(db, organization.id);
  await seedNewsletter(db, organization.id);

  console.info(`Seeded organization "${organization.slug}".`);
}

seed()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
