"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardDialogContent } from "@/components/dashboard/board/board-dialog";
import type { BoardSelectOption } from "@/components/dashboard/board/board-form";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { NewEpisodeForm } from "./components/new-episode-form";

const newEpisodeDialogPodcastsPage = {
  icon: cn("size-4"),
};

interface NewEpisodeDialogProps {
  shows: readonly BoardSelectOption[];
}

/** "Nuevo episodio": the form lives only while the dialog is open, so it starts clean every time. */
export function NewEpisodeDialog({ shows }: NewEpisodeDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild={true}>
        <BoardButton data-testid="new-episode-button" variant="primary">
          <Plus aria-hidden="true" className={newEpisodeDialogPodcastsPage.icon} />
          Nuevo episodio
        </BoardButton>
      </DialogTrigger>
      <BoardDialogContent
        data-testid="new-episode-dialog"
        description="Elige el programa y, si el episodio está en YouTube, pega el enlace o el ID: el título, la portada y la fecha se cargan solos y los puedes editar."
        title="Nuevo episodio"
      >
        {open ? <NewEpisodeForm shows={shows} /> : null}
      </BoardDialogContent>
    </Dialog>
  );
}
