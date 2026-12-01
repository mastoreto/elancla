"use client";

import type { PlatformLinkDto } from "@ancla/contracts";
import { ExternalLink, RefreshCw } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardCard, BoardCardHeader } from "@/components/dashboard/board/board-card";
import { formatCount } from "@/lib/format-content";
import { cn } from "@/lib/utils";
import { formatDuration } from "../../../utils/formatDuration";
import { formatPlatformDate } from "../../../utils/formatPlatformDate";
import { useRefreshSermonPlatform } from "../../hooks/useRefreshSermonPlatform";

const THUMBNAIL_WIDTH = 192;
const THUMBNAIL_HEIGHT = 108;

const sermonPlatformCardSermonsPage = {
  container: cn("mx-auto w-full max-w-[900px]"),
  body: cn("flex flex-wrap gap-4"),
  thumbnail: cn("h-[108px] w-48 shrink-0 rounded-xl bg-secondary object-cover"),
  facts: cn("grid flex-1 grid-cols-2 gap-x-6 gap-y-2.5 sm:grid-cols-4"),
  fact: cn("flex flex-col gap-0.5"),
  factLabel: cn("text-xs text-[var(--tinta-apagada)]"),
  factValue: cn("text-sm font-bold"),
  actions: cn("mt-3.5 flex flex-wrap items-center gap-2.5"),
  note: cn("text-xs text-[var(--tinta-apagada)]"),
  empty: cn("text-sm text-[var(--tinta-apagada)]"),
  icon: cn("size-4"),
};

interface SermonPlatformCardProps {
  sermonId: string;
  platform: PlatformLinkDto | null;
  canRefresh: boolean;
}

/** What YouTube says about the video: it never overwrites what was edited, only refreshes this. */
export function SermonPlatformCard({ sermonId, platform, canRefresh }: SermonPlatformCardProps) {
  const [current, setCurrent] = useState(platform);
  const { busy, refresh } = useRefreshSermonPlatform(sermonId);

  async function update(): Promise<void> {
    const next = await refresh();
    if (next) setCurrent(next);
  }

  return (
    <BoardCard className={sermonPlatformCardSermonsPage.container} data-testid="sermon-platform">
      <BoardCardHeader
        subtitle="Lo que dice YouTube del video. Las vistas son solo internas."
        title="Datos de la plataforma"
      />
      {current ? (
        <div className={sermonPlatformCardSermonsPage.body}>
          {current.thumbnailUrl ? (
            <Image
              alt=""
              className={sermonPlatformCardSermonsPage.thumbnail}
              height={THUMBNAIL_HEIGHT}
              src={current.thumbnailUrl}
              unoptimized={true}
              width={THUMBNAIL_WIDTH}
            />
          ) : null}
          <dl className={sermonPlatformCardSermonsPage.facts}>
            {[
              ["Duración", formatDuration(current.durationSeconds)],
              ["Vistas", formatCount(current.viewCount ?? undefined)],
              ["Fecha original", formatPlatformDate(current.platformPublishedAt)],
              ["Actualizado", formatPlatformDate(current.fetchedAt)],
            ].map(([label, value]) => (
              <div className={sermonPlatformCardSermonsPage.fact} key={label}>
                <dt className={sermonPlatformCardSermonsPage.factLabel}>{label}</dt>
                <dd className={sermonPlatformCardSermonsPage.factValue}>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : (
        <p className={sermonPlatformCardSermonsPage.empty}>
          Este sermón no tiene datos de plataforma.
        </p>
      )}
      {current ? (
        <div className={sermonPlatformCardSermonsPage.actions}>
          {canRefresh ? (
            <BoardButton
              data-testid="sermon-platform-refresh"
              disabled={busy}
              onClick={() => void update()}
              size="sm"
              variant="outline"
            >
              <RefreshCw aria-hidden="true" className={sermonPlatformCardSermonsPage.icon} />
              {busy ? "Actualizando…" : "Actualizar datos"}
            </BoardButton>
          ) : null}
          <BoardButton
            href={current.url}
            rel="noopener noreferrer"
            size="sm"
            target="_blank"
            variant="ghost"
          >
            <ExternalLink aria-hidden="true" className={sermonPlatformCardSermonsPage.icon} />
            Ver en YouTube
          </BoardButton>
        </div>
      ) : null}
    </BoardCard>
  );
}
