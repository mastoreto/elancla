import type { PlatformLookupDto } from "@ancla/contracts";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { formatDuration } from "../../../../utils/formatDuration";
import { formatPlatformDate } from "../../../../utils/formatPlatformDate";

const THUMBNAIL_WIDTH = 160;
const THUMBNAIL_HEIGHT = 90;

const videoPreviewSermonsPage = {
  container: cn("flex flex-col gap-2.5 rounded-[20px] bg-[var(--oro-50)] p-3.5"),
  body: cn("flex gap-3"),
  thumbnail: cn("h-[90px] w-40 shrink-0 rounded-xl bg-secondary object-cover"),
  text: cn("flex min-w-0 flex-1 flex-col gap-1"),
  title: cn("text-sm leading-snug font-bold"),
  meta: cn("text-xs text-[var(--tinta-apagada)]"),
  description: cn("line-clamp-2 text-[12.5px] text-[var(--tinta-suave)]"),
  linked: cn("rounded-xl bg-[var(--granada-50)] px-3 py-2 text-[13px] font-semibold text-primary"),
};

interface VideoPreviewProps {
  preview: PlatformLookupDto;
}

/** What the platform says about the pasted video; a video that is already loaded is flagged. */
export function VideoPreview({ preview }: VideoPreviewProps) {
  return (
    <div className={videoPreviewSermonsPage.container} data-testid="sermon-video-preview">
      <div className={videoPreviewSermonsPage.body}>
        {preview.thumbnailUrl ? (
          <Image
            alt=""
            className={videoPreviewSermonsPage.thumbnail}
            height={THUMBNAIL_HEIGHT}
            src={preview.thumbnailUrl}
            unoptimized={true}
            width={THUMBNAIL_WIDTH}
          />
        ) : null}
        <div className={videoPreviewSermonsPage.text}>
          <b className={videoPreviewSermonsPage.title}>{preview.title}</b>
          <span className={videoPreviewSermonsPage.meta}>
            {formatDuration(preview.durationSeconds)} · {formatPlatformDate(preview.publishedAt)}
          </span>
          <span className={videoPreviewSermonsPage.description}>{preview.description}</span>
        </div>
      </div>
      {preview.alreadyLinked ? (
        <p
          className={videoPreviewSermonsPage.linked}
          data-testid="sermon-already-linked"
          role="alert"
        >
          Este video ya está cargado en otro sermón. No se puede crear de nuevo.
        </p>
      ) : null}
    </div>
  );
}
