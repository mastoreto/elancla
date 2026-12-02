import {
  messageForProblemCode,
  readProblemCode,
} from "@/components/editorial/editorial-status-bar/utils";
import { describeApiFailure } from "@/lib/api/describeApiFailure";

const MESSAGES_BY_CODE: Record<string, string> = {
  stale_version: "Alguien cambió este programa mientras lo editabas. Recarga la página.",
  slug_taken: "Ese slug ya lo usa otro programa en ese idioma.",
  show_in_use: "Este programa tiene episodios. Bórralos o muévelos antes de eliminar el programa.",
  invalid_host:
    "Una de las personas elegidas ya no es conductora de podcast. Quítala o elige otra.",
  invalid_media: "La portada ya no está disponible. Súbela de nuevo.",
  link_already_used: "Ese enlace ya está en otro episodio.",
  episode_live: "El episodio está publicado o pausado. Quítalo del sitio antes de borrarlo.",
};

const DEFAULT_CONFLICT = "No se pudo guardar por un conflicto. Recarga la página.";

/**
 * Spanish message for a failed show or episode call; the 4xx/5xx ones are told apart by their
 * `code`, with the video platform codes as the fallback.
 */
export async function describePodcastFailure(response: Response): Promise<string> {
  const code = await readProblemCode(response);
  const known = typeof code === "string" ? MESSAGES_BY_CODE[code] : undefined;
  return (
    known ?? messageForProblemCode(code) ?? describeApiFailure(response.status, DEFAULT_CONFLICT)
  );
}
