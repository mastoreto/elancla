"use client";

import type { ChallengeEditionDto } from "@ancla/contracts";
import { type FormEvent, useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardDateInput } from "@/components/dashboard/board/board-date-input";
import { BoardDialogContent } from "@/components/dashboard/board/board-dialog";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatEditionDay } from "../../../utils/formatEditionPeriod";
import { useExtendEdition } from "../../hooks/useExtendEdition";

const extendEditionDialogChallengesPage = {
  form: cn("flex flex-col gap-4"),
  footer: cn("flex justify-end gap-2.5"),
};

interface ExtendEditionDialogProps {
  edition: Pick<ChallengeEditionDto, "id" | "endsOn" | "version">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Asks for a later end date for the edition; the API refuses one that is not after the current. */
export function ExtendEditionDialog({ edition, open, onOpenChange }: ExtendEditionDialogProps) {
  const [endsOn, setEndsOn] = useState(edition.endsOn);
  const { busy, extend } = useExtendEdition();
  const isLater = endsOn > edition.endsOn;

  async function submit(event: FormEvent): Promise<void> {
    event.preventDefault();
    if (!isLater) return;
    if (await extend(edition, endsOn)) onOpenChange(false);
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <BoardDialogContent
        description={`Hoy termina el ${formatEditionDay(edition.endsOn)}. Elige una fecha de fin posterior; el contenido ya cargado no cambia.`}
        title="Extender la edición"
      >
        <form className={extendEditionDialogChallengesPage.form} onSubmit={submit}>
          <BoardDateInput
            data-testid="challenge-edition-extend-date"
            error={endsOn !== "" && !isLater ? "Tiene que ser posterior al fin actual." : undefined}
            id="challenge-edition-extend-date"
            label="Nueva fecha de fin"
            onValueChange={setEndsOn}
            value={endsOn}
          />
          <div className={extendEditionDialogChallengesPage.footer}>
            <BoardButton onClick={() => onOpenChange(false)} variant="ghost">
              Cancelar
            </BoardButton>
            <BoardButton
              data-testid="challenge-edition-extend-confirm"
              disabled={busy || !isLater}
              type="submit"
              variant="primary"
            >
              {busy ? "Extendiendo…" : "Extender"}
            </BoardButton>
          </div>
        </form>
      </BoardDialogContent>
    </Dialog>
  );
}
