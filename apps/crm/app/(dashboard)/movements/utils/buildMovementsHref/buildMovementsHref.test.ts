import { describe, expect, test } from "bun:test";
import { getChurchRoutePath } from "@/lib/church";
import { buildMovementsHref } from "./buildMovementsHref";

const PATH = getChurchRoutePath("movements");

describe("buildMovementsHref", () => {
  test("the plain list has no query", () => {
    expect(buildMovementsHref({ filters: {}, rows: 50, detailId: null })).toBe(PATH);
  });

  test("writes the filters, the rows and the open movement", () => {
    const href = buildMovementsHref({
      filters: { kind: "expense", q: "luz eléctrica" },
      rows: 100,
      detailId: "01900000-0000-7000-8000-000000000001",
    });
    const params = new URL(href, "http://crm.test").searchParams;
    expect(params.get("kind")).toBe("expense");
    expect(params.get("q")).toBe("luz eléctrica");
    expect(params.get("rows")).toBe("100");
    expect(params.get("detail")).toBe("01900000-0000-7000-8000-000000000001");
  });

  test("skips empty filters", () => {
    expect(buildMovementsHref({ filters: { q: "" }, rows: 50, detailId: null })).toBe(PATH);
  });
});
