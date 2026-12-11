import type {
  ChallengeDevotionalDraftSnapshot,
  ChallengeDevotionalKind,
} from "@ancla/contracts";

interface DevotionalDraftInput {
  locale: string;
  title: string;
  /** The next free position in the edition. */
  day: number;
  kind: ChallengeDevotionalKind;
}

/** The first draft of a devotional: its kind, its title in the default language and its day. */
export function buildDevotionalDraft({
  locale,
  title,
  day,
  kind,
}: DevotionalDraftInput): ChallengeDevotionalDraftSnapshot {
  return { kind, translations: { [locale]: { title } }, day };
}
