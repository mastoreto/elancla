import type {
  ChallengeDevotionalSnapshot,
  ChallengeDevotionalTranslation,
} from "@ancla/contracts";
import { isVisible } from "../../../blog/domain";
import type { ServedLocales } from "../pickLocalizedValue";

export interface DevotionalEntry {
  entityId: string;
  snapshot: ChallengeDevotionalSnapshot;
  locale: string;
  translation: ChallengeDevotionalTranslation;
  /** `false` for a scheduled one: it shows as "next", without a link. */
  visible: boolean;
}

interface LiveDevotional {
  entityId: string;
  snapshot: Record<string, unknown>;
}

/**
 * The published devotionals of the active edition in the served language (the default one when a
 * devotional lacks it), by day. Devotionals of other editions are left out (D-61).
 */
export function buildDevotionalEntries(
  live: readonly LiveDevotional[],
  editionDevotionalIds: ReadonlySet<string>,
  served: ServedLocales,
  now: Date,
): DevotionalEntry[] {
  return live
    .filter(({ entityId }) => editionDevotionalIds.has(entityId))
    .flatMap(({ entityId, snapshot: stored }): DevotionalEntry[] => {
      const snapshot = stored as unknown as ChallengeDevotionalSnapshot;
      for (const locale of [served.locale, served.defaultLocale]) {
        const translation = snapshot.translations[locale];
        if (translation) {
          return [
            {
              entityId,
              snapshot,
              locale,
              translation,
              visible: isVisible(snapshot, now),
            },
          ];
        }
      }
      return [];
    })
    .sort((a, b) => a.snapshot.day - b.snapshot.day);
}
