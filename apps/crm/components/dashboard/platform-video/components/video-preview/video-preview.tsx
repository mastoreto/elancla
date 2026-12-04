import type { PlatformLookupDto } from "@ancla/contracts";
import Image from "next/image";
import { formatDuration } from "@/lib/formatDuration";
import { formatPlatformDate } from "@/lib/formatPlatformDate";
import { cn } from "@/lib/utils";

const THUMBNAIL_WIDTH = 160;
const THUMBNAIL_HEIGHT = 90;

const videoPreviewDashboardPage = {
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
  /** Prefix of the `data-testid`s (`sermon`, `episode`). */
  testIdPrefix: string;
  /** What to tell when the video already belongs to another sermon or episode. */
  alreadyLinkedMessage: string;
}

/** What the platform says about the pasted video; a video that is already loaded is flagged. */
export function VideoPreview({ preview, testIdPrefix, alreadyLinkedMessage }: VideoPreviewProps) {
  return (
    <div
      className={videoPreviewDashboardPage.container}
      data-testid={`${testIdPrefix}-video-preview`}
    >
      <div className={videoPreviewDashboardPage.body}>
        {preview.thumbnailUrl ? (
          <Image
            alt=""
            className={videoPreviewDashboardPage.thumbnail}
            height={THUMBNAIL_HEIGHT}
            src={preview.thumbnailUrl}
            unoptimized={true}
            width={THUMBNAIL_WIDTH}
          />
        ) : null}
        <div className={videoPreviewDashboardPage.text}>
          <b className={videoPreviewDashboardPage.title}>{preview.title}</b>
          <span className={videoPreviewDashboardPage.meta}>
            {formatDuration(preview.durationSeconds)} · {formatPlatformDate(preview.publishedAt)}
          </span>
          <span className={videoPreviewDashboardPage.description}>{preview.description}</span>
        </div>
      </div>
      {preview.alreadyLinked ? (
        <p
          className={videoPreviewDashboardPage.linked}
          data-testid={`${testIdPrefix}-already-linked`}
          role="alert"
        >
          {alreadyLinkedMessage}
        </p>
      ) : null}
    </div>
  );
}
