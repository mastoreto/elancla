"use client";

import { type MediaFileDto, mediaPurposeOf } from "@ancla/contracts";
import { Paperclip } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { MediaUploadError, uploadMedia } from "@/lib/media";
import { cn } from "@/lib/utils";

const ACCEPTED_TYPES = mediaPurposeOf("voucherDocument").contentTypes.join(",");

const UPLOAD_MESSAGES = {
  unsupportedType: "Ese tipo de archivo no se admite. Usa PDF o una imagen.",
  tooLarge: "El archivo es demasiado grande.",
  forbidden: "Tu rol no permite subir comprobantes.",
  rejected: "El contenido del archivo no coincide con su tipo.",
  uploadFailed: "No se pudo subir el archivo. Revisa tu conexión.",
  unknown: "No se pudo subir el archivo.",
} as const;

const movementFileUploaderMovementsPage = {
  input: cn("sr-only"),
  icon: cn("size-4"),
};

interface MovementFileUploaderProps {
  label?: string;
  disabled?: boolean;
  /** Called once per file that finished uploading and was verified. */
  onUploaded: (file: MediaFileDto) => Promise<void> | void;
}

/** Uploads private vouchers (PDF or image) to the media module, one request flow per file. */
export function MovementFileUploader({
  label = "Adjuntar comprobante",
  disabled = false,
  onUploaded,
}: MovementFileUploaderProps) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  async function upload(files: FileList): Promise<void> {
    setUploading(true);
    try {
      for (const file of files) {
        try {
          await onUploaded(await uploadMedia({ file, purpose: "voucherDocument" }));
        } catch (error) {
          const kind = error instanceof MediaUploadError ? error.kind : "unknown";
          toast.error(`${file.name}: ${UPLOAD_MESSAGES[kind]}`);
        }
      }
    } finally {
      setUploading(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <>
      <input
        accept={ACCEPTED_TYPES}
        aria-label={label}
        className={movementFileUploaderMovementsPage.input}
        multiple={true}
        onChange={(event) => {
          if (event.target.files?.length) void upload(event.target.files);
        }}
        ref={input}
        tabIndex={-1}
        type="file"
      />
      <BoardButton
        disabled={disabled || uploading}
        onClick={() => input.current?.click()}
        size="sm"
        variant="outline"
      >
        <Paperclip aria-hidden="true" className={movementFileUploaderMovementsPage.icon} />
        {uploading ? "Subiendo…" : label}
      </BoardButton>
    </>
  );
}
