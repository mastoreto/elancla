import type { ViewStyle } from 'react-native';

/** The design's shadows, as CSS box-shadow strings (React Native draws them on the new arch). */
export const shadows = {
  soft: { boxShadow: '0 2px 8px rgba(31,42,48,0.06)' },
  card: { boxShadow: '0 8px 20px rgba(31,42,48,0.08)' },
  lifted: { boxShadow: '0 12px 28px rgba(31,42,48,0.14)' },
  float: { boxShadow: '0 14px 30px rgba(31,42,48,0.14)' },
  tabBar: { boxShadow: '0 10px 24px rgba(31,42,48,0.28)' },
  sheet: { boxShadow: '0 10px 26px rgba(31,42,48,0.2)' },
} as const satisfies Record<string, ViewStyle>;
