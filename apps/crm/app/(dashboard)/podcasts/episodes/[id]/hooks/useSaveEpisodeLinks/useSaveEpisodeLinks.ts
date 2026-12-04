"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { podcastsApiClient } from "@/lib/api/podcastsApiClient";
import { describePodcastFailure } from "../../../../lib/describePodcastFailure";
import type { EpisodeLinksValues } from "../../types";
import { toEpisodeLinksBody } from "../../utils/episodeLinksValues";

const FALLBACK_MESSAGE = "No se pudieron guardar los enlaces. Revisa tu conexión.";

interface UseSaveEpisodeLinks {
  busy: boolean;
  /** Replaces the manual links; resolves to whether it worked. */
  save: (values: EpisodeLinksValues) => Promise<boolean>;
}

/** The network side of "Guardar enlaces": the PUT answers 204, so the server data is reloaded. */
export function useSaveEpisodeLinks(episodeId: string): UseSaveEpisodeLinks {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function save(values: EpisodeLinksValues): Promise<boolean> {
    setBusy(true);
    try {
      const response = await podcastsApiClient.content.podcasts.episodes[":id"].links.$put({
        param: { id: episodeId },
        json: toEpisodeLinksBody(values),
      });
      if (!response.ok) {
        toast.error(await describePodcastFailure(response));
        return false;
      }
      toast.success("Enlaces guardados");
      router.refresh();
      return true;
    } catch {
      toast.error(FALLBACK_MESSAGE);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, save };
}
