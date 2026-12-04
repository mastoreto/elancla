import { ImageIcon } from "lucide-react";
import { BoardButton } from "@/components/dashboard/board/board-button";
import { BoardFormCard } from "@/components/dashboard/board/board-form";
import { cn } from "@/lib/utils";
import type { AnnouncementTranslationValues } from "../../types";

const announcementPreviewAnnouncementsPage = {
  stage: cn("flex justify-center rounded-[24px] bg-secondary px-4 py-8"),
  dialog: cn(
    "flex w-full max-w-[420px] flex-col gap-3.5 overflow-hidden rounded-[28px] bg-card pb-6 shadow-(--sombra)",
  ),
  image: cn(
    "flex h-40 items-center justify-center gap-2 bg-[var(--oro-50)] text-[13px] font-bold text-[var(--oro-texto)]",
  ),
  imageIcon: cn("size-5"),
  content: cn("flex flex-col gap-2.5 px-6 pt-2"),
  title: cn("font-display text-[22px] leading-tight font-medium tracking-tight text-balance"),
  body: cn("text-[14.5px] leading-normal whitespace-pre-line text-[var(--tinta-suave)]"),
  placeholder: cn("text-[var(--tinta-apagada)]"),
  actions: cn("mt-1 flex flex-wrap items-center gap-2.5"),
};

interface AnnouncementPreviewProps {
  /** The language being edited. */
  values: AnnouncementTranslationValues;
  /** Whether the announcement has an image (the file itself is not read back here). */
  hasImage: boolean;
  /** Whether there is a link, so the button shows. */
  hasLink: boolean;
}

/** A sketch of the modal the site shows, made with the CRM's own components, not the web's CSS. */
export function AnnouncementPreview({ values, hasImage, hasLink }: AnnouncementPreviewProps) {
  const buttonLabel = values.buttonLabel.trim();
  return (
    <BoardFormCard
      subtitle="Así se ve el aviso en el idioma que estás editando (una aproximación)."
      title="Vista previa"
    >
      <div
        className={announcementPreviewAnnouncementsPage.stage}
        data-testid="announcement-preview"
      >
        <div className={announcementPreviewAnnouncementsPage.dialog}>
          {hasImage ? (
            <div className={announcementPreviewAnnouncementsPage.image}>
              <ImageIcon
                aria-hidden="true"
                className={announcementPreviewAnnouncementsPage.imageIcon}
              />
              Imagen del aviso
            </div>
          ) : null}
          <div className={announcementPreviewAnnouncementsPage.content}>
            <p className={announcementPreviewAnnouncementsPage.title}>
              {values.title.trim() || (
                <span className={announcementPreviewAnnouncementsPage.placeholder}>
                  Título del aviso
                </span>
              )}
            </p>
            {values.body.trim() ? (
              <p className={announcementPreviewAnnouncementsPage.body}>{values.body.trim()}</p>
            ) : null}
            {/* The preview is a picture: its buttons must not take focus or be pressed. */}
            <div
              aria-hidden="true"
              className={announcementPreviewAnnouncementsPage.actions}
              inert={true}
            >
              {hasLink && buttonLabel ? (
                <BoardButton variant="primary">{buttonLabel}</BoardButton>
              ) : null}
              <BoardButton variant="ghost">Cerrar</BoardButton>
            </div>
          </div>
        </div>
      </div>
    </BoardFormCard>
  );
}
