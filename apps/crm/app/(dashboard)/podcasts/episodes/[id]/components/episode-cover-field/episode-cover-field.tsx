"use client";

import type { MediaFileDto } from "@ancla/contracts";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { ContentImageDropzone } from "@/components/dashboard/content";
import { uploadMedia } from "@/lib/media";
import { cn } from "@/lib/utils";

const episodeCoverFieldPodcastsPage = {
  container: cn("flex flex-col gap-3"),
  legend: cn("text-[13px] font-bold text-[var(--tinta-suave)]"),
  hint: cn("text-xs text-[var(--tinta-apagada)]"),
  error: cn("text-xs font-semibold text-primary"),
};

interface EpisodeCoverFieldProps {
  coverMediaId: string;
  error?: string;
  disabled: boolean;
  onChange: (coverMediaId: string) => void;
}

/** An own cover that replaces the thumbnail YouTube gives the video. */
export function EpisodeCoverField({
  coverMediaId,
  error,
  disabled,
  onChange,
}: EpisodeCoverFieldProps) {
  // The dropzone only reports a file name; this wrapper keeps the verified file so the form can
  // send its id.
  async function uploadCover(file: File): Promise<MediaFileDto> {
    const uploaded = await uploadMedia({ file, purpose: "contentImage" });
    onChange(uploaded.id);
    return uploaded;
  }

  return (
    <div className={episodeCoverFieldPodcastsPage.container} data-testid="episode-cover">
      <span className={episodeCoverFieldPodcastsPage.legend}>Portada propia (opcional)</span>
      {disabled ? null : (
        <ContentImageDropzone
          fileName={coverMediaId ? "Portada propia cargada" : ""}
          hint="JPG, PNG, WebP o AVIF"
          id="episode-cover-photo"
          label="Foto de portada"
          onFileNameChange={() => undefined}
          title="Arrastra la portada"
          uploadFile={uploadCover}
        />
      )}
      <span className={episodeCoverFieldPodcastsPage.hint}>
        Sin portada propia se usa la miniatura del video de YouTube.
      </span>
      {coverMediaId && !disabled ? (
        <BoardButton
          data-testid="episode-cover-remove"
          onClick={() => onChange("")}
          size="sm"
          variant="outline"
        >
          Quitar la portada propia
        </BoardButton>
      ) : null}
      {error ? <span className={episodeCoverFieldPodcastsPage.error}>{error}</span> : null}
    </div>
  );
}
