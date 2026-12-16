"use client";

import { useState } from "react";
import { SearchField } from "@/components/dashboard/board/search-field";
import { cn } from "@/lib/utils";

const committedSearchFieldMovementsPage = {
  field: cn("w-full sm:w-[280px]"),
};

interface CommittedSearchFieldProps {
  value: string;
  onCommit: (value: string) => void;
}

/**
 * Searches when the person presses Enter or leaves the field, not on every key: each search is a
 * request to the server. Remount it (a new `key`) to show a value that changed from outside.
 */
export function CommittedSearchField({ value, onCommit }: CommittedSearchFieldProps) {
  const [draft, setDraft] = useState(value);
  const commit = (): void => {
    if (draft.trim() !== value) onCommit(draft.trim());
  };

  return (
    <SearchField
      aria-label="Buscar en los movimientos"
      className={committedSearchFieldMovementsPage.field}
      onBlur={commit}
      onChange={(event) => setDraft(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit();
      }}
      placeholder="Concepto, contraparte, comprobante…"
      showShortcut={false}
      value={draft}
    />
  );
}
