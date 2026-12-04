import type { GoLiveContext } from "../../editorialTypes";

/**
 * The value `Announcement.firstLiveAt` must take, or `null` to leave it: the first time the
 * announcement goes live it is `now`, and from then on it never moves (the seed may have set it
 * earlier).
 */
export function nextAnnouncementFirstLiveAt(
  current: Date | null,
  now: Date,
): Date | null {
  return current === null ? now : null;
}

export async function fixAnnouncementFirstLiveAt({
  tx,
  organizationId,
  entityId,
  now,
}: GoLiveContext): Promise<void> {
  const announcement = await tx.announcement.findFirst({
    where: { id: entityId, organizationId },
    select: { firstLiveAt: true },
  });
  if (!announcement) return;
  const next = nextAnnouncementFirstLiveAt(announcement.firstLiveAt, now);
  if (next === null) return;
  await tx.announcement.update({
    where: { id: entityId },
    data: { firstLiveAt: next },
  });
}
