"use client";

import type { CreateChallengeDevotionalBody } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { challengesApiClient } from "@/lib/api/challengesApiClient";
import { getChurchRoutePath } from "@/lib/church";
import { describeChallengeFailure } from "../../../lib/describeChallengeFailure";

const FALLBACK_MESSAGE = "No se pudo crear el devocional. Revisa tu conexión.";

interface UseCreateDevotional {
  busy: boolean;
  create: (body: CreateChallengeDevotionalBody) => Promise<void>;
}

/** Creates the devotional, article or quiz (a draft with its title) and opens its editor. */
export function useCreateDevotional(): UseCreateDevotional {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function create(body: CreateChallengeDevotionalBody): Promise<void> {
    setBusy(true);
    try {
      const response = await challengesApiClient.challenges.devotionals.$post({ json: body });
      if (!response.ok) {
        toast.error(await describeChallengeFailure(response));
        return;
      }
      const { id } = await response.json();
      router.push(getChurchRoutePath("challenges", "content", id));
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, create };
}
