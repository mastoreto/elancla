import type { ChallengeDevotionalKind } from "@ancla/contracts";
import type { DevotionalEntry } from "../buildDevotionalEntries";

/** Snapshots stored before quizzes existed carry no `kind`: they are articles. */
export function devotionalKindOf(
  entry: DevotionalEntry,
): ChallengeDevotionalKind {
  return entry.snapshot.kind ?? "article";
}

/**
 * The already released entry paired with this one: for a quiz, the article it is linked to; for an
 * article, the quiz linked to it. A pair that is still scheduled (or not published) is `undefined`.
 */
export function findLinkedDevotional(
  entry: DevotionalEntry,
  entries: readonly DevotionalEntry[],
): DevotionalEntry | undefined {
  if (devotionalKindOf(entry) === "quiz") {
    const articleId = entry.snapshot.linkedDevotionalId;
    if (!articleId) return undefined;
    return entries.find(
      (other) =>
        other.visible &&
        other.entityId === articleId &&
        devotionalKindOf(other) === "article",
    );
  }
  return entries.find(
    (other) =>
      other.visible &&
      devotionalKindOf(other) === "quiz" &&
      other.snapshot.linkedDevotionalId === entry.entityId,
  );
}
