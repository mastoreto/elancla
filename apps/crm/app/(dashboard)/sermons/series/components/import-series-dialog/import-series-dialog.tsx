"use client";

import { PLATFORM_INPUT_MAX_LENGTH } from "@ancla/contracts";
import { ListVideo } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardDialogContent } from "@/components/dashboard/board/board-dialog";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useImportSeries } from "../../hooks/useImportSeries";

const importSeriesDialogSermonsPage = {
  footer: cn("flex flex-wrap justify-end gap-2.5"),
  icon: cn("size-4"),
};

/** "Importar lista de YouTube": creates the series linked to a playlist, then opens it to finish. */
export function ImportSeriesDialog() {
  const [open, setOpen] = useState(false);
  const [playlist, setPlaylist] = useState("");
  const { busy, error, importPlaylist } = useImportSeries();

  async function submit(): Promise<void> {
    if (await importPlaylist(playlist)) setOpen(false);
  }

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild={true}>
        <BoardButton data-testid="series-import-button" variant="outline">
          <ListVideo aria-hidden="true" className={importSeriesDialogSermonsPage.icon} />
          Importar lista de YouTube
        </BoardButton>
      </DialogTrigger>
      <BoardDialogContent
        data-testid="series-import-dialog"
        description="Pega el enlace o el ID de la lista: se crea la serie con su título y descripción. No se crean sermones."
        title="Importar lista de YouTube"
      >
        <BoardInput
          data-testid="series-import-input"
          error={error ?? undefined}
          id="series-import-playlist"
          label="Enlace o ID de la lista"
          maxLength={PLATFORM_INPUT_MAX_LENGTH}
          onChange={(event) => setPlaylist(event.target.value)}
          value={playlist}
        />
        <div className={importSeriesDialogSermonsPage.footer}>
          <BoardButton
            data-testid="series-import-submit"
            disabled={busy || playlist.trim() === ""}
            onClick={() => void submit()}
            variant="primary"
          >
            {busy ? "Importando…" : "Importar"}
          </BoardButton>
        </div>
      </BoardDialogContent>
    </Dialog>
  );
}
