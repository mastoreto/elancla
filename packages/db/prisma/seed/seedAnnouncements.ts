import { announcementSnapshot } from "@ancla/contracts";
import type { PrismaClient } from "../../src";
import {
  SEED_ANNOUNCEMENTS,
  type SeedAnnouncement,
} from "./elAnclaAnnouncements";
import { findAuthorUserId, toJson } from "./seedHelpers";

const MS_PER_DAY = 86_400_000;

function snapshotOf(announcement: SeedAnnouncement, now: Date) {
  const startsAt = new Date(
    now.getTime() + announcement.startsInDays * MS_PER_DAY,
  );
  const endsAt = new Date(
    startsAt.getTime() + announcement.durationDays * MS_PER_DAY,
  );
  return announcementSnapshot.parse({
    startsAt: startsAt.toISOString(),
    endsAt: endsAt.toISOString(),
    priority: announcement.priority,
    ...(announcement.linkUrl ? { linkUrl: announcement.linkUrl } : {}),
    translations: announcement.translations,
  });
}

/**
 * Dev data for the announcements: two published ones, "Culto de Navidad" current from the day of
 * the seed and "Horario de verano" scheduled for later, so there is always one to see in dev.
 * Idempotent by emptiness: once the organization has any announcement the seed leaves them alone,
 * so CRM edits survive. Revisions are written PUBLISHED directly (what `publish` leaves), so their
 * author is the oldest user holding a role; without one the announcements wait for the next run.
 */
export async function seedAnnouncements(
  client: PrismaClient,
  organizationId: string,
  now: Date = new Date(),
): Promise<void> {
  const existing = await client.announcement.count({
    where: { organizationId },
  });
  if (existing > 0) return;

  const authorId = await findAuthorUserId(client, organizationId);
  if (!authorId) {
    console.info("Announcements skipped: no user to author the revisions yet.");
    return;
  }

  for (const announcement of SEED_ANNOUNCEMENTS) {
    const row = await client.announcement.create({
      data: { organizationId, firstLiveAt: now },
    });
    await client.contentRevision.create({
      data: {
        organizationId,
        contentType: "ANNOUNCEMENT",
        entityId: row.id,
        number: 1,
        state: "PUBLISHED",
        snapshot: toJson(snapshotOf(announcement, now)),
        authorId,
        publishedAt: now,
      },
    });
  }
}
