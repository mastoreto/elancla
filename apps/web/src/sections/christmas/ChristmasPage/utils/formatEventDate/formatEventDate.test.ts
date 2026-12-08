import { describe, expect, test } from 'bun:test';
import { formatEventDate } from './formatEventDate';

const startsAt = '2026-12-24T20:00:00-03:00';
const timeZone = 'America/Montevideo';

describe('formatEventDate', () => {
  test('spanish day and 24h time in the church time zone', () => {
    expect(formatEventDate(startsAt, { language: 'es-UY', timeZone })).toEqual({
      day: 'Jueves, 24 de diciembre',
      time: '20:00',
    });
  });

  test('follows the page language', () => {
    expect(formatEventDate(startsAt, { language: 'en', timeZone }).day).toBe(
      'Thursday, December 24'
    );
  });

  test('converts to the church time zone', () => {
    const utc = '2026-12-24T23:00:00Z';
    expect(formatEventDate(utc, { language: 'es', timeZone }).time).toBe(
      '20:00'
    );
  });
});
