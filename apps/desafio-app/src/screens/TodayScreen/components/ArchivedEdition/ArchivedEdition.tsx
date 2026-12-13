import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, HeaderActions } from '../../../../components/ui';
import { Wordmark } from '../../../../components/Wordmark';
import { challengeColors, font, shadows } from '../../../../theme';
import { LinkRow } from '../LinkRow';

const MEDAL_TINTS = [
  challengeColors.sun,
  challengeColors.skyTint,
  challengeColors.emberTint,
];

interface PodiumEntry {
  position: number;
  name: string;
  points: string;
}

interface ArchivedEditionProps {
  stats: { value: string; label: string }[];
  podium: PodiumEntry[];
  labels: {
    thanksTitle: string;
    thanksText: string;
    remind: string;
    podium: string;
    seeRanking: string;
    reread: string;
    rereadNote: string;
    rereadTitle: string;
    rereadText: string;
  };
  onRemind: () => void;
  onRanking: () => void;
  onReread: () => void;
}

const archivedStyles = StyleSheet.create({
  header: {
    gap: 20,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    backgroundColor: challengeColors.ink,
    paddingHorizontal: 20,
    paddingBottom: 76,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  pill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: challengeColors.sun,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pillText: { ...font.extrabold, color: challengeColors.ink, fontSize: 13 },
  title: {
    ...font.display,
    color: challengeColors.paper,
    fontSize: 40,
    lineHeight: 42,
  },
  line: { ...font.semibold, color: 'rgba(255,250,240,0.78)', fontSize: 14 },
  stats: {
    flexDirection: 'row',
    marginTop: -52,
    borderRadius: 24,
    backgroundColor: challengeColors.paper,
    paddingHorizontal: 8,
    paddingVertical: 16,
    ...shadows.lifted,
  },
  stat: { flex: 1, alignItems: 'center', gap: 2, paddingHorizontal: 4 },
  statMiddle: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: challengeColors.lineStrong,
  },
  statValue: { ...font.display, color: challengeColors.ink, fontSize: 24 },
  statLabel: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 12,
    textAlign: 'center',
  },
  thanks: {
    gap: 12,
    borderRadius: 24,
    backgroundColor: challengeColors.sky,
    padding: 18,
  },
  thanksTitle: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 26,
    lineHeight: 28,
  },
  thanksText: {
    ...font.semibold,
    color: challengeColors.ink,
    fontSize: 14,
    lineHeight: 20,
  },
  section: { gap: 10 },
  sectionHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  sectionTitle: { ...font.extrabold, color: challengeColors.ink, fontSize: 20 },
  link: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  note: {
    ...font.semibold,
    color: challengeColors.bark,
    fontSize: 14,
    marginTop: -4,
  },
  podiumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 18,
    backgroundColor: challengeColors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...shadows.soft,
  },
  medal: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    borderWidth: 2,
    borderColor: challengeColors.ink,
  },
  medalText: { ...font.display, color: challengeColors.ink, fontSize: 18 },
  podiumName: {
    ...font.bold,
    flex: 1,
    color: challengeColors.ink,
    fontSize: 16,
  },
  podiumPoints: { ...font.extrabold, color: challengeColors.ink, fontSize: 14 },
});

/** The dark header of an edition that ended: "Edición 2026 · terminada", its title and dates. */
export function ArchivedHeader({
  wordmark,
  pill,
  title,
  line,
}: {
  wordmark: { top: string; bottom: string };
  pill: string;
  title: string;
  line: string;
}): React.JSX.Element {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[archivedStyles.header, { paddingTop: top + 20 }]}>
      <View style={archivedStyles.top}>
        <Wordmark
          bottom={wordmark.bottom}
          size="small"
          tone="paper"
          top={wordmark.top}
        />
        <HeaderActions tone="onColor" />
      </View>
      <View style={{ gap: 6 }}>
        <View style={archivedStyles.pill}>
          <Text style={archivedStyles.pillText}>{pill}</Text>
        </View>
        <Text accessibilityRole="header" style={archivedStyles.title}>
          {title}
        </Text>
        <Text style={archivedStyles.line}>{line}</Text>
      </View>
    </View>
  );
}

/** Between editions: how the person did, the final podium and the readings to read again. */
export function ArchivedEdition({
  stats,
  podium,
  labels,
  onRemind,
  onRanking,
  onReread,
}: ArchivedEditionProps): React.JSX.Element {
  return (
    <>
      <View style={archivedStyles.stats}>
        {stats.map((stat, index) => (
          <View
            accessible
            accessibilityLabel={`${stat.value} ${stat.label}`}
            key={stat.label}
            style={[
              archivedStyles.stat,
              index === 1 && archivedStyles.statMiddle,
            ]}
          >
            <Text style={archivedStyles.statValue}>{stat.value}</Text>
            <Text style={archivedStyles.statLabel}>{stat.label}</Text>
          </View>
        ))}
      </View>
      <View style={archivedStyles.thanks}>
        <Text accessibilityRole="header" style={archivedStyles.thanksTitle}>
          {labels.thanksTitle}
        </Text>
        <Text style={archivedStyles.thanksText}>{labels.thanksText}</Text>
        <Button label={labels.remind} onPress={onRemind} />
      </View>
      {podium.length > 0 ? (
        <View style={archivedStyles.section}>
          <View style={archivedStyles.sectionHead}>
            <Text
              accessibilityRole="header"
              style={archivedStyles.sectionTitle}
            >
              {labels.podium}
            </Text>
            <Pressable accessibilityRole="link" onPress={onRanking}>
              <Text style={archivedStyles.link}>{labels.seeRanking}</Text>
            </Pressable>
          </View>
          {podium.map((entry, index) => (
            <View key={entry.position} style={archivedStyles.podiumRow}>
              <View
                style={[
                  archivedStyles.medal,
                  { backgroundColor: MEDAL_TINTS[index] },
                ]}
              >
                <Text style={archivedStyles.medalText}>{entry.position}</Text>
              </View>
              <Text style={archivedStyles.podiumName}>{entry.name}</Text>
              <Text style={archivedStyles.podiumPoints}>{entry.points}</Text>
            </View>
          ))}
        </View>
      ) : null}
      <View style={archivedStyles.section}>
        <Text accessibilityRole="header" style={archivedStyles.sectionTitle}>
          {labels.reread}
        </Text>
        <Text style={archivedStyles.note}>{labels.rereadNote}</Text>
        <LinkRow
          icon="readings"
          onPress={onReread}
          text={labels.rereadText}
          tint={challengeColors.skyTint}
          title={labels.rereadTitle}
        />
      </View>
    </>
  );
}
