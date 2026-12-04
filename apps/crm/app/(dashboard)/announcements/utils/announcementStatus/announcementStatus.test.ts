import { describe, expect, test } from "bun:test";
import { ANNOUNCEMENT_STATUSES } from "@ancla/contracts";
import { announcementStatusLabel, announcementStatusTone } from "./announcementStatus";

describe("announcement status", () => {
  test("every status has a Spanish label and a tone", () => {
    for (const status of ANNOUNCEMENT_STATUSES) {
      expect(announcementStatusLabel(status).length).toBeGreaterThan(0);
      expect(announcementStatusTone(status)).toBeDefined();
    }
  });

  test("a live announcement is green and a scheduled one is not", () => {
    expect(announcementStatusLabel("active")).toBe("Vigente");
    expect(announcementStatusTone("active")).toBe("green");
    expect(announcementStatusLabel("scheduled")).toBe("Programado");
    expect(announcementStatusTone("scheduled")).not.toBe("green");
  });
});
