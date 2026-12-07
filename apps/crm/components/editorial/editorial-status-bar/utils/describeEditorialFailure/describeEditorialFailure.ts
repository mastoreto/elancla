import { describeApiFailure } from "@/lib/api/describeApiFailure";

const INVALID_TRANSITION_MESSAGE =
  "Alguien cambió este contenido mientras tanto. Recarga la página.";

/** Spanish message for the problem `code`s the editorial hooks of each content type can answer. */
const PROBLEM_CODE_MESSAGES: Record<string, string> = {
  slug_taken: "Otro contenido publicado ya usa ese slug. Cámbialo antes de publicar.",
  slug_locked:
    "El slug de un idioma ya publicado no puede cambiar. Restaura el slug que está publicado.",
  invalid_media: "Una imagen del artículo ya no está disponible. Súbela de nuevo.",
  invalid_author: "El autor elegido ya no tiene el rol de autor. Elige otro.",
  invalid_category: "La categoría elegida ya no existe. Elige otra.",
  invalid_series: "La serie elegida ya no existe. Elige otra o quita la serie.",
  year_not_published:
    "El año de este evento todavía es un borrador: se publica junto con el año completo.",
  year_mismatch: "La fecha de inicio tiene que estar dentro del año del evento.",
  invalid_place: "El lugar elegido ya no existe. Elige otro.",
  invalid_ministry: "Uno de los ministerios elegidos ya no existe. Quítalo o elige otro.",
  invalid_preacher: "El predicador elegido ya no tiene el rol de predicador. Elige otro.",
  invalid_video_id: "Eso no parece un enlace ni un ID de video de YouTube.",
  video_not_found: "No encontramos ese video en YouTube. Revisa el enlace.",
  video_private: "Ese video es privado en YouTube. Hazlo público o no listado para cargarlo.",
  video_already_linked: "Ese video ya está cargado en otro sermón o episodio.",
  platform_unavailable: "No se puede consultar YouTube ahora mismo. Inténtalo más tarde.",
  sermon_live: "El sermón está publicado o pausado. Quítalo del sitio antes de borrarlo.",
  post_live:
    "El artículo ya se publicó: no se puede eliminar. Puedes pausarlo para sacarlo del sitio.",
  invalid_show: "El programa elegido ya no existe. Elige otro.",
  day_taken: "Otro devocional publicado de esta edición ya usa ese día. Elige otro día.",
  devotional_live:
    "El devocional ya se publicó: no se puede eliminar. Puedes pausarlo para sacarlo del sitio.",
};

/** The message for a problem `code`, or `null` when the code has none of its own. */
export function messageForProblemCode(code: unknown): string | null {
  return typeof code === "string" ? (PROBLEM_CODE_MESSAGES[code] ?? null) : null;
}

/** The `code` of the problem the API answered, or `null` when the body is not a problem. */
export async function readProblemCode(response: Response): Promise<unknown> {
  const problem: unknown = await response
    .clone()
    .json()
    .catch(() => null);
  return typeof problem === "object" && problem !== null ? Reflect.get(problem, "code") : null;
}

/** The API answers 409/400 for several reasons; the problem `code` says which one it was. */
export async function describeEditorialFailure(response: Response): Promise<string> {
  const code = await readProblemCode(response);
  return (
    messageForProblemCode(code) ?? describeApiFailure(response.status, INVALID_TRANSITION_MESSAGE)
  );
}
