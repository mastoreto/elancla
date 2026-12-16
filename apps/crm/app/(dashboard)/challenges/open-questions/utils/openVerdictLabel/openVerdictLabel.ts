import { OPEN_ANSWER_POINTS_BY_VERDICT, type OpenVerdict } from "@ancla/contracts";

export const OPEN_VERDICT_LABELS: Record<OpenVerdict, string> = {
  ALIGNED: "En la línea",
  PARTIAL: "Parcial",
  OFF: "No va en la línea",
};

/** The verdict as the pastoral reads it, with its points; an ungraded answer waits for them. */
export function openVerdictLabel(verdict: OpenVerdict | null): string {
  if (verdict === null) return "Sin corregir";
  return `${OPEN_VERDICT_LABELS[verdict]} (${OPEN_ANSWER_POINTS_BY_VERDICT[verdict]} pts)`;
}
