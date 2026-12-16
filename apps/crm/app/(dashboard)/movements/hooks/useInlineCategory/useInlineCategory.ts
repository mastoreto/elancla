"use client";

import type { TreasuryCategoryDto, TreasuryCategoryTypeValue } from "@ancla/contracts";
import { useState } from "react";
import type { useTreasuryRequest } from "@/hooks/useTreasuryRequest";
import { treasuryApiClient } from "@/lib/api/treasuryApiClient";
import { NEW_CATEGORY_OPTION } from "../../utils/createMovementForm";

type Run = ReturnType<typeof useTreasuryRequest>["run"];

interface InlineCategory {
  /** The categories created from this form, so its select lists them before the page reloads. */
  created: TreasuryCategoryDto[];
  /**
   * The id to send for the chosen category: the typed one is created first. Resolves to
   * `undefined` when it could not be created (the failure is already toasted).
   */
  resolve: (selected: string, newName: string) => Promise<string | undefined>;
}

/** Creates a category typed in the movement form (D-44) just before the movement is saved. */
export function useInlineCategory(type: TreasuryCategoryTypeValue, run: Run): InlineCategory {
  const [created, setCreated] = useState<TreasuryCategoryDto[]>([]);

  async function resolve(selected: string, newName: string): Promise<string | undefined> {
    if (selected !== NEW_CATEGORY_OPTION) return selected;
    const response = await run(
      () =>
        treasuryApiClient.treasury.categories.$post({
          json: { type, name: newName.trim(), code: null },
        }),
      null,
    );
    if (!response) return undefined;
    const category = (await response.json()) as TreasuryCategoryDto;
    setCreated((previous) => [...previous, category]);
    return category.id;
  }

  return { created, resolve };
}
