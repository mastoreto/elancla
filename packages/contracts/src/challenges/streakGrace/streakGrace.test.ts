import { describe, expect, it } from "bun:test";
import { lateDayRecovery, lateDayValue, NO_GRACE_USED } from "./streakGrace";

describe("lateDayValue", () => {
  it("is full while the grace is unused", () => {
    expect(lateDayValue(NO_GRACE_USED, 3)).toBe("full");
  });

  it("keeps the days the grace covered at full and halves the later ones", () => {
    const grace = { used: true, coveredThroughDay: 5 };
    expect(lateDayValue(grace, 5)).toBe("full");
    expect(lateDayValue(grace, 2)).toBe("full");
    expect(lateDayValue(grace, 6)).toBe("half");
  });
});

describe("lateDayRecovery", () => {
  it("maps the value to the recovery stored on the day", () => {
    const grace = { used: true, coveredThroughDay: 5 };
    expect(lateDayRecovery(NO_GRACE_USED, 3)).toBe("grace");
    expect(lateDayRecovery(grace, 4)).toBe("grace");
    expect(lateDayRecovery(grace, 9)).toBe("halved");
  });
});
