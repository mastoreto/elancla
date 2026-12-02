"use client";

import type { PlatformLinkDto } from "@ancla/contracts";
import { useState } from "react";
import { toast } from "sonner";
import { describeEditorialFailure } from "@/components/editorial/editorial-status-bar/utils";
import { sermonsApiClient } from "@/lib/api/sermonsApiClient";

const FALLBACK_MESSAGE = "No se pudo actualizar. Revisa tu conexión.";

interface UseRefreshSermonPlatform {
  busy: boolean;
  /** Reads the video again; resolves to the new platform data, or `null` when it failed. */
  refresh: () => Promise<PlatformLinkDto | null>;
}

/** "Actualizar datos": the sermon's text is never touched, only what the platform says. */
export function useRefreshSermonPlatform(sermonId: string): UseRefreshSermonPlatform {
  const [busy, setBusy] = useState(false);

  async function refresh(): Promise<PlatformLinkDto | null> {
    setBusy(true);
    try {
      const response = await sermonsApiClient.content.sermons[":id"].platform.refresh.$post({
        param: { id: sermonId },
      });
      if (!response.ok) {
        toast.error(await describeEditorialFailure(response));
        return null;
      }
      toast.success("Datos de YouTube actualizados");
      return await response.json();
    } catch {
      toast.error(FALLBACK_MESSAGE);
      return null;
    } finally {
      setBusy(false);
    }
  }

  return { busy, refresh };
}
