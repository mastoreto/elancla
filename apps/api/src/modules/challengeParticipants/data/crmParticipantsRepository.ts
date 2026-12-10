import { db } from "@ancla/db";

/** Registered participants of a church, with their days read among `devotionalIds`. */
export async function listRegisteredParticipantRows(input: {
  organizationId: string;
  devotionalIds: string[];
  search: string | undefined;
}) {
  const search = input.search
    ? {
        OR: [
          { email: { contains: input.search, mode: "insensitive" as const } },
          {
            displayName: {
              contains: input.search,
              mode: "insensitive" as const,
            },
          },
        ],
      }
    : {};
  return db.challengeParticipant.findMany({
    where: {
      organizationId: input.organizationId,
      email: { not: null },
      ...search,
    },
    orderBy: { emailVerifiedAt: "desc" },
    select: {
      id: true,
      email: true,
      displayName: true,
      emailVerifiedAt: true,
      lastSeenAt: true,
      progress: {
        where: { devotionalId: { in: input.devotionalIds } },
        select: { devotionalId: true },
      },
    },
  });
}

/** Everyone with at least one day read in the edition, anonymous included, for the totals. */
export function listEditionReaders(
  organizationId: string,
  devotionalIds: string[],
) {
  return db.challengeParticipant.findMany({
    where: {
      organizationId,
      progress: { some: { devotionalId: { in: devotionalIds } } },
    },
    select: {
      email: true,
      client: true,
      progress: {
        where: { devotionalId: { in: devotionalIds } },
        select: { devotionalId: true, readAt: true },
      },
      _count: { select: { pushSubscriptions: true } },
    },
  });
}
