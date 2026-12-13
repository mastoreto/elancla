import type { QuestionBatchDto } from "@ancla/contracts";

/** Where a batch stands, in Spanish, with how many of its requests already came back. */
export function batchStatusLabel(batch: QuestionBatchDto): string {
  if (batch.status === "FAILED") {
    return `Falló${batch.error ? `: ${batch.error}` : ""}`;
  }
  const answered = batch.collected + batch.failed;
  if (batch.status === "SUBMITTED") {
    return `En proceso (hasta 24 horas): ${answered} de ${batch.requests} pedidos recibidos`;
  }
  const failed = batch.failed > 0 ? `, ${batch.failed} con error` : "";
  return `Terminado: ${batch.collected} de ${batch.requests} pedidos recibidos${failed}`;
}
