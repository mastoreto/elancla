"use client";

import {
  type ChallengeDevotionalListItemDto,
  type ChallengeEditionDto,
  type ChallengeParticipantListItemDto,
  type ChallengeStatsDto,
  PERMISSIONS,
} from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { BoardCard } from "@/components/dashboard/board/board-card";
import { type BoardTabItem, BoardTabs } from "@/components/dashboard/board/board-tabs";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { EditionForm } from "../../editions/components/edition-form";
import type { AuthorOption, ChallengeSite } from "../../types";
import { type ChallengeTab, challengeTabQuery } from "../../utils/challengeTab";
import { DevotionalsTab } from "../devotionals-tab";
import { EditionBar } from "../edition-bar";
import { NewDevotionalDialog } from "../new-devotional-dialog";
import { ParticipantsTab } from "../participants-tab";
import { StatsTab } from "../stats-tab";

const challengesPageContentChallengesPage = {
  container: cn("flex flex-col gap-[18px]"),
  intro: cn("flex flex-wrap items-center gap-4"),
  description: cn("min-w-60 flex-1 text-[14.5px] leading-normal text-[var(--tinta-suave)]"),
  empty: cn("py-6 text-center text-sm text-[var(--tinta-apagada)]"),
};

interface ChallengesPageContentProps {
  editions: readonly ChallengeEditionDto[];
  selected: ChallengeEditionDto | null;
  tab: ChallengeTab;
  devotionals: readonly ChallengeDevotionalListItemDto[];
  participants: readonly ChallengeParticipantListItemDto[];
  stats: ChallengeStatsDto | null;
  canViewParticipants: boolean;
  authors: readonly AuthorOption[];
  site: ChallengeSite;
}

function tabItems(canViewParticipants: boolean): BoardTabItem<ChallengeTab>[] {
  return [
    { value: "lecturas", label: "Lecturas" },
    ...(canViewParticipants ? [{ value: "participantes" as const, label: "Participantes" }] : []),
    { value: "estadisticas", label: "Estadísticas" },
    { value: "configuracion", label: "Configuración" },
  ];
}

/** The summer challenge (D-61, D-62): its editions and, for the chosen one, each tab. */
export function ChallengesPageContent({
  editions,
  selected,
  tab,
  devotionals,
  participants,
  stats,
  canViewParticipants,
  authors,
  site,
}: ChallengesPageContentProps) {
  const access = useAccess();
  const router = useRouter();

  return (
    <div className={challengesPageContentChallengesPage.container}>
      <div className={challengesPageContentChallengesPage.intro}>
        <span className={challengesPageContentChallengesPage.description}>
          El sitio y la app del Desafío de verano muestran solo la edición activa. Los devocionales
          programados aparecen como “próximos” hasta su fecha (hora de la iglesia: {site.timezone}).
        </span>
        {selected && tab === "lecturas" && can(access, PERMISSIONS.challenges.create) ? (
          <NewDevotionalDialog editionId={selected.id} />
        ) : null}
      </div>
      <EditionBar defaultLocale={site.defaultLocale} editions={editions} selected={selected} />
      {selected === null ? (
        <BoardCard>
          <p className={challengesPageContentChallengesPage.empty}>
            Todavía no hay ediciones. Crea la primera para cargar sus devocionales.
          </p>
        </BoardCard>
      ) : (
        <>
          <BoardTabs
            items={tabItems(canViewParticipants)}
            label="Secciones del desafío"
            onValueChange={(next) =>
              router.push(
                `${getChurchRoutePath("challenges")}${challengeTabQuery(selected.id, next)}`,
              )
            }
            value={tab}
          />
          {tab === "lecturas" ? (
            <DevotionalsTab authors={authors} devotionals={devotionals} timezone={site.timezone} />
          ) : null}
          {tab === "participantes" && canViewParticipants ? (
            <ParticipantsTab participants={participants} />
          ) : null}
          {tab === "estadisticas" ? <StatsTab stats={stats} /> : null}
          {tab === "configuracion" ? (
            <EditionForm edition={selected} embedded={true} key={selected.id} site={site} />
          ) : null}
        </>
      )}
    </div>
  );
}
