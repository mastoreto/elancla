const BYTES_PER_STEP = 1024;
const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte'] as const;
const MAX_FRACTION_DIGITS = 1;

/**
 * A file size as people read it (`340 KB`, `1.2 MB`), with the unit names and the decimal mark of
 * `lang` (a BCP 47 tag). Sizes are counted in steps of 1024.
 */
export function formatFileSize(bytes: number, lang: string): string {
  const safeBytes = Number.isFinite(bytes) && bytes > 0 ? bytes : 0;
  let unitIndex = 0;
  let value = safeBytes;
  while (value >= BYTES_PER_STEP && unitIndex < UNITS.length - 1) {
    value /= BYTES_PER_STEP;
    unitIndex += 1;
  }
  return new Intl.NumberFormat(lang, {
    style: 'unit',
    unit: UNITS[unitIndex],
    unitDisplay: 'short',
    maximumFractionDigits: unitIndex === 0 ? 0 : MAX_FRACTION_DIGITS,
  }).format(value);
}
