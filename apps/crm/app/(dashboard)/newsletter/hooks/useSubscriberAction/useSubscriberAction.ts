"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { newsletterApiClient } from "@/lib/api/newsletterApiClient";
import { describeNewsletterFailure } from "../../lib/describeNewsletterFailure";

const FALLBACK_MESSAGE = "No se pudo completar la acción. Revisa tu conexión.";

interface UseSubscriberAction {
  busy: boolean;
  unsubscribe: (subscriberId: string) => Promise<boolean>;
  erase: (subscriberId: string) => Promise<boolean>;
}

/** The writes of a subscriber row: busy flag, toasts and the refresh of the server data. */
export function useSubscriberAction(): UseSubscriberAction {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function run(request: () => Promise<Response>, successMessage: string): Promise<boolean> {
    setBusy(true);
    try {
      const response = await request();
      if (!response.ok) {
        toast.error(await describeNewsletterFailure(response));
        return false;
      }
      toast.success(successMessage);
      router.refresh();
      return true;
    } catch {
      toast.error(FALLBACK_MESSAGE);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    unsubscribe: (subscriberId) =>
      run(
        () =>
          newsletterApiClient.content.newsletter.subscribers[":id"].unsubscribe.$post({
            param: { id: subscriberId },
          }),
        "Suscriptor dado de baja.",
      ),
    erase: (subscriberId) =>
      run(
        () =>
          newsletterApiClient.content.newsletter.subscribers[":id"].$delete({
            param: { id: subscriberId },
          }),
        "Suscriptor eliminado.",
      ),
  };
}
