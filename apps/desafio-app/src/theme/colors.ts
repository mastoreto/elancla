// The challenge palette (D-61), mirrored from `@ancla/site-ui/styles/challengeBrand.css`: native
// styles can't read the web's CSS tokens, so a change there must be repeated here.
export const challengeColors = {
  sky: '#37d0ff',
  skyMuted: '#65b7d0',
  sun: '#ffc72e',
  amber: '#ffb938',
  ember: '#ff7738',
  bark: '#80675c',
  ink: '#1f2a30',
  paper: '#fffaf0',
  // Tints of the palette for soft surfaces (highlights, banners): not new hues.
  skyTint: '#e3f8ff',
  sunTint: '#fff1c7',
  emberTint: '#ffe2d4',
  surface: '#ffffff',
  // The design's ink at low opacity: hairlines, quiet borders and tracks.
  line: 'rgba(31,42,48,0.08)',
  lineStrong: 'rgba(31,42,48,0.18)',
  inkMuted: 'rgba(31,42,48,0.62)',
  paperSoft: 'rgba(255,250,240,0.55)',
} as const;
