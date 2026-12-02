/**
 * The ids on screen in the saved order. What was never saved (a card the role gained later) goes at
 * the end, and saved ids that are not on screen are ignored.
 */
export function applyLayout<Id extends string>(
  available: readonly Id[],
  savedOrder: readonly string[],
): Id[] {
  const saved = savedOrder.filter((id): id is Id => (available as readonly string[]).includes(id));
  return [...saved, ...available.filter((id) => !saved.includes(id))];
}
