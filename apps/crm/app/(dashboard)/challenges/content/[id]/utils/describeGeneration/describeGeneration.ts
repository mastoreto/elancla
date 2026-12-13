import type { QuestionGenerationReportDto } from "@ancla/contracts";

/** The toast after a generation: how many questions arrived and what was thrown away, and why. */
export function describeGeneration(report: QuestionGenerationReportDto): string {
  const dropped = [
    report.duplicates > 0 ? `${report.duplicates} repetidas` : null,
    report.outsidePassage > 0 ? `${report.outsidePassage} con versículos fuera del pasaje` : null,
    report.invalid > 0 ? `${report.invalid} inválidas` : null,
  ].filter((part) => part !== null);
  const created =
    report.created === 0
      ? "No hacía falta generar preguntas nuevas."
      : report.created === 1
        ? "Se generó 1 pregunta para revisar."
        : `Se generaron ${report.created} preguntas para revisar.`;
  const discarded = dropped.length > 0 ? ` Se descartaron ${dropped.join(", ")}.` : "";
  const failed =
    report.failedLevels.length > 0
      ? ` Falló el nivel ${report.failedLevels.join(", ")}: vuelve a intentarlo.`
      : "";
  return `${created}${discarded}${failed}`;
}
