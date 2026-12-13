import type { SkippedQuestionDayDto } from "@ancla/contracts";

const REASONS: Record<SkippedQuestionDayDto["reason"], string> = {
  no_text: "Sin texto de devocional",
  no_passage_text: "Falta el texto bíblico del pasaje",
  already_full: "Ya tiene todas las preguntas",
  in_progress: "Ya está en un lote en camino",
};

/** Why a day was left out of the generation, in Spanish. */
export function skipReasonLabel(reason: SkippedQuestionDayDto["reason"]): string {
  return REASONS[reason];
}

/** Days that need the pastoral's attention: the ones that were not skipped for being done or on their way. */
export function daysNeedingAttention(
  skipped: readonly SkippedQuestionDayDto[],
): SkippedQuestionDayDto[] {
  return skipped.filter((day) => day.reason === "no_text" || day.reason === "no_passage_text");
}
