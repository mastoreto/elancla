/** The language to write to a subscriber: what they asked for if the church has it, else the default. */
export function resolveSubscriberLocale(
  requested: string,
  config: { locales: readonly string[]; defaultLocale: string },
): string {
  if (config.locales.includes(requested)) return requested;
  const base = requested.split("-")[0] ?? requested;
  return config.locales.includes(base) ? base : config.defaultLocale;
}
