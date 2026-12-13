const PERCENT = 100;

/** A 0 to 1 share as the CRM writes percentages: "80 %". */
export function errorRateLabel(rate: number): string {
  return `${Math.round(rate * PERCENT)} %`;
}
