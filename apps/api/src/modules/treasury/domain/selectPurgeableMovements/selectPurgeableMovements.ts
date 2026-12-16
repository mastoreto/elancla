export interface PurgeNode {
  id: string;
  voidsMovementId: string | null;
  transferGroupId: string | null;
}

/**
 * Which of the candidate entries can go. Entries tied together (a counter-entry and what it
 * cancels, the two legs of a transfer) go all or none: a link to an entry that is not a candidate
 * (newer, or still pending) keeps the whole chain. `linked` holds every entry tied to a candidate.
 */
export function selectPurgeableMovements(
  candidates: readonly PurgeNode[],
  linked: readonly PurgeNode[],
): Set<string> {
  const candidateIds = new Set(candidates.map((node) => node.id));
  const nodes = new Map<string, PurgeNode>();
  for (const node of [...candidates, ...linked]) nodes.set(node.id, node);

  const neighbours = new Map<string, Set<string>>();
  const connect = (first: string, second: string): void => {
    for (const [from, to] of [
      [first, second],
      [second, first],
    ] as const) {
      const set = neighbours.get(from) ?? new Set<string>();
      set.add(to);
      neighbours.set(from, set);
    }
  };
  const byGroup = new Map<string, string[]>();
  for (const node of nodes.values()) {
    if (node.voidsMovementId) connect(node.id, node.voidsMovementId);
    if (node.transferGroupId) {
      const members = byGroup.get(node.transferGroupId) ?? [];
      members.push(node.id);
      byGroup.set(node.transferGroupId, members);
    }
  }
  for (const members of byGroup.values()) {
    for (const member of members) connect(members[0] ?? member, member);
  }

  const purgeable = new Set<string>();
  const visited = new Set<string>();
  for (const candidate of candidates) {
    if (visited.has(candidate.id)) continue;
    const chain = collectChain(candidate.id, neighbours, visited);
    if (chain.every((id) => candidateIds.has(id))) {
      for (const id of chain) purgeable.add(id);
    }
  }
  return purgeable;
}

function collectChain(
  start: string,
  neighbours: ReadonlyMap<string, ReadonlySet<string>>,
  visited: Set<string>,
): string[] {
  const chain: string[] = [];
  const queue = [start];
  visited.add(start);
  for (let index = 0; index < queue.length; index += 1) {
    const id = queue[index] as string;
    chain.push(id);
    for (const next of neighbours.get(id) ?? []) {
      if (visited.has(next)) continue;
      visited.add(next);
      queue.push(next);
    }
  }
  return chain;
}
