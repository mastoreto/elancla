"use client";

import type { MediaFileDto } from "@ancla/contracts";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { ContentImageDropzone } from "@/components/dashboard/content";
import { uploadMedia } from "@/lib/media";
import { cn } from "@/lib/utils";

const badgeFieldChallengesPage = {
  container: cn("flex flex-col gap-3"),
  current: cn("flex items-center gap-3 text-sm text-[var(--tinta-suave)]"),
  name: cn("flex-1 truncate"),
};

interface BadgeFieldProps {
  fileName: string;
  disabled: boolean;
  onChange: (patch: { badgeMediaId: string; badgeFileName: string }) => void;
}

/** The image of the edition's badge (D-62): what people earn when they finish the challenge. */
export function BadgeField({ fileName, disabled, onChange }: BadgeFieldProps) {
  async function upload(file: File): Promise<MediaFileDto> {
    const uploaded = await uploadMedia({ file, purpose: "contentImage" });
    onChange({ badgeMediaId: uploaded.id, badgeFileName: uploaded.originalName });
    return uploaded;
  }

  return (
    <div className={badgeFieldChallengesPage.container}>
      {fileName ? (
        <div className={badgeFieldChallengesPage.current}>
          <span className={badgeFieldChallengesPage.name}>{fileName}</span>
          {disabled ? null : (
            <BoardButton
              onClick={() => onChange({ badgeMediaId: "", badgeFileName: "" })}
              size="sm"
              variant="outline"
            >
              Quitar la insignia
            </BoardButton>
          )}
        </div>
      ) : null}
      {disabled ? null : (
        <ContentImageDropzone
          fileName=""
          hint="PNG o WebP cuadrado, con fondo transparente"
          id="challenge-edition-badge-image"
          label="Imagen de la insignia (opcional)"
          onFileNameChange={() => undefined}
          title={fileName ? "Arrastra una insignia nueva" : "Arrastra la insignia"}
          uploadFile={upload}
        />
      )}
    </div>
  );
}
