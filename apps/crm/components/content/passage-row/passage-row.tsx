"use client";

import {
  BIBLE_BOOKS,
  bibleBookChapters,
  bibleBookCode,
  bibleChapterVerses,
} from "@ancla/contracts";
import { Trash2 } from "lucide-react";
import { useState } from "react";
import {
  BoardFormRow,
  BoardInput,
  BoardSelect,
  type BoardSelectOption,
  boardFormStyles,
} from "@/components/dashboard/board/board-form";
import { RowIconButton } from "@/components/dashboard/board/row-icon-button";
import { cn } from "@/lib/utils";
import { BIBLE_BOOK_NAMES } from "./data";
import type { PassageErrors, PassageValues } from "./types";
import { formatPassageText, parsePassageText } from "./utils/passageText";

const BOOK_OPTIONS: BoardSelectOption[] = BIBLE_BOOKS.map(({ code }) => ({
  value: code,
  label: BIBLE_BOOK_NAMES[code],
}));
// Radix selects cannot hold an empty value: this one stands for "not set".
const NONE = "none";
const PLACEHOLDER_TEXT = "Ej.: Génesis 1 · Juan 3:16-18 · Efesios 2:1-3:5";

const passageRowContent = {
  container: cn("flex flex-col gap-3 rounded-[20px] bg-[var(--oro-50)] p-4"),
  header: cn("flex items-center justify-between"),
  title: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  icon: cn("size-4"),
};

function numberOptions(from: number, to: number, label = String): BoardSelectOption[] {
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, index) => ({
    value: String(from + index),
    label: label(from + index),
  }));
}

const orNone = (value: string): string => (value === "" ? NONE : value);
const fromSelect = (value: string): string => (value === NONE ? "" : value);

/** What the chosen book and chapter hold, so the verses can be picked knowing the limits. */
function passageHint(passage: PassageValues): string | undefined {
  if (passage.book === "") return undefined;
  const chapters = bibleBookChapters(passage.book);
  const name = BIBLE_BOOK_NAMES[passage.book];
  const verses = bibleChapterVerses(passage.book, Number(passage.chapter));
  const chapterInfo =
    verses > 0 ? ` · el capítulo ${passage.chapter} tiene ${verses} versículos` : "";
  return `${name} tiene ${chapters} capítulos${chapterInfo}.`;
}

interface PassageRowProps {
  passage: PassageValues;
  position: number;
  errors: PassageErrors;
  disabled: boolean;
  onChange: (patch: Partial<PassageValues>) => void;
  onRemove: () => void;
}

/** One reference: typed as it is cited, or picked by book, chapter and verses. */
export function PassageRow({
  passage,
  position,
  errors,
  disabled,
  onChange,
  onRemove,
}: PassageRowProps) {
  const id = `sermon-passage-${passage.key}`;
  const [draft, setDraft] = useState<string | null>(null);
  const [textError, setTextError] = useState<string | undefined>();
  const book = bibleBookCode.safeParse(passage.book);
  const lastChapter = book.success ? bibleBookChapters(book.data) : 0;
  const chapter = Number(passage.chapter);
  const verses = book.success ? bibleChapterVerses(book.data, chapter) : 0;
  const endChapter = passage.chapterTo === "" ? chapter : Number(passage.chapterTo);
  const endVerses = book.success ? bibleChapterVerses(book.data, endChapter) : 0;
  const crossesChapters = passage.chapterTo !== "";
  const firstEndVerse = crossesChapters ? 1 : Number(passage.verseFrom) + 1;
  const hint = passageHint(passage);

  const typeReference = (text: string) => {
    setDraft(text);
    const parsed = parsePassageText(text);
    if (parsed.ok) onChange(parsed.parts);
    setTextError(parsed.ok || text.trim() === "" ? undefined : parsed.error);
  };

  return (
    <div className={passageRowContent.container} data-testid="sermon-passage-row">
      <div className={passageRowContent.header}>
        <span className={passageRowContent.title}>Pasaje {position}</span>
        {disabled ? null : (
          <RowIconButton label={`Quitar el pasaje ${position}`} onClick={onRemove}>
            <Trash2 aria-hidden="true" className={passageRowContent.icon} />
          </RowIconButton>
        )}
      </div>
      <BoardInput
        data-testid="sermon-passage-text"
        disabled={disabled}
        error={draft === null ? undefined : textError}
        hint="Escríbelo como se cita y se completan los campos de abajo."
        id={`${id}-text`}
        label="Pasaje"
        onBlur={() => setDraft(null)}
        onChange={(event) => typeReference(event.target.value)}
        onFocus={() => setDraft(formatPassageText(passage))}
        placeholder={PLACEHOLDER_TEXT}
        value={draft ?? formatPassageText(passage)}
      />
      <BoardFormRow columns={3}>
        <BoardSelect
          disabled={disabled}
          error={errors.book}
          id={`${id}-book`}
          label="Libro"
          onValueChange={(value) => {
            const next = bibleBookCode.safeParse(value);
            if (next.success)
              onChange({
                book: next.data,
                chapter: "1",
                verseFrom: "",
                chapterTo: "",
                verseTo: "",
              });
          }}
          options={BOOK_OPTIONS}
          placeholder="Elige un libro"
          value={book.success ? book.data : ""}
        />
        <BoardSelect
          disabled={disabled || !book.success}
          error={errors.chapter}
          id={`${id}-chapter`}
          label="Capítulo"
          onValueChange={(value) =>
            onChange({ chapter: value, verseFrom: "", chapterTo: "", verseTo: "" })
          }
          options={numberOptions(1, lastChapter)}
          placeholder="—"
          value={passage.chapter}
        />
        <BoardSelect
          disabled={disabled || !book.success || chapter >= lastChapter}
          error={errors.chapterTo}
          id={`${id}-chapter-to`}
          label="Hasta el capítulo"
          onValueChange={(value) => onChange({ chapterTo: fromSelect(value), verseTo: "" })}
          options={[{ value: NONE, label: "El mismo" }, ...numberOptions(chapter + 1, lastChapter)]}
          value={orNone(passage.chapterTo)}
        />
      </BoardFormRow>
      <BoardFormRow>
        <BoardSelect
          disabled={disabled || verses === 0}
          error={errors.verseFrom}
          id={`${id}-verse-from`}
          label="Desde el versículo"
          onValueChange={(value) => onChange({ verseFrom: fromSelect(value), verseTo: "" })}
          options={[{ value: NONE, label: "Todo el capítulo" }, ...numberOptions(1, verses)]}
          value={orNone(passage.verseFrom)}
        />
        <BoardSelect
          disabled={disabled || passage.verseFrom === "" || endVerses === 0}
          error={errors.verseTo}
          id={`${id}-verse-to`}
          label="Hasta el versículo"
          onValueChange={(value) => onChange({ verseTo: fromSelect(value) })}
          options={[{ value: NONE, label: "—" }, ...numberOptions(firstEndVerse, endVerses)]}
          value={orNone(passage.verseTo)}
        />
      </BoardFormRow>
      {hint ? <p className={boardFormStyles.hint}>{hint}</p> : null}
    </div>
  );
}
