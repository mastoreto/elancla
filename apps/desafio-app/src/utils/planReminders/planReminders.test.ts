import { describe, expect, test } from 'bun:test';
import { planReminders } from './planReminders';

const base = {
  reminders: [{ hour: 8, minute: 0 }],
  startsOn: '2027-01-02',
  endsOn: '2027-01-06',
};
const at = (day: number, hour: number, minute = 0) =>
  new Date(2027, 0, day, hour, minute);
const dates = (plan: { date: Date }[]) => plan.map((item) => item.date);

describe('planReminders', () => {
  test('plans one reminder per remaining day, today included while it is ahead', () => {
    const plan = planReminders({ ...base, now: at(3, 6), readToday: false });
    expect(dates(plan)).toEqual([at(3, 8), at(4, 8), at(5, 8), at(6, 8)]);
  });

  test('skips today when it is already read', () => {
    const plan = planReminders({ ...base, now: at(3, 6), readToday: true });
    expect(dates(plan)).toEqual([at(4, 8), at(5, 8), at(6, 8)]);
  });

  test('skips today when the hour has passed', () => {
    const plan = planReminders({ ...base, now: at(3, 9), readToday: false });
    expect(plan[0]?.date).toEqual(at(4, 8));
  });

  test('plans each reminder with its own hour and minutes, in order', () => {
    const plan = planReminders({
      ...base,
      reminders: [
        { hour: 20, minute: 30 },
        { hour: 7, minute: 5 },
      ],
      endsOn: '2027-01-03',
      now: at(2, 6),
      readToday: false,
    });
    expect(plan).toEqual([
      { date: at(2, 7, 5), position: 1 },
      { date: at(2, 20, 30), position: 0 },
      { date: at(3, 7, 5), position: 1 },
      { date: at(3, 20, 30), position: 0 },
    ]);
  });

  test('past the minutes of the same hour it is skipped too', () => {
    const plan = planReminders({
      ...base,
      reminders: [{ hour: 8, minute: 30 }],
      now: at(3, 8, 45),
      readToday: false,
    });
    expect(plan[0]?.date).toEqual(at(4, 8, 30));
  });

  test('plans nothing without reminders', () => {
    expect(
      planReminders({ ...base, reminders: [], now: at(3, 6), readToday: false })
    ).toEqual([]);
  });

  test('plans nothing before the edition starts beyond its first day', () => {
    const plan = planReminders({
      ...base,
      now: new Date(2026, 11, 20),
      readToday: false,
    });
    expect(plan).toHaveLength(5);
    expect(plan[0]?.date).toEqual(at(2, 8));
  });

  test('plans nothing after the edition ends or with bad dates', () => {
    expect(planReminders({ ...base, now: at(7, 1), readToday: false })).toEqual(
      []
    );
    expect(
      planReminders({ ...base, startsOn: 'x', now: at(1, 1), readToday: false })
    ).toEqual([]);
  });
});
