import { describe, expect, test } from "bun:test";
import { SITE_KINDS } from "@ancla/contracts";
import { fromDbSiteKind, toDbSiteKind } from "./siteKinds";

describe("site kinds", () => {
  test("round-trips every contract kind through the database enum", () => {
    for (const kind of SITE_KINDS) {
      expect(fromDbSiteKind(toDbSiteKind(kind))).toBe(kind);
    }
  });
});
