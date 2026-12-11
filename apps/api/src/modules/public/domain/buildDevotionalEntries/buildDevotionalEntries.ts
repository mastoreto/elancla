import type {
  ChallengeDevotionalSnapshot,
  ChallengeDevotionalTranslation,
} from "@ancla/contracts";
import { type ReleaseEdition, releaseAt } from "../../../challenges";
import type { ServedLocales } from "../pickLocalizedValue";

export interface DevotionalEntry {
  entityId: string;
  snapshot: ChallengeDevotionalSnapshot;
  locale: string;
  translation: ChallengeDevotionalTranslation;
  /** When the edition releases its day (`releaseAt`). */
  releaseAt: Date;
  /** `false` while the day is not released: it shows as "next", without a link. */
  visible: boolean;
}

interface LiveDevotional {
  entityId: string;
  snapshot: Record<string, unknown>;
}

/** The edition that decides when each day is released, and the church time zone it reads. */
export interface ReleaseSchedule {
  edition: ReleaseEdition;
  timezone: string;
}

/**
 * The published devotionals of the active edition in the served language (the default one when a
 * devotional lacks it), by day. Devotionals of other editions are left out (D-61). A day is
 * visible once the edition's `releaseAt` for it has passed.
 */
export function buildDevotionalEntries(
  live: readonly LiveDevotional[],
  editionDevotionalIds: ReadonlySet<string>,
  served: ServedLocales,
  now: Date,
  { edition, timezone }: ReleaseSchedule,
): DevotionalEntry[] {
  return live
    .filter(({ entityId }) => editionDevotionalIds.has(entityId))
    .flatMap(({ entityId, snapshot: stored }): DevotionalEntry[] => {
      const snapshot = stored as unknown as ChallengeDevotionalSnapshot;
      for (const locale of [served.locale, served.defaultLocale]) {
        const translation = snapshot.translations[locale];
        if (translation) {
          const releasedAt = releaseAt(edition, snapshot.day, timezone);
          return [
            {
              entityId,
              snapshot,
              locale,
              translation,
              releaseAt: releasedAt,
              visible: releasedAt.getTime() <= now.getTime(),
            },
          ];
        }
      }
      return [];
    })
    .sort((a, b) => a.snapshot.day - b.snapshot.day);
}
