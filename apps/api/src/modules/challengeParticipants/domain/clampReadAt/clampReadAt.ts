/**
 * When a day counts as read. An offline device sends when it really read; it can never be before
 * the devotional was published nor in the future.
 */
export function clampReadAt(
  requested: string | undefined,
  publishAt: Date,
  now: Date,
): Date {
  if (!requested) return now;
  const time = new Date(requested).getTime();
  return new Date(Math.min(Math.max(time, publishAt.getTime()), now.getTime()));
}
