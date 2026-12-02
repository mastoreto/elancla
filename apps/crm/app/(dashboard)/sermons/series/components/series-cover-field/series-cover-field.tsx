"use client";

import type { MediaFileDto } from "@ancla/contracts";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { ContentImageDropzone } from "@/components/dashboard/content";
import { uploadMedia } from "@/lib/media";
import { cn } from "@/lib/utils";

const seriesCoverFieldSermonsPage = {
  container: cn("flex flex-col gap-3"),
  legend: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  current: cn("flex items-center gap-3 text-sm text-[var(--tinta-suave)]"),
  name: cn("flex-1 truncate"),
};

interface SeriesCoverFieldProps {
  cover: MediaFileDto | null;
  disabled: boolean;
  onChange: (cover: MediaFileDto | null) => void;
}

/** The cover of the series: the current file with a remove button, plus the dropzone for a new one. */
export function SeriesCoverField({ cover, disabled, onChange }: SeriesCoverFieldProps) {
  // The dropzone only reports a file name; this wrapper keeps the verified file so the form can
  // send its id.
  async function uploadCover(file: File): Promise<MediaFileDto> {
    const uploaded = await uploadMedia({ file, purpose: "contentImage" });
    onChange(uploaded);
    return uploaded;
  }

  return (
    <div className={seriesCoverFieldSermonsPage.container} data-testid="series-cover">
      <span className={seriesCoverFieldSermonsPage.legend}>Portada (opcional)</span>
      {cover ? (
        <div className={seriesCoverFieldSermonsPage.current}>
          <span className={seriesCoverFieldSermonsPage.name}>{cover.originalName}</span>
          {disabled ? null : (
            <BoardButton
              data-testid="series-cover-remove"
              onClick={() => onChange(null)}
              size="sm"
              variant="outline"
            >
              Quitar la portada
            </BoardButton>
          )}
        </div>
      ) : null}
      {disabled ? null : (
        <ContentImageDropzone
          fileName=""
          hint="JPG, PNG, WebP o AVIF"
          id="series-cover-photo"
          label="Foto de portada"
          onFileNameChange={() => undefined}
          title={cover ? "Arrastra una portada nueva" : "Arrastra la portada"}
          uploadFile={uploadCover}
        />
      )}
    </div>
  );
}
