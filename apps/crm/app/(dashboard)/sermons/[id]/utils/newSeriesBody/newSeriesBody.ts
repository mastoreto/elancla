import { SERMON_SERIES_TITLE_MAX_LENGTH, type UpsertSermonSeriesBody } from "@ancla/contracts";
import { slugify } from "@/lib/slugify";

type NewSeriesInput = Pick<UpsertSermonSeriesBody, "translations">;

/**
 * The body of `POST /content/sermon-series` for a series made on the spot: just its title, in the
 * default language. `null` when the title cannot become a slug (blank, too long or only symbols).
 */
export function buildNewSeriesBody(title: string, defaultLocale: string): NewSeriesInput | null {
  const trimmed = title.trim();
  const slug = slugify(trimmed);
  if (trimmed === "" || trimmed.length > SERMON_SERIES_TITLE_MAX_LENGTH || slug === "") return null;
  return {
    translations: { [defaultLocale]: { title: trimmed, slug, description: null, tags: [] } },
  };
}
