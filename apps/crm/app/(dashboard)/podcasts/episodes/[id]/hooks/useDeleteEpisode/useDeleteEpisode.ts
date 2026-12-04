"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { podcastsApiClient } from "@/lib/api/podcastsApiClient";
import { getChurchRoutePath } from "@/lib/church";
import { describePodcastFailure } from "../../../../lib/describePodcastFailure";

const FALLBACK_MESSAGE = "No se pudo eliminar el episodio. Revisa tu conexión.";

interface UseDeleteEpisode {
  busy: boolean;
  remove: () => Promise<void>;
}

/** Deletes an episode that is not on the site (a live one answers 409 `episode_live`). */
export function useDeleteEpisode(episodeId: string): UseDeleteEpisode {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove(): Promise<void> {
    setBusy(true);
    try {
      const response = await podcastsApiClient.content.podcasts.episodes[":id"].$delete({
        param: { id: episodeId },
      });
      if (!response.ok) {
        toast.error(await describePodcastFailure(response));
        return;
      }
      toast.success("Episodio eliminado");
      router.push(getChurchRoutePath("podcasts"));
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, remove };
}
