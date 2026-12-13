import { expect, test } from 'bun:test';
import { maxPoints } from './maxPoints';

test('reading, quiz and right answers', () => {
  expect(maxPoints('article', 0)).toBe(10);
  expect(maxPoints('article', 3)).toBe(30);
  expect(maxPoints('quiz', 3)).toBe(20);
});
