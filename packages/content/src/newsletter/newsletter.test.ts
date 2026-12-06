import { describe, expect, test } from "bun:test";
import { PublicApiError, type PublicClient } from "../publicClient";
import { createNewsletterActions } from "./newsletter";

const body = {
  email: "ana@example.org",
  locale: "es",
  consentVersion: "2026-12",
  source: "/blog",
  ip: "203.0.113.7",
};

function clientRejecting(status: number | null): PublicClient {
  const fail = async (): Promise<void> => {
    throw new PublicApiError("nope", status);
  };
  return {
    subscribeNewsletter: fail,
    confirmNewsletter: fail,
    unsubscribeNewsletter: fail,
    getChallenge: fail,
    getDevotional: async () => null,
  } as unknown as PublicClient;
}

const resolving = {
  subscribeNewsletter: async () => {},
  confirmNewsletter: async () => {},
  unsubscribeNewsletter: async () => {},
  getChallenge: async () => {
    throw new Error("not used");
  },
  getDevotional: async () => null,
} as unknown as PublicClient;

const quiet = { warn: () => {} };

describe("createNewsletterActions", () => {
  test("a resolved call is a success", async () => {
    const actions = createNewsletterActions({ client: resolving, ...quiet });
    expect(await actions.subscribe(body)).toBe("accepted");
    expect(await actions.confirm("t")).toBe("ok");
    expect(await actions.unsubscribe("t")).toBe("ok");
  });

  test("subscribe maps 409 and 429 to their own outcome", async () => {
    expect(
      await createNewsletterActions({
        client: clientRejecting(409),
        ...quiet,
      }).subscribe(body),
    ).toBe("unavailable");
    expect(
      await createNewsletterActions({
        client: clientRejecting(429),
        ...quiet,
      }).subscribe(body),
    ).toBe("rateLimited");
  });

  test("a 410 is an invalid token", async () => {
    const actions = createNewsletterActions({
      client: clientRejecting(410),
      ...quiet,
    });
    expect(await actions.confirm("t")).toBe("invalid");
    expect(await actions.unsubscribe("t")).toBe("invalid");
  });

  test("any other failure is `failed` and never throws", async () => {
    const warnings: unknown[] = [];
    const actions = createNewsletterActions({
      client: clientRejecting(500),
      warn: (_message, error) => warnings.push(error),
    });
    expect(await actions.subscribe(body)).toBe("failed");
    expect(await actions.confirm("t")).toBe("failed");
    expect(warnings).toHaveLength(2);
    const network = createNewsletterActions({
      client: clientRejecting(null),
      ...quiet,
    });
    expect(await network.unsubscribe("t")).toBe("failed");
  });

  test("without a client nothing is called and every action fails", async () => {
    const actions = createNewsletterActions({ client: null, ...quiet });
    expect(await actions.subscribe(body)).toBe("failed");
    expect(await actions.confirm("t")).toBe("failed");
  });
});
