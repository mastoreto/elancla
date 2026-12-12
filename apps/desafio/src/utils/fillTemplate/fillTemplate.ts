/** Replaces each `{name}` of a message with its value; unknown names stay as they are. */
export function fillTemplate(
  template: string,
  values: Readonly<Record<string, string | number>>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    String(values[key] ?? match)
  );
}
