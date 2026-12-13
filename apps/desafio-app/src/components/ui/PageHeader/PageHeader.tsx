import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../../theme';
import { HeaderActions } from '../HeaderActions';

interface PageHeaderProps {
  title: string;
  /** A line under the title ("5 de 12 conseguidos"). */
  subtitle?: string;
  /** Replaces the header buttons. */
  action?: ReactNode;
}

const pageHeaderStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 20,
    paddingBottom: 4,
  },
  text: { flex: 1, gap: 4 },
  title: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 32,
    lineHeight: 34,
  },
  subtitle: { ...font.bold, color: challengeColors.bark, fontSize: 14 },
});

/** The title of a tab with its header buttons. */
export function PageHeader({
  title,
  subtitle,
  action,
}: PageHeaderProps): React.JSX.Element {
  return (
    <View style={pageHeaderStyles.container}>
      <View style={pageHeaderStyles.text}>
        {/* Shrinks rather than break a word when the three header buttons leave little room. */}
        <Text
          accessibilityRole="header"
          adjustsFontSizeToFit
          minimumFontScale={0.7}
          numberOfLines={1}
          style={pageHeaderStyles.title}
        >
          {title}
        </Text>
        {subtitle ? (
          <Text style={pageHeaderStyles.subtitle}>{subtitle}</Text>
        ) : null}
      </View>
      {action ?? <HeaderActions />}
    </View>
  );
}
