import { expect, test } from 'bun:test';
import { isScrolledToEnd } from './isScrolledToEnd';

test('at the bottom', () => {
  expect(
    isScrolledToEnd({ offset: 600, viewportHeight: 400, contentHeight: 1000 })
  ).toBe(true);
});

test('near the bottom counts, far from it does not', () => {
  expect(
    isScrolledToEnd({ offset: 580, viewportHeight: 400, contentHeight: 1000 })
  ).toBe(true);
  expect(
    isScrolledToEnd({ offset: 200, viewportHeight: 400, contentHeight: 1000 })
  ).toBe(false);
});

test('content that fits is already at its end', () => {
  expect(
    isScrolledToEnd({ offset: 0, viewportHeight: 400, contentHeight: 300 })
  ).toBe(true);
});

test('not measured yet is not the end', () => {
  expect(
    isScrolledToEnd({ offset: 0, viewportHeight: 0, contentHeight: 0 })
  ).toBe(false);
});
