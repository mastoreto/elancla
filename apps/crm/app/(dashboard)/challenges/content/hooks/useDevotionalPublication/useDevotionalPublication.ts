"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { describeEditorialFailure } from "@/components/editorial/editorial-status-bar";
import { apiClient } from "@/lib/api/apiClient";

const FALLBACK_MESSAGE = "No se pudo completar la acción. Revisa tu conexión.";

interface UseDevotionalPublication {
  busy: boolean;
  pause: () => void;
  resume: () => void;
}

/** Pause and resume from the list; each refreshes the list on success. */
export function useDevotionalPublication(devotionalId: string): UseDevotionalPublication {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const param = { type: "challenge-devotional", entityId: devotionalId } as const;
  const entity = apiClient.editorial[":type"][":entityId"];

  async function run(request: () => Promise<Response>, success: string): Promise<void> {
    setBusy(true);
    try {
      const response = await request();
      if (!response.ok) {
        toast.error(await describeEditorialFailure(response));
        return;
      }
      toast.success(success);
      router.refresh();
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return {
    busy,
    pause: () => void run(() => entity.pause.$post({ param }), "Devocional pausado"),
    // Resuming has no route of its own: publishing with nothing in progress resumes.
    resume: () => void run(() => entity.publish.$post({ param }), "Devocional reanudado"),
  };
}
