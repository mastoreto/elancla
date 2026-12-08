import { describe, expect, test } from 'bun:test';
import { SITE_FALLBACK } from '@ancla/content';
import { buildChristmasEventLd } from './buildChristmasEventLd';

const ld = buildChristmasEventLd({
  name: 'Navidad en El Ancla',
  description: 'Noche de Navidad',
  url: 'https://elancla.uy/navidad',
  startsAt: '2026-12-24T20:00:00-03:00',
  language: 'es-UY',
  site: SITE_FALLBACK,
});

describe('buildChristmasEventLd', () => {
  test('is a dated, in-person event', () => {
    expect(ld['@type']).toBe('Event');
    expect(ld.startDate).toBe('2026-12-24T20:00:00-03:00');
    expect(ld.eventAttendanceMode).toBe(
      'https://schema.org/OfflineEventAttendanceMode'
    );
  });

  test('takes place at the church, with address and coordinates', () => {
    const location = ld.location as Record<string, Record<string, unknown>>;
    expect(location.address.streetAddress).toBe(SITE_FALLBACK.address.street);
    expect(location.geo.latitude).toBe(SITE_FALLBACK.geo.latitude);
  });
});
