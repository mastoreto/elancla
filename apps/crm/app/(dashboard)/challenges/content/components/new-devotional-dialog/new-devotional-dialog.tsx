"use client";

import { type ChallengeDevotionalKind, DEVOTIONAL_TITLE_MAX_LENGTH } from "@ancla/contracts";
import { type FormEvent, useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardDialogContent } from "@/components/dashboard/board/board-dialog";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useCreateDevotional } from "../../hooks/useCreateDevotional";

const newDevotionalDialogChallengesPage = {
  form: cn("flex flex-col gap-4"),
  footer: cn("flex justify-end gap-2.5"),
};

const KIND_COPY = {
  article: {
    title: "Nuevo devocional",
    description: "Empieza como borrador con su título; el resto se completa en el editor.",
    submit: "Crear devocional",
  },
  quiz: {
    title: "Nuevo cuestionario",
    description:
      "Ocupa un día propio. Empieza como borrador con su título; las preguntas se cargan en el editor.",
    submit: "Crear cuestionario",
  },
} satisfies Record<ChallengeDevotionalKind, { title: string; description: string; submit: string }>;

interface NewDevotionalDialogProps {
  editionId: string;
  kind: ChallengeDevotionalKind;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/** Starts a devotional of the edition with its title; the rest is completed in its editor. */
export function NewDevotionalDialog({
  editionId,
  kind,
  open,
  onOpenChange,
}: NewDevotionalDialogProps) {
  const [title, setTitle] = useState("");
  const { busy, create } = useCreateDevotional();
  const copy = KIND_COPY[kind];

  function submit(event: FormEvent): void {
    event.preventDefault();
    if (title.trim() === "") return;
    void create({ editionId, title: title.trim(), kind });
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <BoardDialogContent description={copy.description} title={copy.title}>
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
            <BoardButton onClick={() => onOpenChange(false)} variant="ghost">
              Cancelar
            </BoardButton>
            <BoardButton disabled={busy || title.trim() === ""} type="submit" variant="primary">
              {busy ? "Creando…" : copy.submit}
            </BoardButton>
          </div>
        </form>
      </BoardDialogContent>
    </Dialog>
  );
}
