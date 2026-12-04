"use client";

import { type NewsletterPreviewDto, newsletterPreviewDto } from "@ancla/contracts";
import { useState } from "react";
import { newsletterApiClient } from "@/lib/api/newsletterApiClient";
import { useIssueRequest } from "../useIssueRequest";

interface UsePreviewIssue {
  busy: boolean;
  /** The rendered email while the preview is open. */
  preview: NewsletterPreviewDto | null;
  open: (locale: string) => Promise<void>;
  close: () => void;
}

/** Loads the rendered email of one language of a saved issue for the preview dialog. */
export function usePreviewIssue(issueId: string): UsePreviewIssue {
  const { busy, run } = useIssueRequest();
  const [preview, setPreview] = useState<NewsletterPreviewDto | null>(null);

  async function open(locale: string): Promise<void> {
    const response = await run(() =>
      newsletterApiClient.content.newsletter.issues[":id"].preview.$get({
        param: { id: issueId },
        query: { locale },
      }),
    );
    if (response) setPreview(newsletterPreviewDto.parse(await response.json()));
  }

  return { busy, preview, open, close: () => setPreview(null) };
}
