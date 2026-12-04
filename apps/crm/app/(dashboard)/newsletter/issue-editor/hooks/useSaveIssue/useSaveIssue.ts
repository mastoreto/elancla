"use client";

import { type NewsletterIssueDto, newsletterIssueDto } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { newsletterApiClient } from "@/lib/api/newsletterApiClient";
import { getChurchRoutePath } from "@/lib/church";
import type { IssueFormValues } from "../../types";
import { toUpdateIssueBody, toUpsertIssueBody } from "../../utils/issueFormValues";
import { useIssueRequest } from "../useIssueRequest";

interface UseSaveIssue {
  busy: boolean;
  /** Creates the draft (and opens it) or replaces it with the `version` read. */
  save: (values: IssueFormValues) => Promise<void>;
}

/** Saves the issue form: POST for a new issue, PATCH with the optimistic `version` otherwise. */
export function useSaveIssue(
  issue: NewsletterIssueDto | null,
  defaultLocale: string,
): UseSaveIssue {
  const router = useRouter();
  const { busy, run } = useIssueRequest();

  async function save(values: IssueFormValues): Promise<void> {
    const response = await run(
      () =>
        issue
          ? newsletterApiClient.content.newsletter.issues[":id"].$patch({
              param: { id: issue.id },
              json: toUpdateIssueBody(values, defaultLocale, issue.version),
            })
          : newsletterApiClient.content.newsletter.issues.$post({
              json: toUpsertIssueBody(values, defaultLocale),
            }),
      issue ? "Borrador guardado" : "Borrador creado",
    );
    if (!response || issue) return;
    const created = newsletterIssueDto.parse(await response.json());
    router.push(getChurchRoutePath("newsletter", created.id));
  }

  return { busy, save };
}
