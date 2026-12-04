import type { SermonListItemDto } from "@ancla/contracts";

export interface SermonPreacherOption {
  id: string;
  name: string;
}

/** The preachers that appear in the list, once each and by name, for the filter select. */
export function sermonPreacherOptions(
  sermons: readonly SermonListItemDto[],
): SermonPreacherOption[] {
  const byId = new Map<string, SermonPreacherOption>();
  for (const { preacher } of sermons) {
    if (preacher) byId.set(preacher.id, preacher);
  }
  return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
}
