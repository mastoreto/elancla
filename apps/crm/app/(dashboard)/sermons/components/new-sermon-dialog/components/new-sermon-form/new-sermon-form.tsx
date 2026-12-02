"use client";

import { Search } from "lucide-react";
import { type FormEvent, useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { SermonSeriesOption } from "../../../../types";
import { useCreateSermon } from "../../hooks/useCreateSermon";
import { useVideoLookup } from "../../hooks/useVideoLookup";
import {
  isSeriesChoiceValid,
  NO_SERIES_CHOICE,
  type SeriesChoice,
  toCreateSermonBody,
} from "../../utils/seriesChoice";
import { SeriesChoiceField } from "../series-choice-field";
import { SuggestionsPanel } from "../suggestions-panel";
import { VideoPreview } from "../video-preview";

const newSermonFormSermonsPage = {
  container: cn("flex flex-col gap-4"),
  lookup: cn("flex items-end gap-2"),
  field: cn("min-w-0 flex-1"),
  error: cn("text-[13px] font-semibold text-primary"),
  footer: cn("flex flex-wrap justify-end gap-2.5"),
  icon: cn("size-4"),
};

interface NewSermonFormProps {
  series: readonly SermonSeriesOption[];
}

/** Paste a video, check what it is, choose the series and create the sermon. */
export function NewSermonForm({ series }: NewSermonFormProps) {
  const [input, setInput] = useState("");
  const [choice, setChoice] = useState<SeriesChoice>(NO_SERIES_CHOICE);
  const { state, lookup, reset } = useVideoLookup();
  const { busy, create } = useCreateSermon();
  const preview = state.status === "ready" ? state.preview : null;
  const canCreate = preview !== null && !preview.alreadyLinked && isSeriesChoiceValid(choice);

  function changeInput(next: string): void {
    setInput(next);
    // The preview belongs to the text that was looked up.
    if (state.status !== "idle") reset();
  }

  function pickSuggestion(externalId: string): void {
    setInput(externalId);
    void lookup(externalId);
  }

  function submitLookup(event: FormEvent): void {
    event.preventDefault();
    void lookup(input);
  }

  return (
    <div className={newSermonFormSermonsPage.container}>
      <form className={newSermonFormSermonsPage.lookup} onSubmit={submitLookup}>
        <div className={newSermonFormSermonsPage.field}>
          <BoardInput
            data-testid="sermon-video-input"
            id="new-sermon-video"
            label="Enlace o ID del video de YouTube"
            onChange={(event) => changeInput(event.target.value)}
            placeholder="https://www.youtube.com/watch?v=…"
            value={input}
          />
        </div>
        <BoardButton
          data-testid="sermon-lookup"
          disabled={state.status === "loading" || input.trim() === ""}
          type="submit"
          variant="outline"
        >
          <Search aria-hidden="true" className={newSermonFormSermonsPage.icon} />
          {state.status === "loading" ? "Buscando…" : "Buscar"}
        </BoardButton>
      </form>
      {state.status === "error" ? (
        <p
          className={newSermonFormSermonsPage.error}
          data-testid="sermon-lookup-error"
          role="alert"
        >
          {state.message}
        </p>
      ) : null}
      {preview ? <VideoPreview preview={preview} /> : null}
      <SeriesChoiceField onChange={setChoice} series={series} value={choice} />
      <SuggestionsPanel onSelect={pickSuggestion} />
      <div className={newSermonFormSermonsPage.footer}>
        <BoardButton
          data-testid="sermon-create"
          disabled={!canCreate || busy}
          onClick={() => void create(toCreateSermonBody(input, choice))}
          variant="primary"
        >
          {busy ? "Creando…" : "Crear sermón"}
        </BoardButton>
      </div>
    </div>
  );
}
