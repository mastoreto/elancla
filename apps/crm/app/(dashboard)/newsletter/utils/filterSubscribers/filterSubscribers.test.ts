import { describe, expect, test } from "bun:test";
import type { NewsletterSubscriberDto } from "@ancla/contracts";
import { filterSubscribers, NO_SUBSCRIBER_FILTERS } from "./filterSubscribers";

const ID = "33333333-3333-4333-8333-333333333333";
const MOMENT = "2026-01-01T00:00:00.000Z";

function subscriber(
  overrides: Partial<NewsletterSubscriberDto> & { email: string },
): NewsletterSubscriberDto {
  return {
    id: ID,
    name: null,
    locale: "es",
    status: "CONFIRMED",
    consentVersion: "2026-12",
    consentSource: "blog",
    consentAt: MOMENT,
    confirmedAt: MOMENT,
    unsubscribedAt: null,
    createdAt: MOMENT,
    ...overrides,
  };
}

const subscribers = [
  subscriber({ email: "Ana@example.com" }),
  subscriber({ email: "beto@example.com", status: "PENDING", confirmedAt: null }),
  subscriber({ email: "carla@iglesia.org", status: "UNSUBSCRIBED", unsubscribedAt: MOMENT }),
];

describe("filterSubscribers", () => {
  test("no filter keeps every subscriber", () => {
    expect(filterSubscribers(subscribers, NO_SUBSCRIBER_FILTERS)).toHaveLength(3);
  });

  test("searches the email, ignoring case and surrounding spaces", () => {
    const search = (text: string) =>
      filterSubscribers(subscribers, { ...NO_SUBSCRIBER_FILTERS, search: text }).map(
        (item) => item.email,
      );
    expect(search("  ANA@")).toEqual(["Ana@example.com"]);
    expect(search("example")).toEqual(["Ana@example.com", "beto@example.com"]);
    expect(search("nadie")).toEqual([]);
  });

  test("filters by state", () => {
    const pending = filterSubscribers(subscribers, { ...NO_SUBSCRIBER_FILTERS, status: "PENDING" });
    expect(pending.map((item) => item.email)).toEqual(["beto@example.com"]);
  });

  test("search and state must both match", () => {
    const result = filterSubscribers(subscribers, { search: "example", status: "CONFIRMED" });
    expect(result.map((item) => item.email)).toEqual(["Ana@example.com"]);
  });
});
