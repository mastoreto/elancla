"use client";

import type { PlatformSuggestionDto } from "@ancla/contracts";
import { useEffect, useState } from "react";
import { describeEditorialFailure } from "@/components/editorial/editorial-status-bar/utils";
import { sermonsApiClient } from "@/lib/api/sermonsApiClient";

export type ChannelSuggestionsState =
  | { status: "loading" }
  | { status: "ready"; items: readonly PlatformSuggestionDto[] }
  | { status: "error"; message: string };

const CONNECTION_MESSAGE = "No se pudieron cargar las sugerencias. Revisa tu conexión.";

/**
 * The latest uploads of the channel that are not loaded yet. It is read when the dialog opens (the
 * API caches it for 10 minutes), not on the server: the page does not need it until someone asks.
 */
export function useChannelSuggestions(): ChannelSuggestionsState {
  const [state, setState] = useState<ChannelSuggestionsState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    async function load(): Promise<void> {
      try {
        const response = await sermonsApiClient.content.platform.suggestions.$get();
        if (cancelled) return;
        if (!response.ok) {
          setState({ status: "error", message: await describeEditorialFailure(response) });
          return;
        }
        const { items } = await response.json();
        if (!cancelled) setState({ status: "ready", items });
      } catch {
        if (!cancelled) setState({ status: "error", message: CONNECTION_MESSAGE });
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
