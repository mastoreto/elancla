import type { PropsWithChildren } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../../../components/Icon';
import { challengeColors, font } from '../../../../theme';

interface RankingHeaderProps {
  title: string;
  infoLabel: string;
  infoAccessibilityLabel: string;
  onInfo: () => void;
}

const rankingHeaderStyles = StyleSheet.create({
  container: {
    gap: 16,
    overflow: 'hidden',
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    backgroundColor: challengeColors.sky,
    paddingHorizontal: 16,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 32,
    lineHeight: 34,
  },
  info: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,250,240,0.6)',
    paddingHorizontal: 14,
  },
  infoText: { ...font.extrabold, color: challengeColors.ink, fontSize: 13 },
});

/** The sky header of the ranking: title, how points work, the period and the podium (children). */
export function RankingHeader({
  title,
  infoLabel,
  infoAccessibilityLabel,
  onInfo,
  children,
}: PropsWithChildren<RankingHeaderProps>): React.JSX.Element {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[rankingHeaderStyles.container, { paddingTop: top + 20 }]}>
      <View style={rankingHeaderStyles.row}>
        <Text accessibilityRole="header" style={rankingHeaderStyles.title}>
          {title}
        </Text>
        <Pressable
          accessibilityLabel={infoAccessibilityLabel}
          accessibilityRole="button"
          onPress={onInfo}
          style={rankingHeaderStyles.info}
        >
          <Icon name="info" size={16} strokeWidth={2.4} />
          <Text style={rankingHeaderStyles.infoText}>{infoLabel}</Text>
        </Pressable>
      </View>
      {children}
    </View>
  );
}
