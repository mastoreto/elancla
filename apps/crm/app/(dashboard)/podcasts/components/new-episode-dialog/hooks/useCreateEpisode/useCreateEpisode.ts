"use client";

import type { CreateEpisodeBody } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { podcastsApiClient } from "@/lib/api/podcastsApiClient";
import { getChurchRoutePath } from "@/lib/church";
import { describePodcastFailure } from "../../../../lib/describePodcastFailure";

const FALLBACK_MESSAGE = "No se pudo crear el episodio. Revisa tu conexión.";

interface UseCreateEpisode {
  busy: boolean;
  create: (body: CreateEpisodeBody) => Promise<void>;
}

/** Creates the episode (from the pasted video, if any) and opens its editor; on failure nothing was created. */
export function useCreateEpisode(): UseCreateEpisode {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function create(body: CreateEpisodeBody): Promise<void> {
    setBusy(true);
    try {
      const response = await podcastsApiClient.content.podcasts.episodes.$post({ json: body });
      if (!response.ok) {
        toast.error(await describePodcastFailure(response));
        return;
      }
      const { id } = await response.json();
      router.push(getChurchRoutePath("podcasts", "episodes", id));
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, create };
}
