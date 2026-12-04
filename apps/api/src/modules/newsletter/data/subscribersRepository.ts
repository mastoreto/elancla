import type {
  NewsletterSubscriberCountsDto,
  NewsletterSubscribersQuery,
} from "@ancla/contracts";
import { db, type Prisma } from "@ancla/db";
import { forOrganization } from "../../../core/tenancy";

type Client = Prisma.TransactionClient | typeof db;

export type SubscriberRow = Prisma.NewsletterSubscriberGetPayload<object>;

export function findSubscriberByEmail(
  client: Client,
  organizationId: string,
  email: string,
): Promise<SubscriberRow | null> {
  return client.newsletterSubscriber.findFirst({
    where: { organizationId, email },
  });
}

export function findSubscriberById(
  client: Client,
  organizationId: string,
  id: string,
): Promise<SubscriberRow | null> {
  return client.newsletterSubscriber.findFirst({
    where: { id, organizationId },
  });
}

/** The subscriber a confirmation token belongs to; the token itself is never stored, only its hash. */
export function findSubscriberByConfirmHash(
  client: Client,
  organizationId: string,
  confirmTokenHash: string,
): Promise<SubscriberRow | null> {
  return client.newsletterSubscriber.findFirst({
    where: { organizationId, confirmTokenHash },
  });
}

export function createSubscriberRow(
  tx: Prisma.TransactionClient,
  data: Prisma.NewsletterSubscriberUncheckedCreateInput,
): Promise<SubscriberRow> {
  return tx.newsletterSubscriber.create({ data });
}

export function updateSubscriberRow(
  tx: Prisma.TransactionClient,
  id: string,
  data: Prisma.NewsletterSubscriberUncheckedUpdateInput,
): Promise<SubscriberRow> {
  return tx.newsletterSubscriber.update({ where: { id }, data });
}

/** Physical delete (right to erasure): the deliveries go with it (cascade). */
export async function deleteSubscriberRow(
  tx: Prisma.TransactionClient,
  organizationId: string,
  id: string,
): Promise<void> {
  await tx.newsletterSubscriber.deleteMany({ where: { id, organizationId } });
}

function toWhere({
  status,
  search,
}: Pick<
  NewsletterSubscribersQuery,
  "status" | "search"
>): Prisma.NewsletterSubscriberWhereInput {
  return {
    ...(status ? { status } : {}),
    ...(search ? { email: { contains: search, mode: "insensitive" } } : {}),
  };
}

/** Newest first. UUIDv7 ids sort by time, so the id doubles as the cursor. */
export function listSubscriberRows(
  organizationId: string,
  query: NewsletterSubscribersQuery,
): Promise<SubscriberRow[]> {
  const { cursor, limit, ...filters } = query;
  return forOrganization(db, organizationId).newsletterSubscriber.findMany({
    where: toWhere(filters),
    orderBy: { id: "desc" },
    take: limit + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
}

/** Totals per state of the whole list: the filters of the page do not change them. */
export async function countSubscribersByStatus(
  organizationId: string,
): Promise<NewsletterSubscriberCountsDto> {
  const groups = await forOrganization(
    db,
    organizationId,
  ).newsletterSubscriber.groupBy({ by: ["status"], _count: { _all: true } });
  const counts: NewsletterSubscriberCountsDto = {
    PENDING: 0,
    CONFIRMED: 0,
    UNSUBSCRIBED: 0,
  };
  for (const group of groups) counts[group.status] = group._count._all;
  return counts;
}

/** Confirmed subscribers that did not get the issue yet, in a stable order. */
export function listRecipientsMissingIssue(
  organizationId: string,
  issueId: string,
): Promise<SubscriberRow[]> {
  return forOrganization(db, organizationId).newsletterSubscriber.findMany({
    where: { status: "CONFIRMED", deliveries: { none: { issueId } } },
    orderBy: { id: "asc" },
  });
}

export function countRecipientsMissingIssue(
  client: Client,
  organizationId: string,
  issueId: string,
): Promise<number> {
  return client.newsletterSubscriber.count({
    where: {
      organizationId,
      status: "CONFIRMED",
      deliveries: { none: { issueId } },
    },
  });
}

/** Cron: pending subscribers whose consent is older than `before` never confirmed; they go. */
export async function deletePendingSubscribersBefore(
  before: Date,
): Promise<{ organizationId: string; purged: number }[]> {
  const stale = await db.newsletterSubscriber.findMany({
    where: { status: "PENDING", consentAt: { lt: before } },
    select: { id: true, organizationId: true },
  });
  const perOrganization = new Map<string, string[]>();
  for (const { id, organizationId } of stale) {
    perOrganization.set(organizationId, [
      ...(perOrganization.get(organizationId) ?? []),
      id,
    ]);
  }
  const results: { organizationId: string; purged: number }[] = [];
  for (const [organizationId, ids] of perOrganization) {
    const { count } = await db.newsletterSubscriber.deleteMany({
      where: { id: { in: ids }, status: "PENDING" },
    });
    results.push({ organizationId, purged: count });
  }
  return results;
}
