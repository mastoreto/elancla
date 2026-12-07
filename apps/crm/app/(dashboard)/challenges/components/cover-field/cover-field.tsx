"use client";

import { CHALLENGE_COVER_ALT_MAX_LENGTH, type MediaFileDto } from "@ancla/contracts";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardInput } from "@/components/dashboard/board/board-form";
import { ContentImageDropzone } from "@/components/dashboard/content";
import { uploadMedia } from "@/lib/media";
import { cn } from "@/lib/utils";

const coverFieldChallengesPage = {
  container: cn("flex flex-col gap-3"),
  current: cn("flex items-center gap-3 text-sm text-[var(--tinta-suave)]"),
  name: cn("flex-1 truncate"),
};

interface CoverFieldProps {
  /** Prefix of the input ids; unique per page. */
  id: string;
  coverName: string;
  coverAlt: string;
  disabled: boolean;
  onChange: (patch: { coverMediaId?: string; coverName?: string; coverAlt?: string }) => void;
}

/** An optional photo (the site shows its summer default without one) and its description. */
export function CoverField({ id, coverName, coverAlt, disabled, onChange }: CoverFieldProps) {
  async function upload(file: File): Promise<MediaFileDto> {
    const uploaded = await uploadMedia({ file, purpose: "contentImage" });
    onChange({ coverMediaId: uploaded.id, coverName: uploaded.originalName });
    return uploaded;
  }

  return (
    <div className={coverFieldChallengesPage.container}>
      {coverName ? (
        <div className={coverFieldChallengesPage.current}>
          <span className={coverFieldChallengesPage.name}>{coverName}</span>
          {disabled ? null : (
            <BoardButton
              onClick={() => onChange({ coverMediaId: "", coverName: "", coverAlt: "" })}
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
          id={`${id}-photo`}
          label="Foto de portada (opcional)"
          onFileNameChange={() => undefined}
          title={coverName ? "Arrastra una portada nueva" : "Arrastra la portada"}
          uploadFile={upload}
        />
      )}
      {coverName ? (
        <BoardInput
          disabled={disabled}
          hint="Qué se ve en la foto, para quien no puede verla."
          id={`${id}-alt`}
          label="Descripción de la foto"
          maxLength={CHALLENGE_COVER_ALT_MAX_LENGTH}
          onChange={(event) => onChange({ coverAlt: event.target.value })}
          value={coverAlt}
        />
      ) : null}
    </div>
  );
}
