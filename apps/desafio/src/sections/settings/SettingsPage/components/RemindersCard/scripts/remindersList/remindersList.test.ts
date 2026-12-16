import { describe, expect, test } from 'bun:test';
import {
  activeTimes,
  addReminder,
  formatTime,
  needsPush,
  newReminder,
  removeReminder,
  updateReminder,
} from './remindersList';

const empty = { reminders: [], releaseNotice: false };

describe('remindersList', () => {
  test('formats times with two digits', () => {
    expect(formatTime(7, 5)).toBe('07:05');
    expect(formatTime(13, 30)).toBe('13:30');
  });

  test('adds up to the maximum and no more', () => {
    let settings = empty;
    for (const id of ['a', 'b', 'c', 'd'])
      settings = addReminder(settings, newReminder(id, 8), 3);
    expect(settings.reminders.map((reminder) => reminder.id)).toEqual([
      'a',
      'b',
      'c',
    ]);
  });

  test('updates one reminder and removes another', () => {
    const base = addReminder(
      addReminder(empty, newReminder('a', 8), 3),
      newReminder('b', 9),
      3
    );
    const changed = updateReminder(base, 'a', { enabled: true, minute: 30 });
    expect(changed.reminders[0]).toEqual({
      id: 'a',
      hour: 8,
      minute: 30,
      enabled: true,
    });
    expect(changed.reminders[1]?.enabled).toBe(false);
    expect(removeReminder(changed, 'a').reminders.map((r) => r.id)).toEqual([
      'b',
    ]);
  });

  test('needs push when a reminder or the release notice is on', () => {
    expect(needsPush(empty)).toBe(false);
    expect(needsPush({ ...empty, releaseNotice: true })).toBe(true);
    expect(
      needsPush(
        updateReminder(addReminder(empty, newReminder('a', 8), 3), 'a', {
          enabled: true,
        })
      )
    ).toBe(true);
  });

  test('lists only the active times, earliest first', () => {
    const settings = {
      releaseNotice: false,
      reminders: [
        { id: 'a', hour: 20, minute: 0, enabled: true },
        { id: 'b', hour: 7, minute: 5, enabled: true },
        { id: 'c', hour: 12, minute: 0, enabled: false },
      ],
    };
    expect(activeTimes(settings)).toBe('07:05, 20:00');
  });
});
