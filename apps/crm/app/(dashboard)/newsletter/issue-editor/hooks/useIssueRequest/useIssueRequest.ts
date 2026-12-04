"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { describeNewsletterFailure } from "../../../lib/describeNewsletterFailure";

const FALLBACK_MESSAGE = "No se pudo completar la acción. Revisa tu conexión.";

interface UseIssueRequest {
  busy: boolean;
  /**
   * Runs the request; toasts the failure, or `successMessage` (when given) and refreshes the
   * server data. Resolves to the response when it worked, `null` when it did not.
   */
  run: (request: () => Promise<Response>, successMessage?: string) => Promise<Response | null>;
}

/** The network side of the issue screens: busy flag, toasts and the refresh of the server data. */
export function useIssueRequest(): UseIssueRequest {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function run(
    request: () => Promise<Response>,
    successMessage?: string,
  ): Promise<Response | null> {
    setBusy(true);
    try {
      const response = await request();
      if (!response.ok) {
        toast.error(await describeNewsletterFailure(response));
        return null;
      }
      if (successMessage) toast.success(successMessage);
      router.refresh();
      return response;
    } catch {
      toast.error(FALLBACK_MESSAGE);
      return null;
    } finally {
      setBusy(false);
    }
  }

  return { busy, run };
}
