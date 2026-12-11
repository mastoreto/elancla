import { describe, expect, test } from "bun:test";
import { nextDateRange } from "./nextDateRange";

describe("nextDateRange", () => {
  test("first click starts, second click ends", () => {
    const started = nextDateRange({ startsOn: "", endsOn: "" }, "2027-01-04");
    expect(started).toEqual({ startsOn: "2027-01-04", endsOn: "" });
    expect(nextDateRange(started, "2027-02-28")).toEqual({
      startsOn: "2027-01-04",
      endsOn: "2027-02-28",
    });
  });

  test("a one-day range is allowed", () => {
    expect(nextDateRange({ startsOn: "2027-01-04", endsOn: "" }, "2027-01-04").endsOn).toBe(
      "2027-01-04",
    );
  });

  test("a click before the start or on a finished range starts over", () => {
    expect(nextDateRange({ startsOn: "2027-01-10", endsOn: "" }, "2027-01-04")).toEqual({
      startsOn: "2027-01-04",
      endsOn: "",
    });
    expect(nextDateRange({ startsOn: "2027-01-04", endsOn: "2027-02-28" }, "2027-03-01")).toEqual({
      startsOn: "2027-03-01",
      endsOn: "",
    });
  });
});
