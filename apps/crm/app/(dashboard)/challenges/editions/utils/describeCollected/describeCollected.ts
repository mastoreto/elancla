import type { CollectQuestionsResponse } from "@ancla/contracts";

/** The toast after "Actualizar": how many questions arrived, or why none did. */
export function describeCollected({
  created,
  waiting,
}: Pick<CollectQuestionsResponse, "created" | "waiting">): string {
  if (created === 1) return "Llegó 1 pregunta nueva para revisar.";
  if (created > 1) return `Llegaron ${created} preguntas nuevas para revisar.`;
  return waiting > 0
    ? "Los lotes todavía no terminaron. Vuelve a probar más tarde."
    : "No hay lotes esperando.";
}
