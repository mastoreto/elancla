import {
  BIBLE_VERSE_MAX,
  bibleBookChapters,
  type SermonPassage,
  sermonPassage,
} from "@ancla/contracts";
import type { PassageErrors, PassageValues } from "../../types";

let nextPassageKey = 0;

function createPassageKey(): string {
  nextPassageKey += 1;
  return `passage-${nextPassageKey}`;
}

export function emptyPassage(): PassageValues {
  return {
    key: createPassageKey(),
    book: "",
    chapter: "",
    verseFrom: "",
    chapterTo: "",
    verseTo: "",
  };
}

const optionalText = (value: number | undefined): string =>
  value === undefined ? "" : String(value);

export function passageFromStored(stored: SermonPassage): PassageValues {
  return {
    key: createPassageKey(),
    book: stored.book,
    chapter: String(stored.chapter),
    verseFrom: optionalText(stored.verseFrom),
    chapterTo: optionalText(stored.chapterTo),
    verseTo: optionalText(stored.verseTo),
  };
}

/** A row nobody has typed in: it is left out instead of reported. */
export function isPassageBlank(passage: PassageValues): boolean {
  return (
    passage.book === "" &&
    passage.chapter.trim() === "" &&
    passage.verseFrom.trim() === "" &&
    passage.chapterTo.trim() === "" &&
    passage.verseTo.trim() === ""
  );
}

/** The passage as the strict snapshot schema reads it: optional numbers are left out when blank. */
export function toPassageInput(passage: PassageValues): Record<string, unknown> {
  const optional = (name: string, value: string): Record<string, number> =>
    value.trim() === "" ? {} : { [name]: Number(value) };
  return {
    book: passage.book,
    chapter: Number(passage.chapter),
    ...optional("verseFrom", passage.verseFrom),
    ...optional("chapterTo", passage.chapterTo),
    ...optional("verseTo", passage.verseTo),
  };
}

function isWholeNumber(value: string, min: number, max: number): boolean {
  const number = Number(value);
  return value.trim() !== "" && Number.isInteger(number) && number >= min && number <= max;
}

function chapterError(passage: PassageValues): string | undefined {
  const last = passage.book === "" ? undefined : bibleBookChapters(passage.book);
  if (last === undefined)
    return isWholeNumber(passage.chapter, 1, Number.MAX_SAFE_INTEGER)
      ? undefined
      : "Indica el capítulo.";
  return isWholeNumber(passage.chapter, 1, last)
    ? undefined
    : `El capítulo debe estar entre 1 y ${last}.`;
}

function chapterToError(passage: PassageValues): string | undefined {
  if (passage.chapterTo.trim() === "" || passage.book === "") return undefined;
  const last = bibleBookChapters(passage.book);
  const first = Number(passage.chapter);
  const valid = isWholeNumber(passage.chapterTo, first + 1, last);
  return valid ? undefined : `El capítulo final debe estar entre ${first + 1} y ${last}.`;
}

function verseError(value: string): string | undefined {
  if (value.trim() === "") return undefined;
  return isWholeNumber(value, 1, BIBLE_VERSE_MAX)
    ? undefined
    : `El versículo debe estar entre 1 y ${BIBLE_VERSE_MAX}.`;
}

/** The verse range follows the same rules as the contract: both verses across chapters, ascending inside one. */
function verseToError(passage: PassageValues): string | undefined {
  const own = verseError(passage.verseTo);
  if (own || passage.verseTo.trim() === "") {
    const crossesChapters = passage.chapterTo.trim() !== "";
    const missingEnd = crossesChapters && passage.verseFrom.trim() !== "";
    return own ?? (missingEnd ? "Indica también el versículo final." : undefined);
  }
  if (passage.verseFrom.trim() === "") return "Indica el versículo de inicio.";
  const crossesChapters = passage.chapterTo.trim() !== "";
  if (!crossesChapters && Number(passage.verseTo) <= Number(passage.verseFrom)) {
    return "El versículo final debe ser mayor que el inicial.";
  }
  return undefined;
}

/** Field messages for one passage, in Spanish; empty when it is a valid reference. */
export function validatePassage(passage: PassageValues): PassageErrors {
  const errors: PassageErrors = {};
  if (passage.book === "") errors.book = "Elige un libro.";
  const chapter = chapterError(passage);
  if (chapter) errors.chapter = chapter;
  const verseFrom = verseError(passage.verseFrom);
  if (verseFrom) errors.verseFrom = verseFrom;
  const chapterTo = chapter ? undefined : chapterToError(passage);
  if (chapterTo) errors.chapterTo = chapterTo;
  const verseTo = verseToError(passage);
  if (verseTo) errors.verseTo = verseTo;
  return errors;
}

/** Whether the contract itself would accept this passage: the check the messages above must agree with. */
export function isPassageAccepted(passage: PassageValues): boolean {
  return sermonPassage.safeParse(toPassageInput(passage)).success;
}
