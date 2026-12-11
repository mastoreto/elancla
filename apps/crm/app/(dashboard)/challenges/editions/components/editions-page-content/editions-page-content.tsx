"use client";

import { type ChallengeEditionDto, PERMISSIONS } from "@ancla/contracts";
import { Plus } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { EditionsTable } from "../editions-table";

const editionsPageContentChallengesPage = {
  container: cn("flex flex-col gap-[18px]"),
  intro: cn("flex flex-wrap items-center gap-4"),
  description: cn("min-w-60 flex-1 text-[14.5px] leading-normal text-[var(--tinta-suave)]"),
  icon: cn("size-4"),
};

interface EditionsPageContentProps {
  editions: readonly ChallengeEditionDto[];
  defaultLocale: string;
}

/** The editions of the summer challenge (D-61) and what can be done with each. */
export function EditionsPageContent({ editions, defaultLocale }: EditionsPageContentProps) {
  const access = useAccess();

  return (
    <div className={editionsPageContentChallengesPage.container}>
      <div className={editionsPageContentChallengesPage.intro}>
        <span className={editionsPageContentChallengesPage.description}>
          El sitio y la app del Desafío muestran solo la edición activa. Pausarla la saca del sitio
          sin perder nada.
        </span>
        {can(access, PERMISSIONS.challenges.create) ? (
          <BoardButton
            data-testid="challenge-edition-new"
            href={getChurchRoutePath("challenges", "editions", "new")}
            variant="primary"
          >
            <Plus aria-hidden="true" className={editionsPageContentChallengesPage.icon} />
            Nueva edición
          </BoardButton>
        ) : null}
      </div>
      <EditionsTable defaultLocale={defaultLocale} editions={editions} />
    </div>
  );
}
