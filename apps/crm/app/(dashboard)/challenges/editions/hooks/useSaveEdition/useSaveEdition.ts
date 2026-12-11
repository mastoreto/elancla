"use client";

import type { CreateChallengeEditionBody } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengesApiClient } from "@/lib/api/challengesApiClient";
import { getChurchRoutePath } from "@/lib/church";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";
import { type ChallengeTab, challengeTabQuery } from "../../../utils/challengeTab";

const FALLBACK_MESSAGE = "No se pudo guardar la edición. Revisa tu conexión.";

interface UseSaveEdition {
  busy: boolean;
  /** Creates the edition (no `id`) or replaces it at `version`. */
  save: (
    body: CreateChallengeEditionBody,
    existing?: { id: string; version: number },
  ) => Promise<void>;
}

/** Saves the edition and goes to the challenge with it selected, on `returnTab`. */
export function useSaveEdition(returnTab: ChallengeTab = "lecturas"): UseSaveEdition {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function save(
    body: CreateChallengeEditionBody,
    existing?: { id: string; version: number },
  ): Promise<void> {
    setBusy(true);
    try {
      const response = existing
        ? await challengesApiClient.challenges.editions[":id"].$put({
            param: { id: existing.id },
            json: { ...body, version: existing.version },
          })
        : await challengesApiClient.challenges.editions.$post({ json: body });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      const edition = await response.json();
      toast.success("Edición guardada");
      router.push(`${getChurchRoutePath("challenges")}${challengeTabQuery(edition.id, returnTab)}`);
      router.refresh();
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, save };
}
