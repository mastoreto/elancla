import { type SummaryLayoutDto, summaryLayoutDto } from "@ancla/contracts";
import { findSummaryLayout } from "../../data";

/** The default arrangement when the person never saved one (or what is stored is unreadable). */
export async function getSummaryLayout(
  userId: string,
): Promise<SummaryLayoutDto> {
  const parsed = summaryLayoutDto.safeParse(await findSummaryLayout(userId));
  return parsed.success ? parsed.data : { order: [], locked: [], hidden: [] };
}
