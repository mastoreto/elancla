import { describe, expect, test } from "bun:test";
import { buildUnsubscribeHeaders } from "./unsubscribeHeaders";

describe("buildUnsubscribeHeaders", () => {
  test("carries the url in angle brackets and the one-click marker", () => {
    expect(
      buildUnsubscribeHeaders(
        "https://x.test/api/newsletter/unsubscribe?token=t",
      ),
    ).toEqual({
      "List-Unsubscribe": "<https://x.test/api/newsletter/unsubscribe?token=t>",
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
  });
});
