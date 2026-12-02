"use client";

import { SERMON_ATTACHMENTS_MAX_COUNT } from "@ancla/contracts";
import { FileText, X } from "lucide-react";
import { ContentDocumentDropzone } from "@/components/dashboard/content";
import { cn } from "@/lib/utils";
import type { AttachmentValues } from "../../types";

const sermonAttachmentsFieldSermonsPage = {
  container: cn("flex flex-col gap-3"),
  legend: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  list: cn("flex flex-col gap-1.5"),
  item: cn("flex items-center gap-2.5 rounded-full bg-secondary py-1.5 pr-2 pl-3.5 text-[13px]"),
  name: cn("min-w-0 flex-1 truncate font-semibold"),
  remove: cn("inline-flex size-6 items-center justify-center rounded-full hover:bg-black/10"),
  icon: cn("size-4 shrink-0"),
  hint: cn("text-xs text-[var(--tinta-apagada)]"),
  error: cn("text-xs font-semibold text-primary"),
};

interface SermonAttachmentsFieldProps {
  attachments: readonly AttachmentValues[];
  error?: string;
  disabled: boolean;
  onChange: (attachments: AttachmentValues[]) => void;
}

/** Up to three public PDFs (outlines, study guides) shown next to the sermon. */
export function SermonAttachmentsField({
  attachments,
  error,
  disabled,
  onChange,
}: SermonAttachmentsFieldProps) {
  const full = attachments.length >= SERMON_ATTACHMENTS_MAX_COUNT;
  return (
    <div className={sermonAttachmentsFieldSermonsPage.container} data-testid="sermon-attachments">
      <span className={sermonAttachmentsFieldSermonsPage.legend}>Archivos adjuntos (PDF)</span>
      <div className={sermonAttachmentsFieldSermonsPage.list}>
        {attachments.map((attachment, index) => (
          <div
            className={sermonAttachmentsFieldSermonsPage.item}
            data-testid="sermon-attachment"
            key={attachment.mediaId}
          >
            <FileText aria-hidden="true" className={sermonAttachmentsFieldSermonsPage.icon} />
            <span className={sermonAttachmentsFieldSermonsPage.name}>{attachment.name}</span>
            {disabled ? null : (
              <button
                aria-label={`Quitar el adjunto ${index + 1}`}
                className={sermonAttachmentsFieldSermonsPage.remove}
                onClick={() => onChange(attachments.filter((_, at) => at !== index))}
                type="button"
              >
                <X aria-hidden="true" className={sermonAttachmentsFieldSermonsPage.icon} />
              </button>
            )}
          </div>
        ))}
      </div>
      {disabled || full ? null : (
        <ContentDocumentDropzone
          hint="PDF · máximo 20 MB"
          id="sermon-attachment-upload"
          label="Agregar un PDF"
          onUploaded={(file) =>
            onChange([...attachments, { mediaId: file.id, name: file.originalName }])
          }
          title="Arrastra un PDF"
        />
      )}
      <span className={sermonAttachmentsFieldSermonsPage.hint}>
        Hasta {SERMON_ATTACHMENTS_MAX_COUNT} archivos. Son públicos.
      </span>
      {error ? <span className={sermonAttachmentsFieldSermonsPage.error}>{error}</span> : null}
    </div>
  );
}
