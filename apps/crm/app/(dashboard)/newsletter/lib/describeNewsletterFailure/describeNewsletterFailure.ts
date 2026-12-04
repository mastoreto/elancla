import {
  messageForProblemCode,
  readProblemCode,
} from "@/components/editorial/editorial-status-bar/utils";
import { describeApiFailure } from "@/lib/api/describeApiFailure";

const MESSAGES_BY_CODE: Record<string, string> = {
  stale_version: "Alguien cambió este envío mientras lo editabas. Recarga la página.",
  issue_not_draft:
    "Este envío ya se mandó o se está mandando: solo los borradores se pueden editar.",
  issue_already_sent: "Este envío ya se mandó a todos los suscriptores.",
  post_not_live:
    "Uno de los artículos elegidos ya no está publicado. Quítalo o publícalo de nuevo y reintenta.",
  invalid_post: "Uno de los artículos elegidos no existe. Quítalo y elige otro.",
  public_site_url_required:
    "Falta la dirección pública del sitio. Complétala en Sitio web antes de enviar o previsualizar.",
};

const DEFAULT_CONFLICT = "No se pudo completar la acción por un conflicto. Recarga la página.";

/** Spanish message for a failed newsletter call, told apart by the problem `code`. */
export async function describeNewsletterFailure(response: Response): Promise<string> {
  const code = await readProblemCode(response);
  const known = typeof code === "string" ? MESSAGES_BY_CODE[code] : undefined;
  return (
    known ?? messageForProblemCode(code) ?? describeApiFailure(response.status, DEFAULT_CONFLICT)
  );
}
