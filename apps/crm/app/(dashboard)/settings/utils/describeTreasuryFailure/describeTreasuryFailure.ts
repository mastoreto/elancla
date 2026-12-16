import { describeApiFailure } from "@/lib/api/describeApiFailure";

const MESSAGES_BY_CODE: Record<string, string> = {
  stale_version: "Alguien cambió esto mientras lo editabas. Recarga la página.",
  account_name_taken: "Ya hay una cuenta con ese nombre.",
  bank_name_taken: "Ya hay un banco con ese nombre.",
  category_name_taken: "Ya hay un rubro con ese nombre en esa lista.",
  fund_name_taken: "Ya hay un fondo con ese nombre.",
  currency_not_enabled: "Esa moneda no está habilitada. Habilítala en «Monedas».",
  currency_in_use: "Hay cuentas activas en esa moneda. Archívalas primero.",
  invalid_bank: "El banco elegido ya no existe. Elige otro.",
  invalid_bank_fields:
    "Una cuenta bancaria necesita banco; el efectivo y la caja fuerte no llevan banco ni número.",
  general_fund_required: "El fondo general no se puede archivar.",
  invalid_order: "El orden no coincide con los rubros activos. Recarga la página.",
};

const DEFAULT_CONFLICT = "No se pudo completar por un conflicto. Recarga la página.";

async function readProblemCode(response: Response): Promise<string | null> {
  const body: unknown = await response
    .clone()
    .json()
    .catch(() => null);
  if (typeof body !== "object" || body === null) return null;
  const code: unknown = Reflect.get(body, "code");
  return typeof code === "string" ? code : null;
}

/** Spanish message for a failed treasury call; the problem `code` tells the 400/409 ones apart. */
export async function describeTreasuryFailure(response: Response): Promise<string> {
  const code = await readProblemCode(response);
  const message = code ? MESSAGES_BY_CODE[code] : undefined;
  return message ?? describeApiFailure(response.status, DEFAULT_CONFLICT);
}
