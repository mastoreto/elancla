import type { PropsWithChildren } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { challengeColors, radii } from '../../../../theme';

interface CardProps {
  title: string;
  text?: string;
}

const cardStyles = StyleSheet.create({
  container: {
    gap: 12,
    borderRadius: radii.card,
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: challengeColors.sun,
    padding: 20,
  },
  title: { color: challengeColors.ink, fontSize: 22, fontWeight: '800' },
  text: { color: challengeColors.ink, fontSize: 15, lineHeight: 22 },
});

/** A titled block of "My challenge". */
export function Card({
  title,
  text,
  children,
}: PropsWithChildren<CardProps>): React.JSX.Element {
  return (
    <View style={cardStyles.container}>
      <Text accessibilityRole="header" style={cardStyles.title}>
        {title}
      </Text>
      {text ? <Text style={cardStyles.text}>{text}</Text> : null}
      {children}
    </View>
  );
}
