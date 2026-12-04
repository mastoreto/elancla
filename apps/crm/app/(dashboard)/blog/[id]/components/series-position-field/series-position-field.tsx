"use client";

import { BLOG_POST_SERIES_ORDER_MAX } from "@ancla/contracts";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";

const seriesPositionFieldBlogPage = {
  container: cn("flex flex-wrap items-center gap-2"),
  text: cn("text-sm text-[var(--tinta-suave)]"),
};

interface SeriesPositionFieldProps {
  value: string;
  /** The position stored for the selected series, if the post already has one there. */
  savedPosition: number | undefined;
  error: string | undefined;
  disabled: boolean;
  onChange: (value: string) => void;
}

/** The position is assigned by the system; typing one is an explicit, optional change. */
export function SeriesPositionField({
  value,
  savedPosition,
  error,
  disabled,
  onChange,
}: SeriesPositionFieldProps) {
  const [editing, setEditing] = useState(false);

  if (editing || error) {
    return (
      <BoardInput
        data-testid="post-series-order"
        disabled={disabled}
        error={error}
        hint="Déjala vacía para conservar la asignada."
        id="post-series-order"
        inputMode="numeric"
        label="Posición en la serie"
        max={BLOG_POST_SERIES_ORDER_MAX}
        min={1}
        onChange={(event) => onChange(event.target.value)}
        type="number"
        value={value}
      />
    );
  }

  const position = value || savedPosition;
  return (
    <div className={seriesPositionFieldBlogPage.container}>
      <span className={seriesPositionFieldBlogPage.text}>
        {position
          ? `Es la parte ${position} de la serie.`
          : "Al guardar queda al final de la serie."}
      </span>
      {disabled ? null : (
        <BoardButton onClick={() => setEditing(true)} size="sm" variant="ghost">
          Cambiar posición
        </BoardButton>
      )}
    </div>
  );
}
