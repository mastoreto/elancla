import { describe, expect, test } from 'bun:test';
import type { ReminderPrefs } from '../../notifications/parseReminderPrefs';
import {
  activeTimes,
  addReminder,
  hasActiveNotice,
  newReminder,
  removeReminder,
  shiftHour,
  shiftMinute,
  switchAllOff,
  updateReminder,
} from './reminderList';

const empty: ReminderPrefs = { reminders: [], releaseNotice: false };

describe('reminderList', () => {
  test('adds up to three reminders', () => {
    let prefs: ReminderPrefs = empty;
    for (let i = 0; i < 5; i++) prefs = addReminder(prefs, newReminder(8));
    expect(prefs.reminders).toHaveLength(3);
    expect(new Set(prefs.reminders.map((item) => item.id)).size).toBe(3);
  });

  test('updates and removes by id', () => {
    const one = addReminder(empty, {
      id: 'a',
      hour: 8,
      minute: 0,
      enabled: false,
    });
    const on = updateReminder(one, 'a', { enabled: true, minute: 15 });
    expect(on.reminders[0]).toEqual({
      id: 'a',
      hour: 8,
      minute: 15,
      enabled: true,
    });
    expect(removeReminder(on, 'a').reminders).toEqual([]);
  });

  test('shifts hours and minutes with wrap-around', () => {
    expect(shiftHour(23, 1)).toBe(0);
    expect(shiftHour(0, -1)).toBe(23);
    expect(shiftMinute(55, 1)).toBe(0);
    expect(shiftMinute(0, -1)).toBe(55);
    expect(shiftMinute(10, 1)).toBe(15);
  });

  test('knows whether anything rings and can switch everything off', () => {
    const prefs = {
      releaseNotice: true,
      reminders: [{ id: 'a', hour: 9, minute: 5, enabled: true }],
    };
    expect(hasActiveNotice(prefs)).toBe(true);
    expect(hasActiveNotice(empty)).toBe(false);
    const off = switchAllOff(prefs);
    expect(hasActiveNotice(off)).toBe(false);
    expect(off.reminders[0]?.hour).toBe(9);
  });

  test('lists the active times in order', () => {
    expect(
      activeTimes({
        releaseNotice: false,
        reminders: [
          { id: 'a', hour: 20, minute: 0, enabled: true },
          { id: 'b', hour: 7, minute: 5, enabled: true },
          { id: 'c', hour: 1, minute: 0, enabled: false },
        ],
      })
    ).toBe('07:05, 20:00');
  });
});
