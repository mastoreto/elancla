import { db } from "@ancla/db";

/**
 * Frees a recorded video id so a test can link it again. The CRM e2e runs against the same
 * database and leaves live sermons linked to the recorded videos; those cannot be deleted
 * (revisions are append-only), so their links are re-keyed instead (as `resetE2eSermons` does).
 */
export async function releaseRecordedVideo(
  organizationId: string,
  externalId: string,
): Promise<void> {
  const links = await db.platformLink.findMany({
    where: { organizationId, externalId },
    select: { id: true },
  });
  for (const { id } of links) {
    await db.platformLink.update({
      where: { id },
      data: { externalId: `released-${id}` },
    });
  }
}
