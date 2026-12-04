import type { EditorialInboxDto } from "@ancla/contracts";
import { cache } from "react";
import { createServerApiClient } from "@/lib/api/createServerApiClient";

/**
 * What waits for the user in the editorial workflow, asked once per request (header bell and
 * summary card). It is optional on screen, so any failure gives `null`.
 */
export const loadEditorialInbox = cache(async (): Promise<EditorialInboxDto | null> => {
  try {
    const response = await (await createServerApiClient()).editorial.inbox.$get();
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
});
