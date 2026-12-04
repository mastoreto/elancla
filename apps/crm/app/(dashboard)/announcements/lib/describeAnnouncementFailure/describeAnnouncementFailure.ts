import {
  messageForProblemCode,
  readProblemCode,
} from "@/components/editorial/editorial-status-bar/utils";
import { describeApiFailure } from "@/lib/api/describeApiFailure";

const MESSAGES_BY_CODE: Record<string, string> = {
  stale_version: "Alguien cambió este aviso mientras lo editabas. Recarga la página.",
  announcement_live:
    "El aviso está publicado o pausado. Páusalo desde el estado editorial antes de borrarlo.",
  invalid_media: "La imagen ya no está disponible. Súbela de nuevo.",
};

const DEFAULT_CONFLICT = "No se pudo guardar por un conflicto. Recarga la página.";

/** Spanish message for a failed announcement call, told apart by the problem `code`. */
export async function describeAnnouncementFailure(response: Response): Promise<string> {
  const code = await readProblemCode(response);
  const known = typeof code === "string" ? MESSAGES_BY_CODE[code] : undefined;
  return (
    known ?? messageForProblemCode(code) ?? describeApiFailure(response.status, DEFAULT_CONFLICT)
  );
}
