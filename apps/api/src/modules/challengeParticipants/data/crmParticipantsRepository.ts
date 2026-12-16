import { db } from "@ancla/db";
import { scoredAttemptSelect } from "./quizAttemptsRepository";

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

/**
 * Everyone who could be on the ranking of an edition: people with a name or an email, and anyone
 * with progress in it, with that progress (anonymous participants without progress are left out).
 */
export function listRankingParticipantRows(
  organizationId: string,
  devotionalIds: string[],
  /** Only the members of these churches (plan 1.15); omitted = everyone. */
  churchIds?: readonly string[],
) {
  return db.challengeParticipant.findMany({
    where: {
      organizationId,
      ...(churchIds ? { churchId: { in: [...churchIds] } } : {}),
      OR: [
        { email: { not: null } },
        { displayName: { not: null } },
        { progress: { some: { devotionalId: { in: devotionalIds } } } },
      ],
    },
    select: {
      id: true,
      email: true,
      displayName: true,
      locale: true,
      showNameInRanking: true,
      churchId: true,
      lastSeenAt: true,
      progress: {
        where: { devotionalId: { in: devotionalIds } },
        select: {
          devotionalId: true,
          readAt: true,
          quizAnswers: true,
          recovery: true,
        },
      },
      quizAttempts: {
        where: { devotionalId: { in: devotionalIds } },
        select: scoredAttemptSelect,
      },
    },
  });
}
