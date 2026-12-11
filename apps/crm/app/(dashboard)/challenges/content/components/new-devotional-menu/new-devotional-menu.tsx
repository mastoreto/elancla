"use client";

import type { ChallengeDevotionalKind } from "@ancla/contracts";
import { BookOpenText, ChevronDown, CircleHelp, Plus } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { NewDevotionalDialog } from "../new-devotional-dialog";

const newDevotionalMenuChallengesPage = {
  icon: cn("size-4"),
  item: cn("gap-2.5 py-2 font-medium"),
};

interface NewDevotionalMenuProps {
  editionId: string;
}

/** "Nuevo": a reading or a quiz of its own, each starting from the title dialog. */
export function NewDevotionalMenu({ editionId }: NewDevotionalMenuProps) {
  const [kind, setKind] = useState<ChallengeDevotionalKind | null>(null);
  // The dialog keeps showing its copy while it closes.
  const [lastKind, setLastKind] = useState<ChallengeDevotionalKind>("article");

  function choose(next: ChallengeDevotionalKind): void {
    setLastKind(next);
    setKind(next);
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild={true}>
          <BoardButton data-testid="challenge-devotional-new" variant="primary">
            <Plus aria-hidden="true" className={newDevotionalMenuChallengesPage.icon} />
            Nuevo
            <ChevronDown aria-hidden="true" className={newDevotionalMenuChallengesPage.icon} />
          </BoardButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            className={newDevotionalMenuChallengesPage.item}
            data-testid="challenge-devotional-new-article"
            onSelect={() => choose("article")}
          >
            <BookOpenText aria-hidden="true" className={newDevotionalMenuChallengesPage.icon} />
            Artículo
          </DropdownMenuItem>
          <DropdownMenuItem
            className={newDevotionalMenuChallengesPage.item}
            data-testid="challenge-devotional-new-quiz"
            onSelect={() => choose("quiz")}
          >
            <CircleHelp aria-hidden="true" className={newDevotionalMenuChallengesPage.icon} />
            Cuestionario
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <NewDevotionalDialog
        editionId={editionId}
        key={lastKind}
        kind={lastKind}
        onOpenChange={(open) => {
          if (!open) setKind(null);
        }}
        open={kind !== null}
      />
    </>
  );
}
