import type { TextStyle } from 'react-native';

/*
 * The challenge's faces (D-61): PP Woodland for display (titles and big numbers) and Montserrat for
 * everything else, loaded at startup by the root layout. On Android a custom face needs one family
 * per weight: pick the weight through these, never with `fontWeight`.
 */
export const FONT_FILES = {
  Woodland: require('../../assets/fonts/PPWoodland-Bold.ttf'),
} as const;

export const font = {
  regular: { fontFamily: 'Montserrat_400Regular' },
  semibold: { fontFamily: 'Montserrat_600SemiBold' },
  bold: { fontFamily: 'Montserrat_700Bold' },
  extrabold: { fontFamily: 'Montserrat_800ExtraBold' },
  display: { fontFamily: 'Woodland' },
} as const satisfies Record<string, TextStyle>;

/** Kept for the screens that only need "the display face". */
export const displayFont: TextStyle = font.display;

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
