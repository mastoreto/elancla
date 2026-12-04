"use client";

import { sendNewsletterIssueResponse } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { newsletterApiClient } from "@/lib/api/newsletterApiClient";
import { getChurchRoutePath } from "@/lib/church";
import { describeSendResult } from "../../utils/issueSendResult";
import { useIssueRequest } from "../useIssueRequest";

interface UseIssueActions {
  busy: boolean;
  /** Mails the issue to the session's own email, in this language. */
  sendTest: (locale: string) => Promise<void>;
  /** Sends (or resumes) the issue with the `version` the editor read. */
  send: (version: number) => Promise<void>;
  /** Deletes the draft and goes back to the list. */
  remove: () => Promise<void>;
}

/** The one-shot actions of a saved issue: test send, send / resume and delete. */
export function useIssueActions(issueId: string): UseIssueActions {
  const router = useRouter();
  const { busy, run } = useIssueRequest();
  const issues = newsletterApiClient.content.newsletter.issues;

  async function sendTest(locale: string): Promise<void> {
    await run(
      () => issues[":id"].test.$post({ param: { id: issueId }, json: { locale } }),
      "Prueba enviada a tu correo",
    );
  }

  async function send(version: number): Promise<void> {
    const response = await run(() =>
      issues[":id"].send.$post({ param: { id: issueId }, json: { version } }),
    );
    if (!response) return;
    const outcome = describeSendResult(sendNewsletterIssueResponse.parse(await response.json()));
    if (outcome.tone === "success") toast.success(outcome.message);
    else toast.warning(outcome.message);
  }

  async function remove(): Promise<void> {
    const response = await run(
      () => issues[":id"].$delete({ param: { id: issueId } }),
      "Borrador eliminado",
    );
    if (response) router.push(getChurchRoutePath("newsletter"));
  }

  return { busy, sendTest, send, remove };
}
