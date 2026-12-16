export const MOVEMENT_CODE_TYPE = "MOV";
const NUMBER_DIGITS = 6;

/** MOV-2026-000123: what is written on paper and in the physical register (D-03). */
export function formatMovementCode(year: number, number: number): string {
  return `${MOVEMENT_CODE_TYPE}-${year}-${String(number).padStart(NUMBER_DIGITS, "0")}`;
}
