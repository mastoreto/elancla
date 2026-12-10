/**
 * Whether a role has a title in any language. A role without one is "not in that context" and is
 * not saved, so its visibility and order are not saved either.
 */
export function hasRoleTitle(titles: Readonly<Record<string, string>>): boolean {
  return Object.values(titles).some((title) => title.trim() !== "");
}
