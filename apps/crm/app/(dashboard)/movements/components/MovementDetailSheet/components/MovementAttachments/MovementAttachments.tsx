"use client";

import type { MovementDetailDto } from "@ancla/contracts";
import { Download, FileText } from "lucide-react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { useTreasuryRequest } from "@/hooks/useTreasuryRequest";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { cn } from "@/lib/utils";
import { MovementFileUploader } from "../../../MovementFileUploader";

const BYTES_PER_KILOBYTE = 1024;
const BYTES_PER_MEGABYTE = BYTES_PER_KILOBYTE * BYTES_PER_KILOBYTE;

const movementAttachmentsMovementsPage = {
  container: cn("flex flex-col gap-3"),
  empty: cn("text-[13.5px] text-[var(--tinta-apagada)]"),
  list: cn("flex flex-col gap-2"),
  file: cn("flex items-center gap-3 rounded-2xl bg-secondary px-3.5 py-2.5"),
  icon: cn("size-4 shrink-0 text-[var(--tinta-apagada)]"),
  text: cn("flex min-w-0 flex-1 flex-col"),
  name: cn("truncate text-[13.5px] font-bold"),
  size: cn("text-[12px] text-[var(--tinta-apagada)]"),
  downloadIcon: cn("size-4"),
};

function formatFileSize(bytes: number): string {
  if (bytes >= BYTES_PER_MEGABYTE) return `${(bytes / BYTES_PER_MEGABYTE).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / BYTES_PER_KILOBYTE))} KB`;
}

interface MovementAttachmentsProps {
  detail: MovementDetailDto;
  /** Whether the role may add files and the entry still takes them. */
  canAttach: boolean;
  /** Whether the role may open the files (the media module asks for `vouchers:view`). */
  canDownload: boolean;
}

/** The private vouchers of an entry: opened through short-lived links, added by who uploaded them. */
export function MovementAttachments({ detail, canAttach, canDownload }: MovementAttachmentsProps) {
  const { busy, run } = useTreasuryRequest();

  async function download(attachmentId: string): Promise<void> {
    const response = await run(
      () =>
        treasuryApiClient.treasury.movements[":id"].attachments[":attachmentId"].download.$get({
          param: { id: detail.id, attachmentId },
        }),
      null,
    );
    if (!response) return;
    const { url } = (await response.json()) as { url: string };
    const opened = window.open(url, "_blank", "noopener,noreferrer");
    if (!opened) toast.error("El navegador bloqueó la descarga. Permite las ventanas emergentes.");
  }

  const attach = async (mediaFileId: string): Promise<void> => {
    await run(
      () =>
        treasuryApiClient.treasury.movements[":id"].attachments.$post({
          param: { id: detail.id },
          json: { mediaFileId },
        }),
      "Archivo adjuntado",
    );
  };

  return (
    <div className={movementAttachmentsMovementsPage.container} data-testid="movement-attachments">
      {detail.attachments.length === 0 ? (
        <p className={movementAttachmentsMovementsPage.empty}>Sin archivos adjuntos.</p>
      ) : (
        <ul className={movementAttachmentsMovementsPage.list}>
          {detail.attachments.map((attachment) => (
            <li className={movementAttachmentsMovementsPage.file} key={attachment.id}>
              <FileText aria-hidden="true" className={movementAttachmentsMovementsPage.icon} />
              <span className={movementAttachmentsMovementsPage.text}>
                <span className={movementAttachmentsMovementsPage.name}>{attachment.fileName}</span>
                <span className={movementAttachmentsMovementsPage.size}>
                  {formatFileSize(attachment.size)}
                </span>
              </span>
              {canDownload ? (
                <BoardButton
                  aria-label={`Descargar ${attachment.fileName}`}
                  disabled={busy}
                  onClick={() => void download(attachment.id)}
                  size="sm"
                  variant="outline"
                >
                  <Download
                    aria-hidden="true"
                    className={movementAttachmentsMovementsPage.downloadIcon}
                  />
                  Descargar
                </BoardButton>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      {canAttach ? (
        <div>
          <MovementFileUploader disabled={busy} onUploaded={(file) => attach(file.id)} />
        </div>
      ) : null}
    </div>
  );
}
