import { describe, expect, test } from "bun:test";
import { PublicApiError, type PublicClient } from "../publicClient";
import { createPreviewActions } from "./preview";

function clientRejecting(status: number | null): PublicClient {
  const fail = async (): Promise<never> => {
    throw new PublicApiError("nope", status);
  };
  return {
    grantPreviewAccess: fail,
    checkPreviewAccess: fail,
  } as unknown as PublicClient;
}

const quiet = { warn: () => {} };

describe("createPreviewActions", () => {
  test("a right key gives its token and a holding token checks", async () => {
    const client = {
      grantPreviewAccess: async () => "a".repeat(64),
      checkPreviewAccess: async () => {},
    } as unknown as PublicClient;
    const actions = createPreviewActions({ client, ...quiet });
    expect(await actions.grant("key", "203.0.113.7")).toEqual({
      ok: true,
      token: "a".repeat(64),
    });
    expect(await actions.check("t")).toBe(true);
  });

  test("maps 403, 429 and anything else to their reason", async () => {
    const reasonFor = async (status: number | null) =>
      createPreviewActions({ client: clientRejecting(status), ...quiet }).grant(
        "key",
        "203.0.113.7",
      );
    expect(await reasonFor(403)).toEqual({ ok: false, reason: "wrongKey" });
    expect(await reasonFor(429)).toEqual({ ok: false, reason: "rateLimited" });
    expect(await reasonFor(500)).toEqual({ ok: false, reason: "failed" });
  });

  test("a failing or missing client never grants a preview", async () => {
    const failing = createPreviewActions({
      client: clientRejecting(null),
      ...quiet,
    });
    expect(await failing.check("t")).toBe(false);
    const offline = createPreviewActions({ client: null, ...quiet });
    expect(await offline.check("t")).toBe(false);
    expect(await offline.grant("key", "ip")).toEqual({
      ok: false,
      reason: "failed",
    });
  });
});
