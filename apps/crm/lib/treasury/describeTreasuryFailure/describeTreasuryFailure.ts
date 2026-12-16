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
  invalid_account: "La cuenta elegida ya no está disponible. Elige otra.",
  invalid_fund: "El fondo elegido ya no está disponible. Elige otro.",
  invalid_category: "El rubro elegido ya no está disponible. Elige otro.",
  category_type_mismatch: "El rubro no corresponde a este tipo de movimiento.",
  invalid_attachment: "No se pudo adjuntar el archivo. Súbelo de nuevo.",
  before_start_date: "La fecha es anterior al arranque de la tesorería.",
  transfer_currency_mismatch: "Las dos cuentas de una transferencia deben tener la misma moneda.",
  counterparty_required: "Un egreso necesita decir a quién se pagó.",
  field_not_editable: "Ese dato no se edita: anula el movimiento y regístralo de nuevo.",
  general_fund_missing: "Falta el fondo general. Créalo en Configuración.",
  attachment_limit: "El movimiento ya tiene el máximo de archivos.",
  idempotency_in_progress: "Este movimiento ya se está guardando. Espera unos segundos.",
  idempotency_key_reused: "Cambiaste los datos de un envío en curso. Vuelve a intentarlo.",
  movement_not_editable: "Este movimiento ya no se puede editar.",
  movement_not_voidable: "Este movimiento no se puede anular.",
  movement_not_pending: "Este egreso ya no está esperando votos.",
  already_voted: "Ya votaste este egreso.",
  creator_cannot_vote: "Quien registró el egreso no vota sobre él.",
  period_closed: "Ese mes está cerrado. Pide a la directiva que lo reabra para tocarlo.",
  fiscal_year_closed: "El ejercicio de esa fecha ya lo cerró la asamblea: no se modifica.",
  pending_deposit_note_required:
    "La caja no quedó en cero: indica qué ofrenda está pendiente de depositar.",
  period_not_over: "Ese mes todavía no terminó.",
  period_already_closed: "Ese mes ya está cerrado. Recarga la página.",
  period_not_closed: "Ese mes ya está abierto. Recarga la página.",
  months_not_closed: "Faltan meses por cerrar antes de cerrar el ejercicio.",
  fiscal_year_already_closed: "Ese ejercicio ya está cerrado.",
  assembly_date_in_future: "La fecha de la asamblea no puede ser futura.",
  report_too_large: "El informe tiene demasiadas filas. Acorta el período.",
  voucher_not_available:
    "Solo los ingresos y egresos registrados, sin anular, tienen comprobante de caja.",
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
