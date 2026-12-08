import { describe, expect, test } from 'bun:test';
import { buildDirectionsUrl, buildMapEmbedUrl } from './mapUrls';

const geo = { latitude: -34.872968, longitude: -56.161429 };

describe('mapUrls', () => {
  test('directions point at the coordinates as destination', () => {
    expect(buildDirectionsUrl(geo)).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=-34.872968,-56.161429'
    );
  });

  test('embed is centred on the coordinates', () => {
    expect(buildMapEmbedUrl(geo)).toBe(
      'https://www.google.com/maps?ll=-34.872968,-56.161429&z=17&output=embed'
    );
  });
});
