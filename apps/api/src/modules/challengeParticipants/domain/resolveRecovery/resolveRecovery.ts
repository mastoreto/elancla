import {
  type ChallengeRecoveryKind,
  lateDayRecovery,
  type StreakGrace,
} from "@ancla/contracts";

export interface RecoveryDay {
  day: number;
  releaseAt: Date;
}

export interface RecoveryInput {
  /** The day being completed for the first time. */
  day: number;
  /** When the person really read it (clamped between the release and now). */
  readAt: Date;
  days: readonly RecoveryDay[];
  /** Days with a progress row already (the one being completed is not among them). */
  completedDays: ReadonlySet<number>;
  /** The grace save of this edition; `used: false` when the person has not spent it. */
  grace: StreakGrace;
}

export interface Recovery {
  recovery: ChallengeRecoveryKind;
  /** Set when this completion spends the grace save: the days it covers, up to this one. */
  spendGraceThroughDay: number | null;
}

/**
 * A day is late once a later release (strictly after its own) has come out: days that share a
 * release instant (an edition that opens everything at the start) are never late.
 */
function isLate(
  day: RecoveryDay,
  days: readonly RecoveryDay[],
  at: Date,
): boolean {
  return days.some(
    (other) =>
      other.releaseAt.getTime() > day.releaseAt.getTime() &&
      other.releaseAt.getTime() <= at.getTime(),
  );
}

/**
 * How a day completed now counts: on time, covered by the grace save, or halved. The first late
 * completion of the edition spends the grace save, which covers every day overdue at that moment.
 * Pure: the caller stores the answer once, when the progress row is created.
 */
export function resolveRecovery(input: RecoveryInput): Recovery {
  const target = input.days.find((day) => day.day === input.day);
  if (!target || !isLate(target, input.days, input.readAt)) {
    return { recovery: "on_time", spendGraceThroughDay: null };
  }
  if (input.grace.used) {
    return {
      recovery: lateDayRecovery(input.grace, input.day),
      spendGraceThroughDay: null,
    };
  }
  const overdue = input.days.filter(
    (day) =>
      (day.day === input.day || !input.completedDays.has(day.day)) &&
      isLate(day, input.days, input.readAt),
  );
  return {
    recovery: "grace",
    spendGraceThroughDay: Math.max(...overdue.map((day) => day.day)),
  };
}
