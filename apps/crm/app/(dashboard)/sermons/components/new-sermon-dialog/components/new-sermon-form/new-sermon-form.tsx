"use client";

import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  SuggestionsPanel,
  useVideoLookup,
  VideoLookupField,
  VideoPreview,
} from "@/components/dashboard/platform-video";
import { cn } from "@/lib/utils";
import type { SermonSeriesOption } from "../../../../types";
import { useCreateSermon } from "../../hooks/useCreateSermon";
import {
  isSeriesChoiceValid,
  NO_SERIES_CHOICE,
  type SeriesChoice,
  toCreateSermonBody,
} from "../../utils/seriesChoice";
import { SeriesChoiceField } from "../series-choice-field";

const SERMON_TEST_ID_PREFIX = "sermon";
const ALREADY_LINKED_MESSAGE =
  "Este video ya está cargado en otro sermón. No se puede crear de nuevo.";

const newSermonFormSermonsPage = {
  container: cn("flex flex-col gap-4"),
  footer: cn("flex flex-wrap justify-end gap-2.5"),
};

interface NewSermonFormProps {
  series: readonly SermonSeriesOption[];
}

/** Paste a video, check what it is, choose the series and create the sermon. */
export function NewSermonForm({ series }: NewSermonFormProps) {
  const [input, setInput] = useState("");
  const [choice, setChoice] = useState<SeriesChoice>(NO_SERIES_CHOICE);
  const { state, lookup, reset } = useVideoLookup("sermon");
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

  return (
    <div className={newSermonFormSermonsPage.container}>
      <VideoLookupField
        onChange={changeInput}
        onLookup={() => void lookup(input)}
        state={state}
        testIdPrefix={SERMON_TEST_ID_PREFIX}
        value={input}
      />
      {preview ? (
        <VideoPreview
          alreadyLinkedMessage={ALREADY_LINKED_MESSAGE}
          preview={preview}
          testIdPrefix={SERMON_TEST_ID_PREFIX}
        />
      ) : null}
      <SeriesChoiceField onChange={setChoice} series={series} value={choice} />
      <SuggestionsPanel onSelect={pickSuggestion} testIdPrefix={SERMON_TEST_ID_PREFIX} />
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
