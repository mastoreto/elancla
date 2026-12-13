import type { QuizFlagReason } from "@ancla/contracts";

const FLAG_REASON_LABELS = {
  too_fast: "Respondió demasiado rápido",
  near_full_time_no_leaves: "Usó casi todo el tiempo sin salir",
  late: "Envió pasado el tiempo límite",
} satisfies Record<QuizFlagReason, string>;

/** Why the server marked an attempt, in words for the pastoral. */
export function flagReasonLabel(reason: QuizFlagReason): string {
  return FLAG_REASON_LABELS[reason];
}
