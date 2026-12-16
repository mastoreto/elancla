import {
  messageForProblemCode,
  readProblemCode,
} from "@/components/editorial/editorial-status-bar/utils";
import { describeApiFailure } from "@/lib/api/describeApiFailure";

const MESSAGES_BY_CODE: Record<string, string> = {
  stale_version: "Alguien cambió esta edición mientras la editabas. Recarga la página.",
  edition_year_taken: "Ya hay una edición para ese año.",
  edition_in_use: "La edición todavía tiene devocionales. Bórralos antes de borrar la edición.",
  active_edition_conflict: "Otra persona activó una edición al mismo tiempo. Recarga la página.",
  end_not_later: "La nueva fecha de fin tiene que ser posterior a la actual.",
  invalid_media: "La imagen ya no está disponible. Súbela de nuevo.",
  question_generator_not_configured:
    "La generación con IA no está configurada en el servidor (falta la clave de OpenAI). Avisa al equipo técnico.",
  question_context_missing:
    "El día necesita el texto del devocional y su pasaje antes de generar preguntas.",
  passage_text_missing:
    "No se pudo leer el texto bíblico del pasaje de este día (NVI en YouVersion).",
};

const GENERATION_FAILED = "question_generation_failed";

const DEFAULT_CONFLICT = "No se pudo guardar por un conflicto. Recarga la página.";

/** Spanish message for a failed challenge call, told apart by the problem `code`. */
export async function describeChallengeFailure(response: Response): Promise<string> {
  const code = await readProblemCode(response);
  if (code === GENERATION_FAILED) return describeGenerationFailure(response);
  const known = typeof code === "string" ? MESSAGES_BY_CODE[code] : undefined;
  return (
    known ?? messageForProblemCode(code) ?? describeApiFailure(response.status, DEFAULT_CONFLICT)
  );
}

/** The provider's failure comes with the reason, written for the pastoral, in the problem detail. */
async function describeGenerationFailure(response: Response): Promise<string> {
  const problem: unknown = await response
    .clone()
    .json()
    .catch(() => null);
  const detail =
    typeof problem === "object" && problem !== null ? Reflect.get(problem, "detail") : null;
  return typeof detail === "string"
    ? `No se pudo generar. ${detail}`
    : "No se pudo generar con la IA. Inténtalo de nuevo.";
}
