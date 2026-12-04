import { db, type Prisma } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";

type Client = Prisma.TransactionClient | typeof db;

export interface AnnouncementRow {
  id: string;
}

/** Newest created first (a v7 uuid is time ordered). */
export function listAnnouncementRows(
  organizationId: string,
): Promise<AnnouncementRow[]> {
  return forOrganization(db, organizationId).announcement.findMany({
    select: { id: true },
    orderBy: { id: "desc" },
  });
}

export function findAnnouncementRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<AnnouncementRow | null> {
  return client.announcement.findFirst({
    where: { id, organizationId },
    select: { id: true },
  });
}

/** An announcement with no content yet: its content goes through the editorial workflow. */
export function createAnnouncementRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
): Promise<AnnouncementRow> {
  return tx.announcement.create({
    data: { organizationId },
    select: { id: true },
  });
}

export async function deleteAnnouncementRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<void> {
  await tx.announcement.deleteMany({ where: { id, organizationId } });
}
