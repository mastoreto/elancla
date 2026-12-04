import { describe, expect, test } from "bun:test";
import {
  createUnsubscribeToken,
  verifyUnsubscribeToken,
} from "./unsubscribeToken";

const SECRET = "unit-test-secret-0123456789abcdef-0123456789";
const ID = "01900000-0000-7000-8000-0000000000aa";
const OTHER_ID = "01900000-0000-7000-8000-0000000000bb";

describe("unsubscribe token", () => {
  test("round trips to the subscriber it was minted for", () => {
    expect(
      verifyUnsubscribeToken(SECRET, createUnsubscribeToken(SECRET, ID)),
    ).toBe(ID);
  });

  test("an altered signature is refused", () => {
    const token = createUnsubscribeToken(SECRET, ID);
    const altered = `${token.slice(0, -2)}${token.endsWith("AA") ? "BB" : "AA"}`;
    expect(verifyUnsubscribeToken(SECRET, altered)).toBeNull();
  });

  test("the signature of another subscriber does not open this one", () => {
    const signatureOfOther = createUnsubscribeToken(SECRET, OTHER_ID).split(
      ".",
    )[1];
    expect(
      verifyUnsubscribeToken(SECRET, `${ID}.${signatureOfOther}`),
    ).toBeNull();
  });

  test("a token minted with another secret is refused", () => {
    const token = createUnsubscribeToken(
      "another-secret-0123456789abcdef-0123456789",
      ID,
    );
    expect(verifyUnsubscribeToken(SECRET, token)).toBeNull();
  });

  test("garbage is refused without throwing", () => {
    for (const garbage of [
      "",
      "abc",
      ".",
      `${ID}.`,
      "not-a-uuid.abc",
      `${ID}.!!!`,
    ]) {
      expect(verifyUnsubscribeToken(SECRET, garbage)).toBeNull();
    }
  });
});
