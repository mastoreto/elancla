import type { UpsertNewsletterIssueBody } from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";

type Client = Prisma.TransactionClient | typeof db;

const issueInclude = {
  translations: true,
  _count: { select: { deliveries: true } },
} satisfies Prisma.NewsletterIssueInclude;

export type IssueRow = Prisma.NewsletterIssueGetPayload<{
  include: typeof issueInclude;
}>;

/** Issues that are not deleted, newest first (a v7 id is time ordered). */
export function listIssueRows(organizationId: string): Promise<IssueRow[]> {
  return forOrganization(db, organizationId).newsletterIssue.findMany({
    where: { deletedAt: null },
    include: issueInclude,
    orderBy: { id: "desc" },
  });
}

export function findIssueRow(
  client: Client,
  organizationId: string,
  id: string,
): Promise<IssueRow | null> {
  return client.newsletterIssue.findFirst({
    where: { id, organizationId, deletedAt: null },
    include: issueInclude,
  });
}

const translationRows = (
  translations: UpsertNewsletterIssueBody["translations"],
) =>
  Object.entries(translations).map(([locale, { subject, body }]) => ({
    locale,
    subject,
    body: body as unknown as Prisma.InputJsonValue,
  }));

export function createIssueRow(
  tx: Prisma.TransactionClient,
  input: {
    organizationId: string;
    createdById: string;
    body: UpsertNewsletterIssueBody;
  },
): Promise<IssueRow> {
  const { organizationId, createdById, body } = input;
  return tx.newsletterIssue.create({
    data: {
      organizationId,
      createdById,
      postIds: body.postIds,
      translations: { create: translationRows(body.translations) },
    },
    include: issueInclude,
  });
}

/** Replaces the posts and the translations only if the draft still has this `version` (the optimistic lock). */
export async function replaceIssueIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  body: UpsertNewsletterIssueBody,
): Promise<boolean> {
  const { count } = await tx.newsletterIssue.updateMany({
    where: { ...where, deletedAt: null, status: "DRAFT" },
    data: { postIds: body.postIds, version: { increment: 1 } },
  });
  if (count === 0) return false;
  await tx.newsletterIssueTranslation.deleteMany({
    where: { issueId: where.id },
  });
  await tx.newsletterIssueTranslation.createMany({
    data: translationRows(body.translations).map((row) => ({
      ...row,
      issueId: where.id,
    })),
  });
  return true;
}

export async function softDeleteIssue(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<void> {
  await tx.newsletterIssue.updateMany({
    where: { id, organizationId, deletedAt: null },
    data: { deletedAt: new Date(), version: { increment: 1 } },
  });
}

/** DRAFT -> SENDING, once, by whoever holds the `version` the editor read. */
export async function startSendingIfVersion(
  tx: Prisma.TransactionClient,
  where: { id: string; organizationId: string; version: number },
  sentById: string,
): Promise<boolean> {
  const { count } = await tx.newsletterIssue.updateMany({
    where: { ...where, deletedAt: null, status: "DRAFT" },
    data: { status: "SENDING", sentById, version: { increment: 1 } },
  });
  return count > 0;
}

export async function markIssueSent(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
  sentAt: Date,
): Promise<void> {
  await tx.newsletterIssue.updateMany({
    where: { id, organizationId, status: "SENDING" },
    data: { status: "SENT", sentAt, version: { increment: 1 } },
  });
}

/** Which of these ids are posts of the organization. */
export async function findExistingPostIds(
  client: Client,
  organizationId: string,
  ids: readonly string[],
): Promise<Set<string>> {
  const rows = await client.post.findMany({
    where: { organizationId, id: { in: [...ids] } },
    select: { id: true },
  });
  return new Set(rows.map((row) => row.id));
}
