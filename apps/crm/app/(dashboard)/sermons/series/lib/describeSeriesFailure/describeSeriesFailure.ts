import { messageForProblemCode } from "@/components/editorial/editorial-status-bar/utils";
import { describeApiFailure } from "@/lib/api/describeApiFailure";

const MESSAGES_BY_CODE: Record<string, string> = {
  stale_version: "Alguien cambió esta serie mientras la editabas. Recarga la página.",
  slug_taken: "Ese slug ya lo usa otra serie en ese idioma.",
  series_in_use:
    "Hay sermones en esta serie. Muévelos a otra serie o quítales la serie antes de borrarla.",
  invalid_media: "La portada ya no está disponible. Súbela de nuevo.",
  invalid_playlist_id: "Eso no parece un enlace ni un ID de lista de reproducción de YouTube.",
  playlist_not_found: "No encontramos esa lista en YouTube. Revisa el enlace y que no sea privada.",
  playlist_already_imported: "Esa lista ya está importada como otra serie.",
};

const DEFAULT_CONFLICT = "No se pudo guardar por un conflicto. Recarga la página.";

async function readProblemCode(response: Response): Promise<unknown> {
  const problem: unknown = await response
    .clone()
    .json()
    .catch(() => null);
  return typeof problem === "object" && problem !== null ? Reflect.get(problem, "code") : null;
}

/** Spanish message for a failed series call; the 4xx/5xx ones are told apart by their `code`. */
export async function describeSeriesFailure(response: Response): Promise<string> {
  const code = await readProblemCode(response);
  const known = typeof code === "string" ? MESSAGES_BY_CODE[code] : undefined;
  return (
    known ?? messageForProblemCode(code) ?? describeApiFailure(response.status, DEFAULT_CONFLICT)
  );
}
