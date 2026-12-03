import type { PostFormErrors, PostTranslationField } from "../../types";

export type PostTab = "content" | "details" | "cover" | "seo";

const SEO_FIELDS: readonly PostTranslationField[] = ["seoTitle", "seoDescription"];

const tabOfTranslationField = (field: string): PostTab =>
  SEO_FIELDS.includes(field as PostTranslationField) ? "seo" : "content";

/** The tabs holding at least one error, in the order they are shown. */
export function listTabsWithErrors({ translations, general }: PostFormErrors): PostTab[] {
  const found = new Set<PostTab>([
    ...Object.values(translations).flatMap((fields) =>
      Object.keys(fields).map(tabOfTranslationField),
    ),
    ...Object.keys(general).map((field): PostTab => (field === "cover" ? "cover" : "details")),
  ]);
  const order: PostTab[] = ["content", "details", "cover", "seo"];
  return order.filter((tab) => found.has(tab));
}

/** The first language with an error in a tab, to open it; none for tabs without languages. */
export function findLocaleWithErrors(
  { translations }: PostFormErrors,
  tab: PostTab,
  locales: readonly string[],
): string | undefined {
  return locales.find((locale) =>
    Object.keys(translations[locale] ?? {}).some((field) => tabOfTranslationField(field) === tab),
  );
}
