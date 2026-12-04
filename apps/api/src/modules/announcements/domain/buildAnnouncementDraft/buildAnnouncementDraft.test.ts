import { describe, expect, test } from "bun:test";
import { announcementSnapshot } from "@ancla/contracts";
import { buildAnnouncementDraft } from "./buildAnnouncementDraft";

const NOW = new Date("2026-12-04T12:00:00.000Z");

describe("buildAnnouncementDraft", () => {
  test("writes the title in the given language with the default priority", () => {
    const draft = buildAnnouncementDraft({
      locale: "es",
      title: "Navidad",
      now: NOW,
    });
    expect(draft.translations).toEqual({ es: { title: "Navidad", body: "" } });
    expect(draft.priority).toBe(50);
  });

  test("starts now and lasts 30 days", () => {
    const draft = buildAnnouncementDraft({
      locale: "es",
      title: "Navidad",
      now: NOW,
    });
    expect(draft.startsAt).toBe("2026-12-04T12:00:00.000Z");
    expect(draft.endsAt).toBe("2027-01-03T12:00:00.000Z");
  });

  test("is a valid snapshot, so the editor can save it as it is", () => {
    const draft = buildAnnouncementDraft({
      locale: "pt",
      title: "Natal",
      now: NOW,
    });
    expect(announcementSnapshot.safeParse(draft).success).toBe(true);
  });
});
