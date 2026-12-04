import { describe, expect, test } from "bun:test";
import {
  decideSubscribeAction,
  RESEND_CONFIRMATION_AFTER_MS,
} from "./decideSubscribeAction";

const now = new Date("2026-12-01T10:00:00Z");
const ago = (milliseconds: number) => new Date(now.getTime() - milliseconds);

describe("decideSubscribeAction", () => {
  test("a new email is created", () => {
    expect(decideSubscribeAction(null, null, now)).toBe("create");
  });

  test("a confirmed subscriber is left alone", () => {
    expect(decideSubscribeAction("CONFIRMED", ago(1), now)).toBe("none");
  });

  test("an unsubscribed one starts again", () => {
    expect(decideSubscribeAction("UNSUBSCRIBED", null, now)).toBe("restart");
  });

  test("a pending one is not mailed again within ten minutes", () => {
    expect(decideSubscribeAction("PENDING", ago(60_000), now)).toBe("none");
    expect(
      decideSubscribeAction("PENDING", ago(RESEND_CONFIRMATION_AFTER_MS), now),
    ).toBe("none");
  });

  test("a pending one gets a new confirmation after ten minutes", () => {
    expect(
      decideSubscribeAction(
        "PENDING",
        ago(RESEND_CONFIRMATION_AFTER_MS + 1),
        now,
      ),
    ).toBe("resend");
  });

  test("a pending one that never got an email gets one", () => {
    expect(decideSubscribeAction("PENDING", null, now)).toBe("resend");
  });
});
