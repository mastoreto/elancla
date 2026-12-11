/**
 * When a day counts as read. An offline device sends when it really read; it can never be before
 * the day was released nor in the future.
 */
export function clampReadAt(
  requested: string | undefined,
  releasedAt: Date,
  now: Date,
): Date {
  if (!requested) return now;
  const time = new Date(requested).getTime();
  return new Date(
    Math.min(Math.max(time, releasedAt.getTime()), now.getTime()),
  );
}
