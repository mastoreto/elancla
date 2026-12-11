import { describe, expect, test } from 'bun:test';
import { planReminders } from './planReminders';

const base = { hour: 8, startsOn: '2027-01-02', endsOn: '2027-01-06' };
const at = (day: number, hour: number) => new Date(2027, 0, day, hour);

describe('planReminders', () => {
  test('plans one reminder per remaining day, today included while it is ahead', () => {
    const plan = planReminders({ ...base, now: at(3, 6), readToday: false });
    expect(plan).toEqual([at(3, 8), at(4, 8), at(5, 8), at(6, 8)]);
  });

  test('skips today when it is already read', () => {
    const plan = planReminders({ ...base, now: at(3, 6), readToday: true });
    expect(plan).toEqual([at(4, 8), at(5, 8), at(6, 8)]);
  });

  test('skips today when the hour has passed', () => {
    const plan = planReminders({ ...base, now: at(3, 9), readToday: false });
    expect(plan[0]).toEqual(at(4, 8));
  });

  test('plans nothing before the edition starts beyond its first day', () => {
    const plan = planReminders({
      ...base,
      now: new Date(2026, 11, 20),
      readToday: false,
    });
    expect(plan).toHaveLength(5);
    expect(plan[0]).toEqual(at(2, 8));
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
