import { describe, expect, test } from "bun:test";
import { deriveEditionStatus } from "./editionStatus";

const TODAY = "2027-01-20";
const base = {
  isActive: false,
  endsOn: "2027-02-12",
  firstActivatedAt: null,
};

describe("deriveEditionStatus", () => {
  test("the active edition is live, even past its end", () => {
    expect(deriveEditionStatus({ ...base, isActive: true }, TODAY)).toBe(
      "live",
    );
    expect(
      deriveEditionStatus(
        { ...base, isActive: true, endsOn: "2027-01-01" },
        TODAY,
      ),
    ).toBe("live");
  });

  test("an inactive edition that ended is finished, whatever its history", () => {
    const ended = { ...base, endsOn: "2027-01-19" };
    expect(deriveEditionStatus(ended, TODAY)).toBe("finished");
    expect(
      deriveEditionStatus({ ...ended, firstActivatedAt: new Date() }, TODAY),
    ).toBe("finished");
  });

  test("the last day itself is not finished yet", () => {
    expect(deriveEditionStatus({ ...base, endsOn: TODAY }, TODAY)).toBe(
      "draft",
    );
  });

  test("activated once and switched off is paused; never activated is a draft", () => {
    expect(
      deriveEditionStatus({ ...base, firstActivatedAt: new Date() }, TODAY),
    ).toBe("paused");
    expect(deriveEditionStatus(base, TODAY)).toBe("draft");
  });
});
