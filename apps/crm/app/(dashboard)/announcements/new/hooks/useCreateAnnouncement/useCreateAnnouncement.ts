"use client";

import type { CreateAnnouncementBody } from "@ancla/contracts";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { announcementsApiClient } from "@/lib/api/announcementsApiClient";
import { getChurchRoutePath } from "@/lib/church";
import { describeAnnouncementFailure } from "../../../lib/describeAnnouncementFailure";

const FALLBACK_MESSAGE = "No se pudo crear el aviso. Revisa tu conexión.";

interface UseCreateAnnouncement {
  busy: boolean;
  create: (body: CreateAnnouncementBody) => Promise<void>;
}

/** Creates the announcement (a draft with its title) and opens its editor; on failure nothing was created. */
export function useCreateAnnouncement(): UseCreateAnnouncement {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function create(body: CreateAnnouncementBody): Promise<void> {
    setBusy(true);
    try {
      const response = await announcementsApiClient.content.announcements.$post({ json: body });
      if (!response.ok) {
        toast.error(await describeAnnouncementFailure(response));
        return;
      }
      const { id } = await response.json();
      router.push(getChurchRoutePath("announcements", id));
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, create };
}
