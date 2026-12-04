import { ValidationError } from "../../../../core/errors";

/** The language of a preview or a test must be one the church has enabled (400). */
export function assertEnabledLocale(
  config: { locales: readonly string[] },
  locale: string,
): void {
  if (config.locales.includes(locale)) return;
  throw new ValidationError("The language is not enabled", [
    { path: "locale", message: `${locale} is not an enabled language` },
  ]);
}
