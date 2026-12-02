"use client";

import { MEDIA_PURPOSES, type MediaFileDto } from "@ancla/contracts";
import { FileText } from "lucide-react";
import { type ChangeEvent, type DragEvent, useRef, useState } from "react";
import { IconBubble } from "@/components/dashboard/board/icon-bubble";
import { MediaUploadError, type MediaUploadErrorKind, uploadMedia } from "@/lib/media";
import { cn } from "@/lib/utils";

const ACCEPTED_TYPES = MEDIA_PURPOSES.contentDocument.contentTypes.join(",");

const contentDocumentDropzoneDashboardPage = {
  container: cn("flex w-full flex-col gap-2"),
  label: cn("text-[13px] font-bold text-tinta-suave"),
  zone: cn(
    "relative flex h-[120px] w-full flex-col items-center justify-center gap-1.5 rounded-[26px] border-2 border-dashed border-oro bg-oro-50 px-4 text-center transition",
    "bg-[repeating-linear-gradient(135deg,rgba(42,21,26,0.035)_0_1px,transparent_1px_9px)] hover:bg-oro-100/40",
    "disabled:cursor-progress disabled:opacity-70",
  ),
  zoneError: cn("border-primary"),
  zoneDragging: cn("bg-oro-100/60"),
  bubble: cn("size-10"),
  icon: cn("size-[18px]"),
  title: cn("text-sm font-bold"),
  hint: cn("text-[12.5px] text-tinta-suave"),
  error: cn("text-xs font-semibold text-primary"),
  input: cn("sr-only"),
};

const UPLOAD_ERROR_MESSAGES = {
  unsupportedType: "Ese tipo de archivo no está permitido. Usa un PDF.",
  tooLarge: "El PDF es demasiado grande (máximo 20 MB).",
  forbidden: "Tu rol no permite subir archivos.",
  rejected: "El archivo no es un PDF válido. Prueba con otro.",
  uploadFailed: "No se pudo subir el archivo. Revisa tu conexión e inténtalo de nuevo.",
  unknown: "No se pudo procesar el archivo. Inténtalo de nuevo.",
} satisfies Record<MediaUploadErrorKind, string>;

function describeUploadError(error: unknown): string {
  const kind = error instanceof MediaUploadError ? error.kind : "unknown";
  return UPLOAD_ERROR_MESSAGES[kind];
}

const uploadContentDocument = (file: File): Promise<MediaFileDto> =>
  uploadMedia({ file, purpose: "contentDocument" });

interface ContentDocumentDropzoneProps {
  id: string;
  label: string;
  /** "Arrastra un PDF". */
  title: string;
  /** "PDF · máximo 20 MB". */
  hint: string;
  /** Receives the verified file once it is uploaded; the form keeps its id. */
  onUploaded: (file: MediaFileDto) => void;
  error?: string;
  /** Injected for tests and stories; uploads to the `contentDocument` purpose by default. */
  uploadFile?: (file: File) => Promise<MediaFileDto>;
}

/**
 * PDF slot for public attachments (sermon outlines). Like `ContentImageDropzone` it uploads for
 * real (quarantine, verification), but a document has nothing to preview: the form lists what was
 * uploaded.
 */
export function ContentDocumentDropzone({
  id,
  label,
  title,
  hint,
  onUploaded,
  error,
  uploadFile = uploadContentDocument,
}: ContentDocumentDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const message = uploadError ?? error;

  async function handleFile(file: File) {
    setUploading(true);
    setUploadError(null);
    try {
      onUploaded(await uploadFile(file));
    } catch (caught) {
      setUploadError(describeUploadError(caught));
    } finally {
      setUploading(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) void handleFile(file);
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Clearing lets the user pick the same file again after an error.
    event.target.value = "";
    if (file) void handleFile(file);
  }

  return (
    <div className={contentDocumentDropzoneDashboardPage.container}>
      <span className={contentDocumentDropzoneDashboardPage.label}>{label}</span>
      <button
        aria-busy={uploading}
        aria-describedby={message ? `${id}-error` : undefined}
        className={cn(
          contentDocumentDropzoneDashboardPage.zone,
          message && contentDocumentDropzoneDashboardPage.zoneError,
          dragging && contentDocumentDropzoneDashboardPage.zoneDragging,
        )}
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        onDragLeave={() => setDragging(false)}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDrop={handleDrop}
        type="button"
      >
        <IconBubble className={contentDocumentDropzoneDashboardPage.bubble} tone="gold">
          <FileText aria-hidden="true" className={contentDocumentDropzoneDashboardPage.icon} />
        </IconBubble>
        <b className={contentDocumentDropzoneDashboardPage.title}>
          {uploading ? "Subiendo…" : title}
        </b>
        <span className={contentDocumentDropzoneDashboardPage.hint}>{hint}</span>
      </button>
      <input
        accept={ACCEPTED_TYPES}
        className={contentDocumentDropzoneDashboardPage.input}
        data-testid={`${id}-input`}
        id={id}
        onChange={handleInputChange}
        ref={inputRef}
        type="file"
      />
      {message ? (
        <span
          className={contentDocumentDropzoneDashboardPage.error}
          id={`${id}-error`}
          role={uploadError ? "alert" : undefined}
        >
          {message}
        </span>
      ) : null}
    </div>
  );
}
