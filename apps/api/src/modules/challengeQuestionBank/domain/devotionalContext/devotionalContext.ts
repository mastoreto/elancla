import {
  type ChallengeDevotionalDraftSnapshot,
  type SermonPassage,
  sermonPassage,
} from "@ancla/contracts";
import { type RichTextNode, richTextToPlainText } from "../richTextToPlainText";

/** What the model reads of a day, besides the Bible text: where it is and what the author wrote. */
export interface DevotionalContext {
  /** The language of the text, the church's default. */
  locale: string;
  day: number | null;
  title: string;
  /** Excerpt and body as plain text. */
  text: string;
  passage: SermonPassage;
}

/**
 * The context of a day from its revision snapshot in `locale`, or `null` when the day cannot be
 * asked about yet: no passage, or no body text (a stand-alone quiz day has none).
 */
export function devotionalContextFromSnapshot(
  snapshot: unknown,
  locale: string,
): DevotionalContext | null {
  const draft = snapshot as ChallengeDevotionalDraftSnapshot | null;
  const translation = draft?.translations?.[locale];
  const passage = sermonPassage.safeParse(draft?.passage);
  if (!translation?.title || !passage.success) return null;
  const body = translation.body
    ? richTextToPlainText(translation.body as RichTextNode)
    : "";
  if (body === "") return null;
  const text = [translation.excerpt, body].filter(Boolean).join("\n\n");
  return {
    locale,
    day: draft?.day ?? null,
    title: translation.title,
    text,
    passage: passage.data,
  };
}
