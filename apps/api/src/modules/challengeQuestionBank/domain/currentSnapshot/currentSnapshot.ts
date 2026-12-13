interface RevisionLike {
  entityId: string;
  state: string;
  snapshot: unknown;
}

const LIVE_STATES = new Set(["PUBLISHED", "PAUSED"]);

/**
 * The snapshot of a day to read: the revision being edited when there is one, else the live one.
 * Revisions of other entities in the list are ignored.
 */
export function currentSnapshot(
  revisions: readonly RevisionLike[],
  entityId: string,
): unknown {
  const own = revisions.filter((revision) => revision.entityId === entityId);
  return (own.find((revision) => !LIVE_STATES.has(revision.state)) ?? own[0])
    ?.snapshot;
}
