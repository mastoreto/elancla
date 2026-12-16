import { describe, expect, test } from "bun:test";
import {
  dueReminders,
  isReleaseNoticeDue,
  localClock,
  parseSentLog,
} from "./dueNotices";

// 10:32 UTC is 07:32 in Montevideo (UTC-3).
const NOW = new Date("2027-01-05T10:32:00Z");
const MONTEVIDEO = "America/Montevideo";
const reminder = (
  id: string,
  hour: number,
  minute: number,
  enabled = true,
) => ({
  id,
  hour,
  minute,
  enabled,
});
const base = { timezone: MONTEVIDEO, sent: {}, now: NOW };

describe("localClock", () => {
  test("reads date and minutes in the time zone", () => {
    expect(localClock(MONTEVIDEO, NOW)).toEqual({
      date: "2027-01-05",
      minutesOfDay: 7 * 60 + 32,
    });
    expect(
      localClock("UTC", new Date("2027-01-05T00:05:00Z")).minutesOfDay,
    ).toBe(5);
  });
});

describe("dueReminders", () => {
  test("rings the reminders inside their window, at their own minutes", () => {
    const due = dueReminders({
      ...base,
      reminders: [
        reminder("a", 7, 30),
        reminder("b", 7, 35),
        reminder("c", 13, 0),
      ],
    });
    expect(due.map((item) => item.reminder.id)).toEqual(["a"]);
    expect(due[0]?.position).toBe(0);
  });

  test("a late cron still rings within the grace window, not after it", () => {
    expect(
      dueReminders({ ...base, reminders: [reminder("a", 7, 5)] }),
    ).toHaveLength(1);
    expect(
      dueReminders({ ...base, reminders: [reminder("a", 7, 0)] }),
    ).toHaveLength(0);
  });

  test("skips switched-off reminders and the ones already rung today", () => {
    expect(
      dueReminders({ ...base, reminders: [reminder("a", 7, 30, false)] }),
    ).toHaveLength(0);
    expect(
      dueReminders({
        ...base,
        reminders: [reminder("a", 7, 30)],
        sent: { a: "2027-01-05" },
      }),
    ).toHaveLength(0);
    expect(
      dueReminders({
        ...base,
        reminders: [reminder("a", 7, 30)],
        sent: { a: "2027-01-04" },
      }),
    ).toHaveLength(1);
  });
});

describe("isReleaseNoticeDue", () => {
  const release = { devotionalId: "d1", sent: {}, now: NOW };

  test("due shortly after the release, once", () => {
    expect(
      isReleaseNoticeDue({
        ...release,
        releaseAt: new Date("2027-01-05T09:00:00Z"),
      }),
    ).toBe(true);
    expect(
      isReleaseNoticeDue({
        ...release,
        releaseAt: new Date("2027-01-05T09:00:00Z"),
        sent: { release: "d1" },
      }),
    ).toBe(false);
  });

  test("not before the release nor long after it", () => {
    expect(
      isReleaseNoticeDue({
        ...release,
        releaseAt: new Date("2027-01-05T11:00:00Z"),
      }),
    ).toBe(false);
    expect(
      isReleaseNoticeDue({
        ...release,
        releaseAt: new Date("2027-01-05T06:00:00Z"),
      }),
    ).toBe(false);
  });
});

describe("parseSentLog", () => {
  test("keeps string entries only", () => {
    expect(parseSentLog({ a: "x", b: 3 })).toEqual({ a: "x" });
    expect(parseSentLog(null)).toEqual({});
    expect(parseSentLog([])).toEqual({});
  });
});
