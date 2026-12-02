"use client";

import { SERMON_SERIES_TITLE_MAX_LENGTH } from "@ancla/contracts";
import { Plus } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardDialogContent } from "@/components/dashboard/board/board-dialog";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { SermonSeriesOption } from "../../../types";
import { useCreateSeries } from "../../hooks/useCreateSeries";

const newSeriesDialogSermonsPage = {
  footer: cn("flex flex-wrap justify-end gap-2.5"),
  icon: cn("size-4"),
};

interface NewSeriesDialogProps {
  defaultLocale: string;
  onCreated: (series: SermonSeriesOption) => void;
}

/** "Nueva serie": a series made from its title alone; the rest is completed in Series. */
export function NewSeriesDialog({ defaultLocale, onCreated }: NewSeriesDialogProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const { busy, create } = useCreateSeries(defaultLocale);

  async function submit(): Promise<void> {
    const series = await create(title);
    if (!series) return;
    onCreated(series);
    setTitle("");
    setOpen(false);
  }

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild={true}>
        <BoardButton data-testid="sermon-new-series-button" size="sm" variant="outline">
          <Plus aria-hidden="true" className={newSeriesDialogSermonsPage.icon} />
          Nueva serie
        </BoardButton>
      </DialogTrigger>
      <BoardDialogContent
        description="Se crea con este nombre y queda elegida para el sermón. La completas después en Series."
        title="Nueva serie"
      >
        <BoardInput
          data-testid="sermon-new-series-title"
          id="sermon-new-series-title"
          label="Nombre de la serie"
          maxLength={SERMON_SERIES_TITLE_MAX_LENGTH}
          onChange={(event) => setTitle(event.target.value)}
          value={title}
        />
        <div className={newSeriesDialogSermonsPage.footer}>
          <BoardButton
            data-testid="sermon-new-series-create"
            disabled={busy || title.trim() === ""}
            onClick={() => void submit()}
            variant="primary"
          >
            {busy ? "Creando…" : "Crear serie"}
          </BoardButton>
        </div>
      </BoardDialogContent>
    </Dialog>
  );
}
