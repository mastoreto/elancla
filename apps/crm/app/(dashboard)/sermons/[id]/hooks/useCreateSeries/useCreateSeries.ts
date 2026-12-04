"use client";

import { useState } from "react";
import { toast } from "sonner";
import { describeEditorialFailure } from "@/components/editorial/editorial-status-bar/utils";
import { sermonsApiClient } from "@/lib/api/sermonsApiClient";
import type { SermonSeriesOption } from "../../../types";
import { sermonSeriesTitle } from "../../../utils/sermonSeriesTitle";
import { buildNewSeriesBody } from "../../utils/newSeriesBody";

const INVALID_TITLE_MESSAGE = "Escribe un nombre con letras o números, de hasta 80 caracteres.";
const FALLBACK_MESSAGE = "No se pudo crear la serie. Revisa tu conexión.";

interface UseCreateSeries {
  busy: boolean;
  /** Creates a minimal series; resolves to it, or `null` when it could not be created. */
  create: (title: string) => Promise<SermonSeriesOption | null>;
}

/** "Nueva serie" from the sermon editor: only a title; the rest is completed in Series. */
export function useCreateSeries(defaultLocale: string): UseCreateSeries {
  const [busy, setBusy] = useState(false);

  async function create(title: string): Promise<SermonSeriesOption | null> {
    const json = buildNewSeriesBody(title, defaultLocale);
    if (!json) {
      toast.error(INVALID_TITLE_MESSAGE);
      return null;
    }
    setBusy(true);
    try {
      const response = await sermonsApiClient.content["sermon-series"].$post({ json });
      if (!response.ok) {
        toast.error(await describeEditorialFailure(response));
        return null;
      }
      const series = await response.json();
      return { id: series.id, title: sermonSeriesTitle(series, defaultLocale) };
    } catch {
      toast.error(FALLBACK_MESSAGE);
      return null;
    } finally {
      setBusy(false);
    }
  }

  return { busy, create };
}
