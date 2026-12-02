"use client";

import { PERMISSIONS, type PodcastEpisodeListItemDto, type PodcastShowDto } from "@ancla/contracts";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { BoardPagination } from "@/components/dashboard/board/board-pagination";
import { ContentSectionTabs, paginate } from "@/components/dashboard/content";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import type { EpisodeFilters } from "../../types";
import { filterEpisodes, NO_EPISODE_FILTERS } from "../../utils/filterEpisodes";
import { podcastShowName } from "../../utils/podcastShowName";
import { EpisodeRow } from "../episode-row";
import { NewEpisodeDialog } from "../new-episode-dialog";
import { PodcastsToolbar } from "../podcasts-toolbar";
import { ShowsCard } from "../shows-card";

const EPISODES_PAGE_SIZE = 20;

const podcastsListPageContentPodcastsPage = {
  container: cn("flex flex-col gap-[18px]"),
  intro: cn("flex flex-wrap items-center gap-4"),
  description: cn("min-w-60 flex-1 text-[14.5px] leading-normal text-[var(--tinta-suave)]"),
  list: cn("flex flex-col gap-1"),
  legend: cn("flex justify-end gap-4 px-3 text-xs font-bold text-[var(--tinta-apagada)]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface PodcastsListPageContentProps {
  shows: readonly PodcastShowDto[];
  episodes: readonly PodcastEpisodeListItemDto[];
  defaultLocale: string;
}

export function PodcastsListPageContent({
  shows,
  episodes,
  defaultLocale,
}: PodcastsListPageContentProps) {
  const access = useAccess();
  const canEditShows = can(access, PERMISSIONS.podcasts.edit);
  const [filters, setFilters] = useState<EpisodeFilters>(NO_EPISODE_FILTERS);
  const [page, setPage] = useState(1);
  const filtered = filterEpisodes(episodes, filters);
  const paged = paginate(filtered, page, EPISODES_PAGE_SIZE);
  const showOptions = shows.map((show) => ({
    id: show.id,
    name: podcastShowName(show, defaultLocale),
  }));

  return (
    <div className={podcastsListPageContentPodcastsPage.container}>
      <div className={podcastsListPageContentPodcastsPage.intro}>
        <span className={podcastsListPageContentPodcastsPage.description}>
          Los programas y sus episodios: su estado editorial, sus enlaces por plataforma y cuánto se
          ven en YouTube.
        </span>
        {canEditShows ? (
          <BoardButton
            data-testid="show-new"
            href={getChurchRoutePath("podcasts", "shows", "new")}
            variant="outline"
          >
            Nuevo programa
          </BoardButton>
        ) : null}
        {can(access, PERMISSIONS.podcasts.create) ? (
          <NewEpisodeDialog
            shows={showOptions.map(({ id, name }) => ({ value: id, label: name }))}
          />
        ) : null}
      </div>
      <ContentSectionTabs current="podcasts" />
      <ShowsCard canEdit={canEditShows} defaultLocale={defaultLocale} shows={shows} />
      <PodcastsToolbar
        filters={filters}
        onFiltersChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
        shows={showOptions}
      />
      <BoardCard>
        {paged.items.length === 0 ? (
          <p className={podcastsListPageContentPodcastsPage.empty}>
            {episodes.length === 0
              ? "Todavía no hay episodios."
              : "Ningún episodio coincide con los filtros."}
          </p>
        ) : (
          <div className={podcastsListPageContentPodcastsPage.list}>
            <div aria-hidden="true" className={podcastsListPageContentPodcastsPage.legend}>
              <span>Estado</span>
              <span>Vistas</span>
            </div>
            {paged.items.map((episode) => (
              <EpisodeRow episode={episode} key={episode.id} />
            ))}
          </div>
        )}
        <BoardPagination
          onPageChange={setPage}
          page={paged.page}
          pageCount={paged.pageCount}
          pageSize={EPISODES_PAGE_SIZE}
          total={filtered.length}
        />
      </BoardCard>
    </div>
  );
}
