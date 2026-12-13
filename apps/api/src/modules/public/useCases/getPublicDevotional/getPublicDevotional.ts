import type { PublicDevotionalDto } from "@ancla/contracts";
import { NotFoundError } from "../../../../core/errors";
import { pickLocalizedValue } from "../../domain";
import {
  devotionalReadingMinutes,
  toPublicBlogBody,
  toPublicDevotionalAuthorDto,
  toPublicDevotionalSummaryDto,
} from "../../mappers";
import { loadChallengeCorpus } from "../loadChallengeCorpus";

/**
 * A published, visible devotional of the active edition by its slug in any language, served in the
 * requested one. Scheduled, paused or other editions' devotionals are a 404 (D-61).
 */
export async function getPublicDevotional(
  organizationId: string,
  slug: string,
  requestedLocale: string | undefined,
  options: {
    /** The caller grades the quiz on the server: the questions (with answers) are not sent. */
    hideQuiz?: boolean;
  } = {},
  now: Date = new Date(),
): Promise<PublicDevotionalDto> {
  const corpus = await loadChallengeCorpus({
    organizationId,
    requestedLocale,
    now,
  });
  const visible = corpus.entries.filter((entry) => entry.visible);
  // A slug in the served language wins over the same slug in another one.
  const servedIndex = visible.findIndex(
    (entry) => entry.translation.slug === slug,
  );
  const index =
    servedIndex >= 0
      ? servedIndex
      : visible.findIndex((entry) =>
          Object.values(entry.snapshot.translations).some(
            (translation) => translation.slug === slug,
          ),
        );
  const entry = visible[index];
  if (!entry || !corpus.edition) {
    throw new NotFoundError("There is no visible devotional with that slug");
  }
  const neighbor = (offset: number) => {
    const other = visible[index + offset];
    return other
      ? {
          day: other.snapshot.day,
          slug: other.translation.slug,
          title: other.translation.title,
        }
      : null;
  };
  const figures = new Map(
    [...corpus.images].flatMap(([id, variants]) => {
      const [widest] = [...variants].sort((a, b) => b.width - a.width);
      return widest ? [[id, widest] as const] : [];
    }),
  );
  const author = corpus.authors.get(entry.snapshot.authorProfileId);
  const { state: _state, ...summary } = toPublicDevotionalSummaryDto(
    entry,
    corpus,
  );
  return {
    ...summary,
    slug: entry.translation.slug,
    readingMinutes: devotionalReadingMinutes(entry),
    body: entry.translation.body
      ? toPublicBlogBody(entry.translation.body, figures)
      : null,
    quiz: options.hideQuiz ? null : (entry.translation.quiz ?? null),
    seoDescription: entry.translation.seoDescription ?? null,
    author: {
      ...toPublicDevotionalAuthorDto(entry.snapshot.authorProfileId, corpus),
      bio: author
        ? pickLocalizedValue(author.translations, corpus.served, (t) => t.bio)
        : null,
    },
    edition: {
      year: corpus.edition.year,
      title:
        pickLocalizedValue(
          corpus.edition.translations,
          corpus.served,
          (t) => t.title,
        ) ?? String(corpus.edition.year),
    },
    previous: neighbor(-1),
    next: neighbor(1),
    alternates: Object.entries(entry.snapshot.translations)
      .filter(([locale]) => locale !== entry.locale)
      .map(([locale, translation]) => ({ locale, slug: translation.slug })),
  };
}
