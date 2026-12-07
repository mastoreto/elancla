"use client";

import { type ChallengeEditionDto, PERMISSIONS } from "@ancla/contracts";
import { Pencil, Plus, Power } from "lucide-react";
import Link from "next/link";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardConfirmDialog } from "@/components/dashboard/board/board-confirm-dialog";
import { StatusPill } from "@/components/dashboard/board/status-pill";
import { useAccess } from "@/lib/authz/AccessProvider";
import { can } from "@/lib/authz/can";
import { getChurchRoutePath } from "@/lib/church";
import { cn } from "@/lib/utils";
import { useActivateEdition } from "../../hooks/useActivateEdition";
import { editionTitle } from "../../utils/editionTitle";

const editionBarChallengesPage = {
  container: cn("flex flex-col gap-3"),
  chips: cn("flex flex-wrap items-center gap-2"),
  chip: cn(
    "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm",
    "transition-colors hover:bg-secondary",
  ),
  chipSelected: cn("border-foreground bg-secondary font-bold"),
  actions: cn("flex flex-wrap items-center gap-2"),
  icon: cn("size-4"),
};

interface EditionBarProps {
  editions: readonly ChallengeEditionDto[];
  selected: ChallengeEditionDto | null;
  defaultLocale: string;
}

/** The editions as chips (the selected one drives the list) and what can be done with it. */
export function EditionBar({ editions, selected, defaultLocale }: EditionBarProps) {
  const access = useAccess();
  const { busy, activate } = useActivateEdition();
  const canPublish = can(access, PERMISSIONS.challenges.publish);

  return (
    <div className={editionBarChallengesPage.container}>
      <nav aria-label="Ediciones" className={editionBarChallengesPage.chips}>
        {editions.map((edition) => (
          <Link
            aria-current={edition.id === selected?.id ? "page" : undefined}
            className={cn(
              editionBarChallengesPage.chip,
              edition.id === selected?.id && editionBarChallengesPage.chipSelected,
            )}
            data-testid="challenge-edition-chip"
            href={`${getChurchRoutePath("challenges")}?edition=${edition.id}`}
            key={edition.id}
          >
            {editionTitle(edition, defaultLocale)}
            {edition.isActive ? <StatusPill tone="green">Activa</StatusPill> : null}
          </Link>
        ))}
        {can(access, PERMISSIONS.challenges.create) ? (
          <BoardButton
            data-testid="challenge-edition-new"
            href={getChurchRoutePath("challenges", "editions", "new")}
            size="sm"
            variant="soft"
          >
            <Plus aria-hidden="true" className={editionBarChallengesPage.icon} />
            Nueva edición
          </BoardButton>
        ) : null}
      </nav>
      {selected ? (
        <div className={editionBarChallengesPage.actions}>
          {can(access, PERMISSIONS.challenges.edit) ? (
            <BoardButton
              href={getChurchRoutePath("challenges", "editions", selected.id)}
              size="sm"
              variant="outline"
            >
              <Pencil aria-hidden="true" className={editionBarChallengesPage.icon} />
              Editar edición
            </BoardButton>
          ) : null}
          {canPublish ? (
            <BoardConfirmDialog
              confirmLabel={selected.isActive ? "Desactivar" : "Activar"}
              description={
                selected.isActive
                  ? "El sitio del desafío mostrará “pronto” hasta que actives otra edición."
                  : "El sitio del desafío mostrará esta edición y dejará de mostrar la que esté activa."
              }
              icon={<Power aria-hidden="true" className={editionBarChallengesPage.icon} />}
              onConfirm={() => void activate(selected.isActive ? null : selected.id)}
              title={selected.isActive ? "Desactivar la edición" : "Activar la edición"}
              trigger={
                <BoardButton
                  data-testid="challenge-edition-activate"
                  disabled={busy}
                  size="sm"
                  variant={selected.isActive ? "outline" : "primary"}
                >
                  <Power aria-hidden="true" className={editionBarChallengesPage.icon} />
                  {selected.isActive ? "Desactivar en el sitio" : "Activar en el sitio"}
                </BoardButton>
              }
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
