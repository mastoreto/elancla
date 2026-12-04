"use client";

import type { PodcastShowDto } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { podcastsApiClient } from "@/lib/api/podcastsApiClient";
import { getChurchRoutePath } from "@/lib/church";
import type { ShowFormValues } from "../../types";
import { toUpdateShowBody, toUpsertShowBody } from "../../utils/showFormValues";
import { useShowRequest } from "../useShowRequest";

interface UseSaveShow {
  busy: boolean;
  /** Creates the show or replaces it (with the `version` read); on success it leaves for the list. */
  save: (values: ShowFormValues) => Promise<void>;
}

/** Saves the show form: POST for a new show, PATCH with the optimistic `version` otherwise. */
export function useSaveShow(show: PodcastShowDto | null, defaultLocale: string): UseSaveShow {
  const router = useRouter();
  const { busy, run } = useShowRequest();

  async function save(values: ShowFormValues): Promise<void> {
    const worked = await run(
      () =>
        show
          ? podcastsApiClient.content.podcasts.shows[":id"].$patch({
              param: { id: show.id },
              json: toUpdateShowBody(values, defaultLocale, show.version),
            })
          : podcastsApiClient.content.podcasts.shows.$post({
              json: toUpsertShowBody(values, defaultLocale),
            }),
      show ? "Programa actualizado" : "Programa creado",
    );
    if (worked) router.push(getChurchRoutePath("podcasts"));
  }

  return { busy, save };
}
