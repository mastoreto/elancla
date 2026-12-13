import type { PropsWithChildren } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { challengeColors } from '../../../theme';

interface CardProps {
  /** A tinted card (the ember "your data", the sun "to pray"). */
  background?: string;
  padding?: number;
  gap?: number;
}

const cardStyles = StyleSheet.create({
  container: { borderRadius: 24, backgroundColor: challengeColors.surface },
});

/** The design's white card on the paper background. */
export function Card({
  background,
  padding = 18,
  gap = 14,
  children,
}: PropsWithChildren<CardProps>): React.JSX.Element {
  const tone: ViewStyle = {
    padding,
    gap,
    ...(background ? { backgroundColor: background } : {}),
  };
  return <View style={[cardStyles.container, tone]}>{children}</View>;
}
