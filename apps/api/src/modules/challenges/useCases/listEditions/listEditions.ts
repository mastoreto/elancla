import type { ChallengeEditionListDto } from "@ancla/contracts";
import { listEditionRows } from "../../data";
import { toChallengeEditionDto } from "../../mappers";

export async function listEditions(
  organizationId: string,
): Promise<ChallengeEditionListDto> {
  const rows = await listEditionRows(organizationId);
  return { items: rows.map(toChallengeEditionDto) };
}
