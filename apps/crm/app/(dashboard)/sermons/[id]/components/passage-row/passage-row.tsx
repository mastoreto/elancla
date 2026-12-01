"use client";

import { BIBLE_BOOKS, bibleBookCode } from "@ancla/contracts";
import { Trash2 } from "lucide-react";
import {
  BoardFormRow,
  BoardInput,
  BoardSelect,
  type BoardSelectOption,
} from "@/components/dashboard/board/board-form";
import { RowIconButton } from "@/components/dashboard/board/row-icon-button";
import { cn } from "@/lib/utils";
import { BIBLE_BOOK_NAMES } from "../../data/bibleBookNames";
import type { PassageErrors, PassageValues } from "../../types";

const BOOK_OPTIONS: BoardSelectOption[] = BIBLE_BOOKS.map(({ code }) => ({
  value: code,
  label: BIBLE_BOOK_NAMES[code],
}));

const passageRowSermonsPage = {
  container: cn("flex flex-col gap-3 rounded-[20px] bg-[var(--oro-50)] p-4"),
  header: cn("flex items-center justify-between"),
  title: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  icon: cn("size-4"),
};

interface PassageRowProps {
  passage: PassageValues;
  position: number;
  errors: PassageErrors;
  disabled: boolean;
  onChange: (patch: Partial<PassageValues>) => void;
  onRemove: () => void;
}

/** One reference: book, chapter and the optional verse and chapter range. */
export function PassageRow({
  passage,
  position,
  errors,
  disabled,
  onChange,
  onRemove,
}: PassageRowProps) {
  const id = `sermon-passage-${passage.key}`;
  const book = bibleBookCode.safeParse(passage.book);
  return (
    <div className={passageRowSermonsPage.container} data-testid="sermon-passage-row">
      <div className={passageRowSermonsPage.header}>
        <span className={passageRowSermonsPage.title}>Pasaje {position}</span>
        {disabled ? null : (
          <RowIconButton label={`Quitar el pasaje ${position}`} onClick={onRemove}>
            <Trash2 aria-hidden="true" className={passageRowSermonsPage.icon} />
          </RowIconButton>
        )}
      </div>
      <BoardFormRow columns={3}>
        <BoardSelect
          disabled={disabled}
          error={errors.book}
          id={`${id}-book`}
          label="Libro"
          onValueChange={(value) => {
            const next = bibleBookCode.safeParse(value);
            if (next.success) onChange({ book: next.data });
          }}
          options={BOOK_OPTIONS}
          placeholder="Elige un libro"
          value={book.success ? book.data : ""}
        />
        <BoardInput
          data-testid="sermon-passage-chapter"
          disabled={disabled}
          error={errors.chapter}
          id={`${id}-chapter`}
          inputMode="numeric"
          label="Capítulo"
          min={1}
          onChange={(event) => onChange({ chapter: event.target.value })}
          type="number"
          value={passage.chapter}
        />
        <BoardInput
          data-testid="sermon-passage-verse-from"
          disabled={disabled}
          error={errors.verseFrom}
          id={`${id}-verse-from`}
          inputMode="numeric"
          label="Versículo (opcional)"
          min={1}
          onChange={(event) => onChange({ verseFrom: event.target.value })}
          type="number"
          value={passage.verseFrom}
        />
      </BoardFormRow>
      <BoardFormRow>
        <BoardInput
          data-testid="sermon-passage-chapter-to"
          disabled={disabled}
          error={errors.chapterTo}
          id={`${id}-chapter-to`}
          inputMode="numeric"
          label="Hasta el capítulo (opcional)"
          min={1}
          onChange={(event) => onChange({ chapterTo: event.target.value })}
          type="number"
          value={passage.chapterTo}
        />
        <BoardInput
          data-testid="sermon-passage-verse-to"
          disabled={disabled}
          error={errors.verseTo}
          id={`${id}-verse-to`}
          inputMode="numeric"
          label="Hasta el versículo (opcional)"
          min={1}
          onChange={(event) => onChange({ verseTo: event.target.value })}
          type="number"
          value={passage.verseTo}
        />
      </BoardFormRow>
    </div>
  );
}
