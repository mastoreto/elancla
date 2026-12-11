import type { ChallengeDevotionalListItemDto } from "@ancla/contracts";
import type { LinkableArticle } from "../../[id]/types";

/** The articles of an edition, by day, that a quiz can be linked to; the ones without a title wait. */
export function linkableArticles(
  devotionals: readonly ChallengeDevotionalListItemDto[],
): LinkableArticle[] {
  return devotionals
    .filter((devotional) => devotional.kind === "article" && devotional.title)
    .map(({ id, title, day }) => ({
      id,
      title: day === null ? (title ?? "") : `Día ${day}: ${title}`,
    }));
}
