export interface IssueSendOutcome {
  /** `warning` when some mails failed and the issue stays in SENDING. */
  tone: "success" | "warning";
  message: string;
}

function plural(count: number, one: string, many: string): string {
  return count === 1 ? one : many;
}

/** The toast for a send (or a resume): how many went out and what is left to retry. */
export function describeSendResult(result: {
  delivered: number;
  failed: number;
}): IssueSendOutcome {
  const { delivered, failed } = result;
  if (failed === 0) {
    return {
      tone: "success",
      message: `Envío completado: ${delivered} ${plural(delivered, "entrega", "entregas")}.`,
    };
  }
  return {
    tone: "warning",
    message: `Se entregaron ${delivered} y ${failed} ${plural(failed, "quedó pendiente", "quedaron pendientes")}. Puedes reanudar el envío de nuevo para reintentar solo esos.`,
  };
}
