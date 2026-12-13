import { describe, expect, test } from 'bun:test';
import { selectTodayView } from './todayView';

const active = { archived: false };

describe('selectTodayView', () => {
  test('no edition ever ran', () => {
    expect(selectTodayView({ edition: null, devotionals: [] })).toBe('none');
  });

  test('the last edition ended', () => {
    expect(
      selectTodayView({
        edition: { archived: true },
        devotionals: [{ state: 'published' }],
      })
    ).toBe('archived');
  });

  test('an active edition with nothing released yet is upcoming', () => {
    expect(selectTodayView({ edition: active, devotionals: [] })).toBe(
      'upcoming'
    );
    expect(
      selectTodayView({
        edition: active,
        devotionals: [{ state: 'next' }, { state: 'next' }],
      })
    ).toBe('upcoming');
  });

  test('an active edition with a released day runs', () => {
    expect(
      selectTodayView({
        edition: active,
        devotionals: [{ state: 'published' }, { state: 'next' }],
      })
    ).toBe('active');
  });
});
