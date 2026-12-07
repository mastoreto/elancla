import { describe, expect, test } from "bun:test";
import { challengeDevotionalDraftSnapshot } from "@ancla/contracts";
import { buildDevotionalDraft } from "./buildDevotionalDraft";

describe("buildDevotionalDraft", () => {
  test("is a valid draft with the title and the day", () => {
    const draft = buildDevotionalDraft({
      locale: "es",
      title: "Volver",
      day: 3,
    });
    expect(challengeDevotionalDraftSnapshot.parse(draft)).toEqual(draft);
    expect(draft.day).toBe(3);
  });
});
