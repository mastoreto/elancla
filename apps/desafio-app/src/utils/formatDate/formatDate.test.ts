import { expect, test } from 'bun:test';
import { formatCalendarDay, formatDay, formatHour } from './formatDate';

test('formats a calendar day without shifting it', () => {
  expect(formatCalendarDay('2027-01-13', 'en')).toBe('January 13');
});

test('formats an instant on the church clock', () => {
  expect(formatDay('2027-01-13T02:00:00Z', 'en', 'America/Montevideo')).toBe(
    'January 12'
  );
});

test('pads the hour', () => {
  expect(formatHour(7)).toBe('07:00');
  expect(formatHour(21)).toBe('21:00');
});
