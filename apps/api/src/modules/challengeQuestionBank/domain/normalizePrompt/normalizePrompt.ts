const COMBINING_MARKS = /[̀-ͯ]/g;
const NOT_LETTERS_OR_DIGITS = /[^\p{L}\p{N}]+/gu;

/**
 * A prompt reduced to its words so that "¿Qué dice Efesios 1:7?" and "que dice efesios 1 7" are the
 * same question: lower case, no accents, no punctuation, single spaces.
 */
export function normalizePrompt(prompt: string): string {
  return prompt
    .normalize("NFD")
    .replace(COMBINING_MARKS, "")
    .toLowerCase()
    .replace(NOT_LETTERS_OR_DIGITS, " ")
    .trim();
}
