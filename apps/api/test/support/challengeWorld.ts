import { createDbClient, db } from "@ancla/db";
import { getAuth } from "../../src/core/auth";
import type { createFixtures } from "./fixtures";

type Fixtures = ReturnType<typeof createFixtures>;

const CHURCH_TIMEZONE = "America/Montevideo";
const MS_PER_DAY = 86_400_000;

/** The date (`YYYY-MM-DD`) on the church's wall clock, `offsetDays` from today. */
export const churchDay = (offsetDays: number): string =>
  new Date(Date.now() + offsetDays * MS_PER_DAY).toLocaleDateString("en-CA", {
    timeZone: CHURCH_TIMEZONE,
  });

interface EditionOptions {
  /** `YYYY-MM-DD`; defaults to the 13th of January of the year. */
  startsOn?: string;
  releaseMode?: "DAILY" | "ALL_AT_START";
  releaseHour?: number;
}

const doc = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

const QUIZ_QUESTION = {
  prompt: "¿Qué sobreabunda?",
  options: ["La gracia", "El miedo"],
  correctIndex: 0,
};

/**
 * A church of its own with a main-site key, a challenge-site key, an author and editions, so the
 * public challenge routes are tested without touching the seeded church (D-60, D-61).
 */
export async function createChallengeWorld(fixtures: Fixtures) {
  const organization = await fixtures.createOrganization("challenge-world");
  await db.organization.update({
    where: { id: organization.id },
    data: { locales: ["es", "en"] },
  });
  await db.siteSettings.create({
    data: {
      organizationId: organization.id,
      name: "Iglesia de prueba",
      url: "https://iglesia.example",
    },
  });
  const challengeKey = (
    await fixtures.createSiteKey(organization.id, { site: "CHALLENGE" })
  ).key;
  const mainKey = (await fixtures.createSiteKey(organization.id)).key;
  const email = await fixtures.passwordUser(getAuth(), "challenge-world");
  const user = await db.user.findUniqueOrThrow({ where: { email } });
  const author = await db.personProfile.create({
    data: {
      organizationId: organization.id,
      name: "Stella Hansen",
      roles: { create: [{ context: "DEVOTIONAL_AUTHOR", visible: true }] },
      translations: { create: [{ locale: "es", bio: "Maestra" }] },
    },
  });

  async function createEdition(
    year: number,
    isActive: boolean,
    options: EditionOptions = {},
  ) {
    return db.challengeEdition.create({
      data: {
        organizationId: organization.id,
        year,
        startsOn: new Date(`${options.startsOn ?? `${year}-01-13`}T00:00:00Z`),
        releaseMode: options.releaseMode ?? "ALL_AT_START",
        releaseHour: options.releaseHour ?? 0,
        endsOn: new Date(`${year}-01-23T00:00:00Z`),
        readings: [
          {
            passage: { book: "Eph", chapter: 1, chapterTo: 6 },
            startsOn: `${year}-01-13`,
            endsOn: `${year}-01-18`,
          },
        ],
        isActive,
        firstActivatedAt: isActive ? new Date() : null,
        translations: {
          create: [{ locale: "es", title: `Efesios ${year}` }],
        },
      },
    });
  }

  async function createDevotional(spec: {
    editionId: string;
    day: number;
    slug: string;
    state?: "PUBLISHED" | "PAUSED";
    english?: boolean;
    /** A `quiz` has no body, only questions, and may be linked to an article. */
    kind?: "article" | "quiz";
    linkedDevotionalId?: string;
  }): Promise<string> {
    const isQuiz = spec.kind === "quiz";
    const row = await db.challengeDevotional.create({
      data: { organizationId: organization.id, editionId: spec.editionId },
    });
    await db.contentRevision.create({
      data: {
        organizationId: organization.id,
        contentType: "CHALLENGE_DEVOTIONAL",
        entityId: row.id,
        number: 1,
        state: spec.state ?? "PUBLISHED",
        snapshot: {
          translations: {
            es: {
              title: `Devocional ${spec.slug}`,
              slug: spec.slug,
              ...(isQuiz
                ? { quiz: [QUIZ_QUESTION, QUIZ_QUESTION] }
                : { body: doc("Gracia sobre gracia") }),
            },
            ...(spec.english
              ? {
                  en: {
                    title: `Devotional ${spec.slug}`,
                    slug: `${spec.slug}-en`,
                    body: doc("Grace upon grace"),
                  },
                }
              : {}),
          },
          ...(isQuiz ? { kind: "quiz" } : {}),
          ...(spec.linkedDevotionalId
            ? { linkedDevotionalId: spec.linkedDevotionalId }
            : {}),
          day: spec.day,
          passage: { book: "Eph", chapter: spec.day },
          authorProfileId: author.id,
        },
        authorId: user.id,
        publishedAt: new Date(),
      },
    });
    return row.id;
  }

  /** The trail is append-only for the app role; the owner removes this church's rows. */
  async function cleanupAudit(): Promise<void> {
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
    cleanupAudit,
    challengeKey,
    mainKey,
    createEdition,
    createDevotional,
  };
}

export type ChallengeWorld = Awaited<ReturnType<typeof createChallengeWorld>>;
