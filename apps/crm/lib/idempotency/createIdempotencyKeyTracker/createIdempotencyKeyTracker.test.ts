import { describe, expect, test } from "bun:test";
import { createIdempotencyKeyTracker } from "./createIdempotencyKeyTracker";

function counter(): () => string {
  let next = 0;
  return () => `key-${++next}`;
}

describe("createIdempotencyKeyTracker", () => {
  test("the same body keeps its key across retries", () => {
    const tracker = createIdempotencyKeyTracker(counter());
    expect(tracker.keyFor({ amount: "10" })).toBe("key-1");
    expect(tracker.keyFor({ amount: "10" })).toBe("key-1");
  });

  test("another body gets a new key", () => {
    const tracker = createIdempotencyKeyTracker(counter());
    expect(tracker.keyFor({ amount: "10" })).toBe("key-1");
    expect(tracker.keyFor({ amount: "20" })).toBe("key-2");
  });

  test("two trackers never share keys by default", () => {
    const first = createIdempotencyKeyTracker().keyFor({ a: 1 });
    const second = createIdempotencyKeyTracker().keyFor({ a: 1 });
    expect(first).not.toBe(second);
  });
});
