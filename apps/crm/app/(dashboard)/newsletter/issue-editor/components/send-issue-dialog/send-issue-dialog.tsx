"use client";

import { Send } from "lucide-react";
import type * as React from "react";
import { useState } from "react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardDialogContent } from "@/components/dashboard/board/board-dialog";
import { Dialog, DialogClose, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const sendIssueDialogNewsletterPage = {
  summary: cn(
    "rounded-[18px] bg-[var(--oro-50)] px-4 py-3.5 text-[14px] text-[var(--tinta-suave)]",
  ),
  count: cn("font-display text-[22px] font-semibold text-foreground"),
  footer: cn("flex flex-wrap justify-end gap-2.5"),
  icon: cn("size-4"),
};

interface SendIssueDialogProps {
  /** Confirmed subscribers that do not have the issue yet. */
  recipients: number;
  /** The element that opens the dialog. */
  trigger: React.ReactNode;
  onConfirm: () => void;
}

/** Confirms the send: shows how many people get it and that it cannot be undone. */
export function SendIssueDialog({ recipients, trigger, onConfirm }: SendIssueDialogProps) {
  const [open, setOpen] = useState(false);
  const nobody = recipients === 0;

  function confirm(): void {
    setOpen(false);
    onConfirm();
  }

  return (
    <Dialog onOpenChange={setOpen} open={open}>
      <DialogTrigger asChild={true}>{trigger}</DialogTrigger>
      <BoardDialogContent
        description="Se manda ahora a todos los suscriptores confirmados, cada uno en su idioma. No se puede deshacer."
        title="¿Enviar este envío?"
      >
        <p className={sendIssueDialogNewsletterPage.summary}>
          <span className={sendIssueDialogNewsletterPage.count}>{recipients}</span>{" "}
          {recipients === 1 ? "suscriptor confirmado" : "suscriptores confirmados"}
          {nobody ? ". Todavía no hay a quién enviarlo." : " lo recibirán."}
        </p>
        <div className={sendIssueDialogNewsletterPage.footer}>
          <DialogClose asChild={true}>
            <BoardButton variant="ghost">Cancelar</BoardButton>
          </DialogClose>
          <BoardButton
            data-testid="issue-send-confirm"
            disabled={nobody}
            onClick={confirm}
            variant="primary"
          >
            <Send aria-hidden="true" className={sendIssueDialogNewsletterPage.icon} />
            Enviar ahora
          </BoardButton>
        </div>
      </BoardDialogContent>
    </Dialog>
  );
}
