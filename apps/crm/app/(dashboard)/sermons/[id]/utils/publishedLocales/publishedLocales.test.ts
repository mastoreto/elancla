import { describe, expect, test } from "bun:test";
import type { EditorialStatusDto } from "@ancla/contracts";
import { publishedLocalesOf } from "./publishedLocales";

function statusWith(snapshot: Record<string, unknown> | null): Pick<EditorialStatusDto, "live"> {
  if (!snapshot) return { live: null };
  const live = {
    id: "0190a0b2-4c1d-7000-8000-000000000001",
    number: 1,
    state: "published",
    author: { id: "0190a0b2-4c1d-7000-8000-000000000002", name: "Ana" },
    reviewer: null,
    comment: null,
    createdAt: "2030-01-01T10:00:00.000Z",
    submittedAt: null,
    decidedAt: null,
    publishedAt: null,
    snapshot,
  } as const;
  return { live };
}

describe("publishedLocalesOf", () => {
  test("lists the languages of the live snapshot", () => {
    const status = statusWith({ translations: { es: {}, en: {} } });
    expect(publishedLocalesOf(status)).toEqual(["es", "en"]);
  });

  test("nothing is published without a live revision or translations", () => {
    expect(publishedLocalesOf(statusWith(null))).toEqual([]);
    expect(publishedLocalesOf(statusWith({}))).toEqual([]);
  });
});
