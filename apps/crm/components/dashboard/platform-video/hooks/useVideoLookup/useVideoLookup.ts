"use client";

import type { PlatformLookupDto, PlatformLookupTarget } from "@ancla/contracts";
import { useRef, useState } from "react";
import { describeEditorialFailure } from "@/components/editorial/editorial-status-bar/utils";
import { sermonsApiClient } from "@/lib/api/sermonsApiClient";

export type VideoLookupState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; preview: PlatformLookupDto }
  | { status: "error"; message: string };

const IDLE: VideoLookupState = { status: "idle" };
const CONNECTION_MESSAGE = "No se pudo consultar el video. Revisa tu conexión.";

interface UseVideoLookup {
  state: VideoLookupState;
  lookup: (input: string) => Promise<void>;
  reset: () => void;
}

/**
 * The preview of a pasted video for a sermon or a podcast episode: nothing is created, it only
 * says what the platform knows.
 */
export function useVideoLookup(target: PlatformLookupTarget): UseVideoLookup {
  const [state, setState] = useState<VideoLookupState>(IDLE);
  // A slow answer for text the user has already replaced must not overwrite the newer state.
  const latestRequest = useRef(0);

  async function lookup(input: string): Promise<void> {
    const trimmed = input.trim();
    if (trimmed === "") return;
    latestRequest.current += 1;
    const request = latestRequest.current;
    const settle = (next: VideoLookupState) => {
      if (request === latestRequest.current) setState(next);
    };
    setState({ status: "loading" });
    try {
      const response = await sermonsApiClient.content["platform-lookup"].$post({
        json: { input: trimmed, for: target },
      });
      if (!response.ok) {
        settle({ status: "error", message: await describeEditorialFailure(response) });
        return;
      }
      settle({ status: "ready", preview: await response.json() });
    } catch {
      settle({ status: "error", message: CONNECTION_MESSAGE });
    }
  }

  function reset(): void {
    latestRequest.current += 1;
    setState(IDLE);
  }

  return { state, lookup, reset };
}
