import { describe, expect, test } from "bun:test";
import { ValidationError } from "../../../../core/errors";
import { decodeMovementCursor, encodeMovementCursor } from "./movementCursor";

const cursor = {
  operationDate: "2026-04-05",
  id: "01900000-0000-7000-8000-000000000001",
};

describe("movementCursor", () => {
  test("round-trips through an opaque string", () => {
    const encoded = encodeMovementCursor(cursor);
    expect(encoded).not.toContain("2026");
    expect(decodeMovementCursor(encoded)).toEqual(cursor);
  });

  test("anything else is a validation error", () => {
    const forged = (text: string) => Buffer.from(text).toString("base64url");
    for (const raw of [
      "not-a-cursor",
      "",
      forged("2026-04-05"),
      forged("yesterday|01900000-0000-7000-8000-000000000001"),
      forged("2026-04-05|not-an-id"),
      forged("2026-04-05|01900000-0000-7000-8000-000000000001|extra"),
    ]) {
      expect(() => decodeMovementCursor(raw)).toThrow(ValidationError);
    }
  });
});
