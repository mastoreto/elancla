import type { TextStyle } from 'react-native';

// ponytail: the single place to change the display font. PP Woodland has no app license yet (the
// current one covers the web only), so headings use the system font in bold. When the license
// arrives, load the font with expo-font and set `fontFamily` here: every screen picks it up.
export const displayFont: TextStyle = {
  fontWeight: '800',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const radii = {
  card: 24,
  pill: 999,
} as const;
