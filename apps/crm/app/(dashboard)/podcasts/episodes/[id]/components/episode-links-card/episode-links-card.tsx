"use client";

import { MANUAL_EPISODE_PLATFORMS, type PlatformLinkDto } from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import { youtubeLinkOf } from "../../../../utils/youtubeLinkOf";
import { useSaveEpisodeLinks } from "../../hooks/useSaveEpisodeLinks";
import type { EpisodeLinksErrors } from "../../types";
import {
  hasEpisodeLinksErrors,
  MANUAL_PLATFORM_LABELS,
  toLinksFormValues,
  validateEpisodeLinks,
} from "../../utils/episodeLinksValues";
import { EpisodeYoutubeLink } from "../episode-youtube-link";

const episodeLinksCardPodcastsPage = {
  container: cn("mx-auto w-full max-w-[900px]"),
  section: cn("flex flex-col gap-3"),
  sectionTitle: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  manual: cn("mt-4 flex flex-col gap-3.5"),
  empty: cn("text-sm text-[var(--tinta-apagada)]"),
  actions: cn("flex flex-wrap items-center gap-2.5"),
};

interface EpisodeLinksCardProps {
  episodeId: string;
  /** Every platform link of the episode, YouTube included. */
  links: readonly PlatformLinkDto[];
  canEdit: boolean;
}

/** The links by platform: YouTube read-only, Spotify and Apple Podcasts typed by hand. */
export function EpisodeLinksCard({ episodeId, links, canEdit }: EpisodeLinksCardProps) {
  const youtube = youtubeLinkOf(links);
  const [values, setValues] = useState(() => toLinksFormValues(links));
  const [errors, setErrors] = useState<EpisodeLinksErrors>({});
  const { busy, save } = useSaveEpisodeLinks(episodeId);

  async function submit(): Promise<void> {
    const found = validateEpisodeLinks(values);
    setErrors(found);
    if (hasEpisodeLinksErrors(found)) {
      toast.error("Revisa los enlaces marcados.");
      return;
    }
    await save(values);
  }

  return (
    <BoardCard className={episodeLinksCardPodcastsPage.container} data-testid="episode-links">
      <BoardCardHeader
        subtitle="Dónde se escucha el episodio. Los enlaces de Spotify y Apple Podcasts se pegan a mano."
        title="Enlaces por plataforma"
      />
      <div className={episodeLinksCardPodcastsPage.section}>
        <span className={episodeLinksCardPodcastsPage.sectionTitle}>YouTube</span>
        {youtube ? (
          <EpisodeYoutubeLink link={youtube} />
        ) : (
          <p className={episodeLinksCardPodcastsPage.empty}>
            Este episodio no tiene video de YouTube.
          </p>
        )}
      </div>
      <div className={episodeLinksCardPodcastsPage.manual}>
        {MANUAL_EPISODE_PLATFORMS.map((platform) => (
          <BoardInput
            data-testid={`episode-link-${platform}`}
            disabled={!canEdit || busy}
            error={errors[platform]}
            id={`episode-link-${platform}`}
            key={platform}
            label={MANUAL_PLATFORM_LABELS[platform]}
            onChange={(event) => {
              setValues((previous) => ({ ...previous, [platform]: event.target.value }));
              setErrors((previous) => ({ ...previous, [platform]: undefined }));
            }}
            placeholder="https://…"
            type="url"
            value={values[platform]}
          />
        ))}
        {canEdit ? (
          <div className={episodeLinksCardPodcastsPage.actions}>
            <BoardButton
              data-testid="episode-links-save"
              disabled={busy}
              onClick={() => void submit()}
              size="sm"
              variant="outline"
            >
              {busy ? "Guardando…" : "Guardar enlaces"}
            </BoardButton>
          </div>
        ) : null}
      </div>
    </BoardCard>
  );
}
