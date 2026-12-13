import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HeaderActions } from '../../../../components/ui';
import { Wordmark } from '../../../../components/Wordmark';
import { challengeColors, font } from '../../../../theme';

interface TodayHeaderProps {
  wordmark: { top: string; bottom: string };
  /** "Sábado 12 de diciembre · Semana 2". */
  dateLine?: string;
  /** "Día 12 de 40". */
  title?: string;
}

const todayHeaderStyles = StyleSheet.create({
  container: {
    gap: 20,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    backgroundColor: challengeColors.sky,
    paddingHorizontal: 20,
    paddingBottom: 72,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  text: { gap: 4 },
  date: { ...font.bold, color: challengeColors.ink, fontSize: 14 },
  title: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 32,
    lineHeight: 34,
  },
});

/** The sky band of "Today": wordmark, settings, the date and the day of the edition. */
export function TodayHeader({
  wordmark,
  dateLine,
  title,
}: TodayHeaderProps): React.JSX.Element {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[todayHeaderStyles.container, { paddingTop: top + 20 }]}>
      <View style={todayHeaderStyles.top}>
        <Wordmark bottom={wordmark.bottom} size="small" top={wordmark.top} />
        <HeaderActions tone="onColor" />
      </View>
      {title ? (
        <View style={todayHeaderStyles.text}>
          {dateLine ? (
            <Text style={todayHeaderStyles.date}>{dateLine}</Text>
          ) : null}
          <Text accessibilityRole="header" style={todayHeaderStyles.title}>
            {title}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
