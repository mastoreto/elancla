import type { FiscalYearCloseDto } from "@ancla/contracts";
import type { FiscalYearCloseRow } from "../../data";

const DATE_LENGTH = "2024-01-01".length;

export function toFiscalYearCloseDto(
  row: FiscalYearCloseRow,
): FiscalYearCloseDto {
  return {
    year: row.year,
    assemblyDate: row.assemblyDate.toISOString().slice(0, DATE_LENGTH),
    minutesReference: row.minutesReference,
    recordedAt: row.recordedAt.toISOString(),
    recordedByName: row.recordedBy?.name ?? null,
  };
}
