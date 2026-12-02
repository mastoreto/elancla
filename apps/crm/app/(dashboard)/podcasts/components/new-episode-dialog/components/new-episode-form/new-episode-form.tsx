"use client";

import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardSelect, type BoardSelectOption } from "@/components/dashboard/board/board-form";
import {
  SuggestionsPanel,
  useVideoLookup,
  VideoLookupField,
  VideoPreview,
} from "@/components/dashboard/platform-video";
import { cn } from "@/lib/utils";
import { useCreateEpisode } from "../../hooks/useCreateEpisode";
import { canCreateEpisode, toCreateEpisodeBody } from "../../utils/episodeCreation";

const EPISODE_TEST_ID_PREFIX = "episode";
const ALREADY_LINKED_MESSAGE =
  "Este video ya está cargado en otro episodio o sermón. No se puede crear de nuevo.";

const newEpisodeFormPodcastsPage = {
  container: cn("flex flex-col gap-4"),
  showHint: cn("text-xs text-[var(--tinta-apagada)]"),
  footer: cn("flex flex-wrap justify-end gap-2.5"),
};

interface NewEpisodeFormProps {
  shows: readonly BoardSelectOption[];
}

/** Choose the show, optionally paste a video, check what it is and create the episode. */
export function NewEpisodeForm({ shows }: NewEpisodeFormProps) {
  const [showId, setShowId] = useState(shows[0]?.value ?? "");
  const [input, setInput] = useState("");
  const { state, lookup, reset } = useVideoLookup("podcast-episode");
  const { busy, create } = useCreateEpisode();
  const preview = state.status === "ready" ? state.preview : null;
  const canCreate = canCreateEpisode({ showId, videoInput: input, preview });

  function changeInput(next: string): void {
    setInput(next);
    // The preview belongs to the text that was looked up.
    if (state.status !== "idle") reset();
  }

  function pickSuggestion(externalId: string): void {
    setInput(externalId);
    void lookup(externalId);
  }

  if (shows.length === 0) {
    return (
      <p className={newEpisodeFormPodcastsPage.showHint} data-testid="episode-no-shows">
        Crea primero un programa: cada episodio pertenece a uno.
      </p>
    );
  }

  return (
    <div className={newEpisodeFormPodcastsPage.container}>
      <div data-testid="episode-show">
        <BoardSelect
          id="new-episode-show"
          label="Programa"
          onValueChange={setShowId}
          options={shows}
          value={showId}
        />
      </div>
      <VideoLookupField
        label="Enlace o ID del video de YouTube (opcional)"
        onChange={changeInput}
        onLookup={() => void lookup(input)}
        state={state}
        testIdPrefix={EPISODE_TEST_ID_PREFIX}
        value={input}
      />
      <span className={newEpisodeFormPodcastsPage.showHint}>
        Sin video se crea un episodio solo con enlaces manuales (Spotify, Apple Podcasts).
      </span>
      {preview ? (
        <VideoPreview
          alreadyLinkedMessage={ALREADY_LINKED_MESSAGE}
          preview={preview}
          testIdPrefix={EPISODE_TEST_ID_PREFIX}
        />
      ) : null}
      <SuggestionsPanel onSelect={pickSuggestion} testIdPrefix={EPISODE_TEST_ID_PREFIX} />
      <div className={newEpisodeFormPodcastsPage.footer}>
        <BoardButton
          data-testid="episode-create"
          disabled={!canCreate || busy}
          onClick={() => void create(toCreateEpisodeBody(showId, input))}
          variant="primary"
        >
          {busy ? "Creando…" : "Crear episodio"}
        </BoardButton>
      </div>
    </div>
  );
}
