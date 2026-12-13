/**
 * `{name}` placeholders replaced by their value, for page scripts: `interpolate` of `src/i18n`
 * would pull every language's messages into the browser bundle.
 */
export function fillTemplate(
  template: string,
  values: Record<string, string | number>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match
  );
}
