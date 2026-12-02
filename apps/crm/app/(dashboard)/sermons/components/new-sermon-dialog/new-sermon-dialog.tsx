"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardDialogContent } from "@/components/dashboard/board/board-dialog";
import { Dialog, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { SermonSeriesOption } from "../../types";
import { NewSermonForm } from "./components/new-sermon-form";

const newSermonDialogSermonsPage = {
  icon: cn("size-4"),
};

interface NewSermonDialogProps {
  series: readonly SermonSeriesOption[];
}

/** "Nuevo sermón": the form lives only while the dialog is open, so it starts clean every time. */
export function NewSermonDialog({ series }: NewSermonDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild={true}>
        <BoardButton data-testid="new-sermon-button" variant="primary">
          <Plus aria-hidden="true" className={newSermonDialogSermonsPage.icon} />
          Nuevo sermón
        </BoardButton>
      </DialogTrigger>
      <BoardDialogContent
        data-testid="new-sermon-dialog"
        description="Pega el enlace o el ID del video de YouTube: el título, la portada y la fecha se cargan solos y los puedes editar."
        title="Nuevo sermón"
      >
        {open ? <NewSermonForm series={series} /> : null}
      </BoardDialogContent>
    </Dialog>
  );
}
