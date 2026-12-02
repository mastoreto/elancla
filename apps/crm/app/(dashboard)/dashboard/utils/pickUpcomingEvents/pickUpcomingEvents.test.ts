import { describe, expect, test } from "bun:test";
import type { EventListItemDto } from "@ancla/contracts";
import { pickUpcomingEvents } from "./pickUpcomingEvents";

function event(id: string, startDate: string | null, over: Partial<EventListItemDto> = {}) {
  return { id, startDate, endDate: null, status: "scheduled", ...over } as EventListItemDto;
}

describe("pickUpcomingEvents", () => {
  test("keeps what is still on, soonest first, up to the limit", () => {
    const picked = pickUpcomingEvents(
      [
        event("later", "2027-01-10"),
        event("past", "2026-11-01"),
        event("ongoing", "2026-11-30", { endDate: "2026-12-03" }),
        event("cancelled", "2026-12-05", { status: "cancelled" }),
        event("undated", null),
        event("today", "2026-12-02"),
        event("beyond", "2027-02-01"),
      ],
      "2026-12-02",
      3,
    );
    expect(picked.map((item) => item.id)).toEqual(["ongoing", "today", "later"]);
  });
});
