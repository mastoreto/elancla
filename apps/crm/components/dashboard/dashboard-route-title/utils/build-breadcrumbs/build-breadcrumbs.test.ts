import { describe, expect, test } from "bun:test";
import path from "node:path";
import { getChurchRoutePath } from "@/lib/church";
import { getCurrentRouteMeta } from "../../../route-meta";
import { PAGE_LABELS } from "../../data/page-labels";
import { buildBreadcrumbs } from "./build-breadcrumbs";

const ID = "3f2b8c1e-0000-4000-8000-000000000000";
const DASHBOARD_DIR = path.resolve(import.meta.dir, "../../../../../app/(dashboard)");
const DYNAMIC_SEGMENT = /\[[^\]]+\]/g;
const MIN_EXPECTED_SUBPAGES = 40;

function trailOf(pathname: string): string[] {
  return buildBreadcrumbs(pathname, getCurrentRouteMeta(pathname)).map((crumb) => crumb.label);
}

describe("dashboard breadcrumbs", () => {
  test("a section page is a trail of one", () => {
    expect(trailOf(getChurchRoutePath("blog"))).toEqual(["Blog"]);
  });

  test("a subpage hangs from its section, with links up", () => {
    const pathname = getChurchRoutePath("blog", "taxonomy");
    expect(buildBreadcrumbs(pathname, getCurrentRouteMeta(pathname))).toEqual([
      { label: "Blog", href: getChurchRoutePath("blog") },
      { label: "Categorías y series", href: pathname },
    ]);
  });

  test("an exact page wins over a dynamic one", () => {
    expect(trailOf(getChurchRoutePath("sermons", "series", "new"))).toEqual([
      "Sermones",
      "Series",
      "Nueva serie",
    ]);
    expect(trailOf(getChurchRoutePath("sermons", "series", ID))).toEqual([
      "Sermones",
      "Series",
      "Serie",
    ]);
  });

  test("segments that are not a page are skipped", () => {
    expect(trailOf(getChurchRoutePath("calendar", "events", ID))).toEqual(["Calendario", "Evento"]);
    expect(trailOf(getChurchRoutePath("inventory", ID, "edit"))).toEqual([
      "Inventario",
      "Ítem",
      "Editar",
    ]);
  });

  test("every subpage of the dashboard has a label", () => {
    const pages = new Bun.Glob("**/page.tsx").scanSync({ cwd: DASHBOARD_DIR });
    const subpages = [...pages]
      .map((file) => path.dirname(file).replace(DYNAMIC_SEGMENT, "*"))
      .filter((page) => page.includes("/"));
    expect(subpages.length).toBeGreaterThan(MIN_EXPECTED_SUBPAGES);
    expect(subpages.filter((page) => !PAGE_LABELS[page])).toEqual([]);
  });

  test("the internal URL gives the same trail with public links", () => {
    const trail = buildBreadcrumbs("/blog/taxonomy", getCurrentRouteMeta("/blog/taxonomy"));
    expect(trail.at(-1)).toEqual({
      label: "Categorías y series",
      href: getChurchRoutePath("blog", "taxonomy"),
    });
  });
});
