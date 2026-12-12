import { expect, test } from 'bun:test';
import { formatCountdown } from './formatCountdown';

test('shows minutes and padded seconds, and never goes negative', () => {
  expect(formatCountdown(600)).toBe('10:00');
  expect(formatCountdown(65)).toBe('1:05');
  expect(formatCountdown(9.4)).toBe('0:09');
  expect(formatCountdown(-3)).toBe('0:00');
});
