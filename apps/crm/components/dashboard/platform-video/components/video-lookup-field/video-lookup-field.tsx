"use client";

import { Search } from "lucide-react";
import type { FormEvent } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { VideoLookupState } from "../../hooks/useVideoLookup";

const videoLookupFieldDashboardPage = {
  container: cn("flex flex-col gap-4"),
  lookup: cn("flex items-end gap-2"),
  field: cn("min-w-0 flex-1"),
  error: cn("text-[13px] font-semibold text-primary"),
  icon: cn("size-4"),
};

interface VideoLookupFieldProps {
  /** Prefix of the `data-testid`s and of the input id (`sermon`, `episode`). */
  testIdPrefix: string;
  value: string;
  state: VideoLookupState;
  onChange: (value: string) => void;
  onLookup: () => void;
  label?: string;
}

/** The pasted video (URL or id), its "Buscar" button and the error the lookup may answer. */
export function VideoLookupField({
  testIdPrefix,
  value,
  state,
  onChange,
  onLookup,
  label = "Enlace o ID del video de YouTube",
}: VideoLookupFieldProps) {
  function submit(event: FormEvent): void {
    event.preventDefault();
    onLookup();
  }

  return (
    <div className={videoLookupFieldDashboardPage.container}>
      <form className={videoLookupFieldDashboardPage.lookup} onSubmit={submit}>
        <div className={videoLookupFieldDashboardPage.field}>
          <BoardInput
            data-testid={`${testIdPrefix}-video-input`}
            id={`new-${testIdPrefix}-video`}
            label={label}
            onChange={(event) => onChange(event.target.value)}
            placeholder="https://www.youtube.com/watch?v=…"
            value={value}
          />
        </div>
        <BoardButton
          data-testid={`${testIdPrefix}-lookup`}
          disabled={state.status === "loading" || value.trim() === ""}
          type="submit"
          variant="outline"
        >
          <Search aria-hidden="true" className={videoLookupFieldDashboardPage.icon} />
          {state.status === "loading" ? "Buscando…" : "Buscar"}
        </BoardButton>
      </form>
      {state.status === "error" ? (
        <p
          className={videoLookupFieldDashboardPage.error}
          data-testid={`${testIdPrefix}-lookup-error`}
          role="alert"
        >
          {state.message}
        </p>
      ) : null}
    </div>
  );
}
