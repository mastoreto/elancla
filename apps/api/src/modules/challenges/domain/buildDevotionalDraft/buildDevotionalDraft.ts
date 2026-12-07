import type { ChallengeDevotionalDraftSnapshot } from "@ancla/contracts";

interface DevotionalDraftInput {
  locale: string;
  title: string;
  /** The next free position in the edition. */
  day: number;
}

/** The first draft of a devotional: its title in the default language and its day. */
export function buildDevotionalDraft({
  locale,
  title,
  day,
}: DevotionalDraftInput): ChallengeDevotionalDraftSnapshot {
  return { translations: { [locale]: { title } }, day };
}
