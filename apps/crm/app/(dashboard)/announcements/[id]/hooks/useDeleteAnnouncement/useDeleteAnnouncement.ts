"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { announcementsApiClient } from "@/lib/api/announcementsApiClient";
import { getChurchRoutePath } from "@/lib/church";
import { describeAnnouncementFailure } from "../../../lib/describeAnnouncementFailure";

const FALLBACK_MESSAGE = "No se pudo eliminar el aviso. Revisa tu conexión.";

interface UseDeleteAnnouncement {
  busy: boolean;
  remove: () => Promise<void>;
}

/** Deletes an announcement that is not on the site (a live one answers 409 `announcement_live`). */
export function useDeleteAnnouncement(announcementId: string): UseDeleteAnnouncement {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove(): Promise<void> {
    setBusy(true);
    try {
      const response = await announcementsApiClient.content.announcements[":id"].$delete({
        param: { id: announcementId },
      });
      if (!response.ok) {
        toast.error(await describeAnnouncementFailure(response));
        return;
      }
      toast.success("Aviso eliminado");
      router.push(getChurchRoutePath("announcements"));
    } catch {
      toast.error(FALLBACK_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  return { busy, remove };
}
