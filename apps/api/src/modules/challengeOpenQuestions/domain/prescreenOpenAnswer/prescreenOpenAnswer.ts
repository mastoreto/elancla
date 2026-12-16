import {
  OPEN_ANSWER_MIN_LENGTH,
  OPEN_ANSWER_MIN_WORDS,
} from "@ancla/contracts";

/** An answer with fewer different letters than this is noise ("aaaaaaaaaaaa"), not an attempt. */
const MIN_DISTINCT_LETTERS = 4;

export type OpenAnswerPrescreen =
  | { worthGrading: true; text: string }
  | { worthGrading: false; reason: "blank" | "too_short" | "noise" };

const LETTER = /\p{L}/gu;
const WHITESPACE = /\s+/g;

/**
 * Decides whether an answer deserves a call to the model. Blank, very short and noise answers are
 * worth 0 without one (plan 1.16): the model is only asked about something that tries to answer.
 * An answer that is long but about something else cannot be told apart here; the model does that.
 */
export function prescreenOpenAnswer(
  raw: string | null | undefined,
): OpenAnswerPrescreen {
  const text = (raw ?? "").replace(WHITESPACE, " ").trim();
  if (text === "") return { worthGrading: false, reason: "blank" };
  const letters = text.match(LETTER) ?? [];
  const words = text.split(" ").filter((word) => /\p{L}/u.test(word));
  if (
    letters.length < OPEN_ANSWER_MIN_LENGTH ||
    words.length < OPEN_ANSWER_MIN_WORDS
  ) {
    return { worthGrading: false, reason: "too_short" };
  }
  const distinct = new Set(letters.map((letter) => letter.toLowerCase()));
  if (distinct.size < MIN_DISTINCT_LETTERS) {
    return { worthGrading: false, reason: "noise" };
  }
  return { worthGrading: true, text };
}
