"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { sermonsApiClient } from "@/lib/api/sermonsApiClient";
import { getChurchRoutePath } from "@/lib/church";
import { describeSeriesFailure } from "../../lib/describeSeriesFailure";

const FALLBACK_MESSAGE = "No se pudo importar la lista. Revisa tu conexión.";

interface UseImportSeries {
  busy: boolean;
  /** Why the last import failed; cleared when a new one starts. */
  error: string | null;
  /** Creates the series linked to the playlist and opens it; resolves to whether it worked. */
  importPlaylist: (playlist: string) => Promise<boolean>;
}

/** "Importar lista de YouTube": the series is made from the playlist and opened to finish it. */
export function useImportSeries(): UseImportSeries {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function importPlaylist(playlist: string): Promise<boolean> {
    setBusy(true);
    setError(null);
    try {
      const response = await sermonsApiClient.content["sermon-series"].import.$post({
        json: { playlist: playlist.trim() },
      });
      if (!response.ok) {
        setError(await describeSeriesFailure(response));
        return false;
      }
      const series = await response.json();
      toast.success("Lista importada: completa la serie");
      router.push(getChurchRoutePath("sermons", "series", series.id));
      return true;
    } catch {
      setError(FALLBACK_MESSAGE);
      return false;
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, importPlaylist };
}
