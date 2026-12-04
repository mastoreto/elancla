import type { AnnouncementSnapshot } from "@ancla/contracts";
import { db } from "@ancla/db";
import { getAuth } from "../../src/core/auth";
import type { createFixtures } from "./fixtures";

type Fixtures = ReturnType<typeof createFixtures>;
type State = "PUBLISHED" | "DRAFT" | "IN_REVIEW" | "PAUSED";

const MS_PER_DAY = 86_400_000;

export interface AnnouncementSpec {
  /** Content by language; the announcement only exists in these. */
  translations: AnnouncementSnapshot["translations"];
  /** Days from now to the start and to the end of the period (negative: in the past). */
  startsInDays?: number;
  endsInDays?: number;
  priority?: number;
  linkUrl?: string;
  imageMediaId?: string;
  state?: State;
}

/**
 * An isolated church (own organization, es + en) with a site key and a way to create
 * announcements with a chosen editorial state and period. The seeded church is never touched, so
 * counts and orderings can be asserted exactly.
 */
export async function createAnnouncementWorld(fixtures: Fixtures, now: Date) {
  const organization = await fixtures.createOrganization("announcement-world");
  await db.organization.update({
    where: { id: organization.id },
    data: { locales: ["es", "en"] },
  });
  const { key } = await fixtures.createSiteKey(organization.id);
  const email = await fixtures.passwordUser(getAuth(), "announcement-world");
  const user = await db.user.findUniqueOrThrow({ where: { email } });

  const at = (days: number): string =>
    new Date(now.getTime() + days * MS_PER_DAY).toISOString();

  let revisionNumber = 0;
  async function createAnnouncement(spec: AnnouncementSpec): Promise<string> {
    const state = spec.state ?? "PUBLISHED";
    const row = await db.announcement.create({
      data: { organizationId: organization.id },
    });
    revisionNumber += 1;
    await db.contentRevision.create({
      data: {
        organizationId: organization.id,
        contentType: "ANNOUNCEMENT",
        entityId: row.id,
        number: revisionNumber,
        state,
        snapshot: {
          startsAt: at(spec.startsInDays ?? -1),
          endsAt: at(spec.endsInDays ?? 1),
          priority: spec.priority ?? 50,
          ...(spec.linkUrl ? { linkUrl: spec.linkUrl } : {}),
          ...(spec.imageMediaId ? { imageMediaId: spec.imageMediaId } : {}),
          translations: spec.translations,
        },
        authorId: user.id,
        publishedAt: state === "PUBLISHED" || state === "PAUSED" ? now : null,
      },
    });
    return row.id;
  }

  /** A content image stored as `finalize` leaves it. */
  async function createImage(): Promise<string> {
    const id = crypto.randomUUID();
    await db.mediaFile.create({
      data: {
        id,
        organizationId: organization.id,
        purpose: "contentImage",
        status: "ready",
        key: `${organization.id}/${id}`,
        contentType: "image/jpeg",
        size: 2048,
        originalName: "aviso.jpg",
        variants: [
          {
            width: 1280,
            height: 720,
            format: "webp",
            key: `${organization.id}/${id}/1280.webp`,
            size: 100,
          },
          {
            width: 1280,
            height: 720,
            format: "avif",
            key: `${organization.id}/${id}/1280.avif`,
            size: 80,
          },
        ],
      },
    });
    return id;
  }

  return {
    organizationId: organization.id,
    slug: organization.slug,
    key,
    createAnnouncement,
    createImage,
  };
}

export type AnnouncementWorld = Awaited<
  ReturnType<typeof createAnnouncementWorld>
>;
