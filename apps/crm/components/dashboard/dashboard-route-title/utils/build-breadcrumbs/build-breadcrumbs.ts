import { getChurchRoutePath } from "@/lib/church";
import type { RouteMeta } from "../../../route-meta";
import { PAGE_LABELS } from "../../data/page-labels";

export interface Breadcrumb {
  label: string;
  href: string;
}

const WILDCARD = "*";
/** Section titles like "Contenidos · Podcasts" read as just "Podcasts" in the trail. */
const TITLE_SEPARATOR = " · ";

function matchesPattern(pattern: string, path: string): boolean {
  const patternParts = pattern.split("/");
  const pathParts = path.split("/");
  return (
    patternParts.length === pathParts.length &&
    patternParts.every((part, index) => part === WILDCARD || part === pathParts[index])
  );
}

/** Label of a page path; an exact entry (`blog/taxonomy`) wins over a dynamic one (`blog/*`). */
function findPageLabel(path: string): string | undefined {
  const exact = PAGE_LABELS[path];
  if (exact) return exact;
  const pattern = Object.keys(PAGE_LABELS).find((key) => matchesPattern(key, path));
  return pattern ? PAGE_LABELS[pattern] : undefined;
}

/** The segments below the section, whether the URL is the public or the internal one. */
function segmentsBelowSection(pathname: string, meta: RouteMeta): string[] {
  const publicPrefix = getChurchRoutePath(meta.route);
  const internalPrefix = `/${meta.internalRoute}`;
  const prefix = pathname.startsWith(publicPrefix) ? publicPrefix : internalPrefix;
  return pathname.slice(prefix.length).split("/").filter(Boolean);
}

/** Section first, then every page above the current one, ending with the current page. */
export function buildBreadcrumbs(pathname: string, meta: RouteMeta): Breadcrumb[] {
  const sectionLabel = meta.title.split(TITLE_SEPARATOR).at(-1) ?? meta.title;
  const trail: Breadcrumb[] = [{ label: sectionLabel, href: getChurchRoutePath(meta.route) }];
  const segments = segmentsBelowSection(pathname, meta);
  for (let depth = 1; depth <= segments.length; depth++) {
    const path = segments.slice(0, depth);
    const label = findPageLabel([meta.internalRoute, ...path].join("/"));
    if (label) trail.push({ label, href: getChurchRoutePath(meta.route, ...path) });
  }
  return trail;
}
