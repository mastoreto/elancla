/** The notices for the days still to come stay well inside what the OS keeps pending. */
const MAX_NOTICES = 14;

/**
 * The moments of "today's devotional is out": one local notification at each release still ahead,
 * from the `publishAt` of the edition's devotionals. Earliest first.
 */
export function planReleaseNotices(input: {
  now: Date;
  publishAts: readonly string[];
}): Date[] {
  return input.publishAts
    .map((value) => new Date(value))
    .filter((date) => !Number.isNaN(date.getTime()) && date > input.now)
    .sort((a, b) => a.getTime() - b.getTime())
    .slice(0, MAX_NOTICES);
}
