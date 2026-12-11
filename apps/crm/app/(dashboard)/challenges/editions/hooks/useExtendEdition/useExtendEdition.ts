"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengesApiClient } from "@/lib/api/challengesApiClient";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

const FALLBACK_MESSAGE = "No se pudo extender la edición. Revisa tu conexión.";

interface UseExtendEdition {
  busy: boolean;
  /** Moves the end of the edition to `endsOn`; resolves to whether it was saved. */
  extend: (edition: { id: string; version: number }, endsOn: string) => Promise<boolean>;
}

/** The network side of "Extender": a later end date, checked against the edition's version. */
export function useExtendEdition(): UseExtendEdition {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function extend(
    edition: { id: string; version: number },
    endsOn: string,
  ): Promise<boolean> {
    setBusy(true);
    try {
      const response = await challengesApiClient.challenges.editions[":id"].extend.$post({
        param: { id: edition.id },
        json: { endsOn, version: edition.version },
      });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return false;
      }
      toast.success("Edición extendida");
      router.refresh();
      return true;
    } catch {
      toast.error(FALLBACK_MESSAGE);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, extend };
}
