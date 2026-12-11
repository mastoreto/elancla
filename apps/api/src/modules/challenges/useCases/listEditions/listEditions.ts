import type { ChallengeEditionListDto } from "@ancla/contracts";
import { db } from "@ancla/db";
import { listEditionRows } from "../../data";
import { toChallengeEditionDto } from "../../mappers";
import { churchToday } from "../churchToday";

export async function listEditions(
  organizationId: string,
): Promise<ChallengeEditionListDto> {
  const [rows, today] = await Promise.all([
    listEditionRows(organizationId),
    churchToday(db, organizationId),
  ]);
  return { items: rows.map((row) => toChallengeEditionDto(row, today)) };
}
