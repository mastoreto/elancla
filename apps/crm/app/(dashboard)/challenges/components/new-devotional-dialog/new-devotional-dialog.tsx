"use client";

import { DEVOTIONAL_TITLE_MAX_LENGTH } from "@ancla/contracts";
import { Plus } from "lucide-react";
import { type FormEvent, useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardDialogContent } from "@/components/dashboard/board/board-dialog";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useCreateDevotional } from "../../hooks/useCreateDevotional";

const newDevotionalDialogChallengesPage = {
  form: cn("flex flex-col gap-4"),
  footer: cn("flex justify-end gap-2.5"),
  icon: cn("size-4"),
};

interface NewDevotionalDialogProps {
  editionId: string;
}

/** Starts a devotional of the edition with its title; the rest is completed in its editor. */
export function NewDevotionalDialog({ editionId }: NewDevotionalDialogProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const { busy, create } = useCreateDevotional();

  function submit(event: FormEvent): void {
    event.preventDefault();
    if (title.trim() === "") return;
    void create({ editionId, title: title.trim(), kind: "article" });
  }

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild={true}>
        <BoardButton data-testid="challenge-devotional-new" variant="primary">
          <Plus aria-hidden="true" className={newDevotionalDialogChallengesPage.icon} />
          Nuevo devocional
        </BoardButton>
      </DialogTrigger>
      <BoardDialogContent
        description="Empieza como borrador con su título; el resto se completa en el editor."
        title="Nuevo devocional"
      >
        <form className={newDevotionalDialogChallengesPage.form} onSubmit={submit}>
          <BoardInput
            id="new-devotional-title"
            label="Título"
            maxLength={DEVOTIONAL_TITLE_MAX_LENGTH}
            onChange={(event) => setTitle(event.target.value)}
            required={true}
            value={title}
          />
          <div className={newDevotionalDialogChallengesPage.footer}>
            <BoardButton onClick={() => setOpen(false)} variant="ghost">
              Cancelar
            </BoardButton>
            <BoardButton disabled={busy || title.trim() === ""} type="submit" variant="primary">
              {busy ? "Creando…" : "Crear devocional"}
            </BoardButton>
          </div>
        </form>
      </BoardDialogContent>
    </Dialog>
  );
}
