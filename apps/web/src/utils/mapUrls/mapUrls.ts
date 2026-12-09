interface GeoPoint {
  latitude: number;
  longitude: number;
}

const MAP_ZOOM = 17;

const coordinates = (geo: GeoPoint): string =>
  `${geo.latitude},${geo.longitude}`;

/** Google Maps with the point as destination, ready to start the trip. */
export function buildDirectionsUrl(geo: GeoPoint): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${coordinates(geo)}`;
}

/** Google Maps embed (iframe `src`) centred on the point. */
export function buildMapEmbedUrl(geo: GeoPoint): string {
  return `https://www.google.com/maps?ll=${coordinates(geo)}&z=${MAP_ZOOM}&output=embed`;
}
