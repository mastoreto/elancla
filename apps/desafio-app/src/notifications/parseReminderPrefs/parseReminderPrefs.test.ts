import { describe, expect, test } from 'bun:test';
import { parseReminderPrefs } from './parseReminderPrefs';

const reminder = { id: 'a', hour: 8, minute: 30, enabled: true };

describe('parseReminderPrefs', () => {
  test('reads the current shape', () => {
    expect(
      parseReminderPrefs({ reminders: [reminder], releaseNotice: true })
    ).toEqual({ reminders: [reminder], releaseNotice: true });
  });

  test('turns the single reminder of older versions into the first one', () => {
    expect(parseReminderPrefs({ enabled: true, hour: 20 })).toEqual({
      reminders: [{ id: 'legacy', hour: 20, minute: 0, enabled: true }],
      releaseNotice: false,
    });
  });

  test('drops invalid reminders and keeps at most three', () => {
    const prefs = parseReminderPrefs({
      reminders: [
        reminder,
        { ...reminder, id: 'b', minute: 7 },
        { ...reminder, id: 'c', hour: 24 },
        { ...reminder, id: 'd' },
        { ...reminder, id: 'e' },
        { ...reminder, id: 'f' },
      ],
    });
    expect(prefs?.reminders.map((item) => item.id)).toEqual(['a', 'd', 'e']);
    expect(prefs?.releaseNotice).toBe(false);
  });

  test('is null when there is nothing usable', () => {
    expect(parseReminderPrefs(null)).toBeNull();
    expect(parseReminderPrefs('x')).toBeNull();
    expect(parseReminderPrefs({ hour: 3 })).toBeNull();
  });
});
