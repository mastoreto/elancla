"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { describeEditorialFailure } from "@/components/editorial/editorial-status-bar/utils";
import { sermonsApiClient } from "@/lib/api/sermonsApiClient";
import { getChurchRoutePath } from "@/lib/church";

const FALLBACK_MESSAGE = "No se pudo eliminar el sermón. Revisa tu conexión.";

interface UseDeleteSermon {
  busy: boolean;
  remove: () => Promise<void>;
}

/** Deletes a sermon that is not on the site (a live one answers 409 `sermon_live`). */
export function useDeleteSermon(sermonId: string): UseDeleteSermon {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove(): Promise<void> {
    setBusy(true);
    try {
      const response = await sermonsApiClient.content.sermons[":id"].$delete({
        param: { id: sermonId },
      });
      if (!response.ok) {
        toast.error(await describeEditorialFailure(response));
        return;
      }
      toast.success("Sermón eliminado");
      router.push(getChurchRoutePath("sermons"));
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, remove };
}
