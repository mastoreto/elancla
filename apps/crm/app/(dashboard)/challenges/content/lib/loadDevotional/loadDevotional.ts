import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";
import { notFound } from "next/navigation";
import type { ServerChallengesApiClient } from "@/lib/api/createServerChallengesApiClient";

const NOT_VISIBLE_STATUSES = [400, 403, 404];

/** One devotional with its edition, kind and release moment; one the user cannot see is a 404. */
export async function loadDevotional(
  api: ServerChallengesApiClient,
  id: string,
): Promise<ChallengeDevotionalListItemDto> {
  const response = await api.challenges.devotionals[":id"].$get({ param: { id } });
  if (NOT_VISIBLE_STATUSES.includes(response.status)) notFound();
  if (!response.ok) throw new Error(`Could not load the devotional (${response.status})`);
  return response.json();
}
