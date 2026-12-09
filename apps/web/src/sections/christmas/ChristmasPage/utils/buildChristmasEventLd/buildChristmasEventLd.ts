import type { SiteConfig } from '@ancla/content';
import { mapLink } from 'src/utils/seo';

interface ChristmasEventLdParams {
  name: string;
  description: string;
  url: string;
  startsAt: string;
  language: string;
  site: SiteConfig;
}

/** schema.org Event for a single, dated night at the church (free, in person). */
export function buildChristmasEventLd(
  params: ChristmasEventLdParams
): Record<string, unknown> {
  const { site } = params;
  return {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: params.name,
    description: params.description,
    url: params.url,
    startDate: params.startsAt,
    inLanguage: params.language,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    isAccessibleForFree: true,
    location: {
      '@type': 'Place',
      name: site.name,
      hasMap: mapLink(site),
      geo: {
        '@type': 'GeoCoordinates',
        latitude: site.geo.latitude,
        longitude: site.geo.longitude,
      },
      address: {
        '@type': 'PostalAddress',
        streetAddress: site.address.street,
        addressLocality: site.address.city,
        postalCode: site.address.postalCode,
        addressCountry: site.address.country,
      },
    },
    organizer: { '@id': `${site.url}#organization` },
  };
}
