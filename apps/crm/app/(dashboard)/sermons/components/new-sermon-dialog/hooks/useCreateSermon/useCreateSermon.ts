"use client";

import type { CreateSermonBody } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { describeEditorialFailure } from "@/components/editorial/editorial-status-bar/utils";
import { sermonsApiClient } from "@/lib/api/sermonsApiClient";
import { getChurchRoutePath } from "@/lib/church";

const FALLBACK_MESSAGE = "No se pudo crear el sermón. Revisa tu conexión.";

interface UseCreateSermon {
  busy: boolean;
  create: (body: CreateSermonBody) => Promise<void>;
}

/** Creates the sermon from the pasted video and opens its editor; on failure nothing was created. */
export function useCreateSermon(): UseCreateSermon {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function create(body: CreateSermonBody): Promise<void> {
    setBusy(true);
    try {
      const response = await sermonsApiClient.content.sermons.$post({ json: body });
      if (!response.ok) {
        toast.error(await describeEditorialFailure(response));
        return;
      }
      const { id } = await response.json();
      router.push(getChurchRoutePath("sermons", id));
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, create };
}
