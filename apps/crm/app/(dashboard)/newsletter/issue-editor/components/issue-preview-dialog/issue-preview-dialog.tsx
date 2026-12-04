"use client";

import type { NewsletterPreviewDto } from "@ancla/contracts";
import { BoardDialogContent } from "@/components/dashboard/board/board-dialog";
import { Dialog } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const issuePreviewDialogNewsletterPage = {
  content: cn("sm:max-w-[720px]"),
  // Email HTML is designed for a white page, whatever the CRM theme is.
  frame: cn("h-[60svh] w-full rounded-2xl border-0 bg-white"),
  subject: cn("text-sm font-semibold"),
};

interface IssuePreviewDialogProps {
  /** The rendered email; the dialog is open while it is set. */
  preview: NewsletterPreviewDto | null;
  onClose: () => void;
}

/** The email as a subscriber gets it, in a sandboxed frame: no scripts, no navigation. */
export function IssuePreviewDialog({ preview, onClose }: IssuePreviewDialogProps) {
  return (
    <Dialog onOpenChange={(open) => !open && onClose()} open={preview !== null}>
      {preview ? (
        <BoardDialogContent
          className={issuePreviewDialogNewsletterPage.content}
          description="Así lo verá un suscriptor en este idioma."
          title="Vista previa"
        >
          <p
            className={issuePreviewDialogNewsletterPage.subject}
            data-testid="issue-preview-subject"
          >
            {preview.subject}
          </p>
          <iframe
            className={issuePreviewDialogNewsletterPage.frame}
            data-testid="issue-preview-frame"
            sandbox=""
            srcDoc={preview.html}
            title="Vista previa del envío"
          />
        </BoardDialogContent>
      ) : null}
    </Dialog>
  );
}
