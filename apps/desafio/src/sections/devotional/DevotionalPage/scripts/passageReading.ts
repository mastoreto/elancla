/*
 * How far the visitor got with the day's passage (D-66), from the passage card to the "mark as
 * read" bar. The state also lives on `<html>` so a script that starts later still reads it.
 */

/** `reading`: the text is shown and not read yet; `unavailable`: there is no text to read. */
export type PassageReadingState = 'reading' | 'done' | 'unavailable';

const PASSAGE_READING_EVENT = 'devotional-passage-reading';

export function announcePassageReading(state: PassageReadingState): void {
  document.documentElement.dataset.passageReading = state;
  window.dispatchEvent(
    new CustomEvent(PASSAGE_READING_EVENT, { detail: state })
  );
}

/** Calls `listener` with the current state, if any, and with every later one. */
export function watchPassageReading(
  listener: (state: PassageReadingState) => void
): void {
  const current = document.documentElement.dataset.passageReading;
  if (current) listener(current as PassageReadingState);
  window.addEventListener(PASSAGE_READING_EVENT, (event) =>
    listener((event as CustomEvent<PassageReadingState>).detail)
  );
}
