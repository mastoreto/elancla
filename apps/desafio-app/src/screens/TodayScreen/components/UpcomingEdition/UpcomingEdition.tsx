import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { HeaderActions } from '../../../../components/ui';
import { Wordmark } from '../../../../components/Wordmark';
import { challengeColors, font, shadows } from '../../../../theme';
import { countdownParts } from '../../utils/countdown';
import { LinkRow } from '../LinkRow';

const MINUTE_MS = 60_000;

interface UpcomingEditionProps {
  wordmark: { top: string; bottom: string };
  year: number;
  /** "Efesios 2027 · Efesios 1–6". */
  subtitle: string;
  /** "Empieza el lunes 18 de enero". */
  startsLine: string;
  /** When day 1 is released; without it the countdown is not shown. */
  releaseAt: string | null;
  labels: {
    pill: string;
    days: string;
    hours: string;
    minutes: string;
    prepare: string;
    remind: { title: string; text: string };
    account: { title: string; text: string };
    coming: string;
    tiles: { big: string; text: string }[];
  };
  onRemind: () => void;
  onAccount: () => void;
}

const upcomingStyles = StyleSheet.create({
  header: {
    overflow: 'hidden',
    gap: 22,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
    backgroundColor: challengeColors.sky,
    paddingHorizontal: 20,
    paddingBottom: 88,
  },
  sun: { position: 'absolute', right: -96, top: -24 },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  pill: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    backgroundColor: challengeColors.ink,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  pillText: { ...font.extrabold, color: challengeColors.paper, fontSize: 13 },
  year: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 88,
    lineHeight: 84,
  },
  subtitle: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 17,
    maxWidth: 240,
  },
  countCard: {
    gap: 14,
    marginTop: -60,
    borderRadius: 24,
    backgroundColor: challengeColors.paper,
    paddingHorizontal: 16,
    paddingVertical: 18,
    ...shadows.lifted,
  },
  starts: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 14,
    textAlign: 'center',
  },
  count: { flexDirection: 'row', gap: 8 },
  countCell: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
    borderRadius: 18,
    backgroundColor: challengeColors.sunTint,
    paddingVertical: 10,
  },
  countValue: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 34,
    lineHeight: 36,
  },
  countLabel: { ...font.bold, color: challengeColors.bark, fontSize: 12 },
  section: { gap: 10 },
  sectionTitle: { ...font.extrabold, color: challengeColors.ink, fontSize: 20 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexBasis: '47%',
    flexGrow: 1,
    minHeight: 92,
    gap: 8,
    borderRadius: 20,
    padding: 16,
  },
  tileBig: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 22,
    lineHeight: 24,
  },
  tileText: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 13,
    lineHeight: 18,
  },
});

const TILE_TINTS = [
  challengeColors.skyTint,
  challengeColors.sunTint,
  challengeColors.sunTint,
  challengeColors.skyTint,
];

/** The sky header of an edition still to come: the sun, "Llega pronto", the year and its title. */
export function UpcomingHeader({
  wordmark,
  year,
  subtitle,
  pill,
}: Pick<UpcomingEditionProps, 'wordmark' | 'year' | 'subtitle'> & {
  pill: string;
}): React.JSX.Element {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[upcomingStyles.header, { paddingTop: top + 20 }]}>
      <Svg
        height={260}
        style={upcomingStyles.sun}
        viewBox="0 0 260 260"
        width={260}
      >
        <Circle cx={130} cy={130} fill={challengeColors.sun} r={56} />
        <Path
          d="M130 20v34M130 206v34M20 130h34M206 130h34M52 52l24 24M184 184l24 24M52 208l24-24M184 76l24-24"
          stroke={challengeColors.sun}
          strokeLinecap="round"
          strokeWidth={10}
        />
      </Svg>
      <View style={upcomingStyles.top}>
        <Wordmark bottom={wordmark.bottom} size="small" top={wordmark.top} />
        <HeaderActions tone="onColor" />
      </View>
      <View style={{ gap: 6 }}>
        <View style={upcomingStyles.pill}>
          <Text style={upcomingStyles.pillText}>{pill}</Text>
        </View>
        <Text accessibilityRole="header" style={upcomingStyles.year}>
          {year}
        </Text>
        <Text style={upcomingStyles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

/** "Próximamente": the countdown to day 1, how to get ready and what the edition brings. */
export function UpcomingEdition({
  startsLine,
  releaseAt,
  labels,
  onRemind,
  onAccount,
}: Omit<
  UpcomingEditionProps,
  'wordmark' | 'year' | 'subtitle'
>): React.JSX.Element {
  const target = releaseAt ? Date.parse(releaseAt) : null;
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (target === null) return;
    const timer = setInterval(() => setNow(Date.now()), MINUTE_MS);
    return () => clearInterval(timer);
  }, [target]);
  const parts = target === null ? null : countdownParts(target, now);

  return (
    <>
      <View accessibilityLabel={startsLine} style={upcomingStyles.countCard}>
        <Text style={upcomingStyles.starts}>{startsLine}</Text>
        {parts ? (
          <View style={upcomingStyles.count}>
            {(
              [
                [parts.days, labels.days],
                [parts.hours, labels.hours],
                [parts.minutes, labels.minutes],
              ] as const
            ).map(([value, label]) => (
              <View key={label} style={upcomingStyles.countCell}>
                <Text style={upcomingStyles.countValue}>{value}</Text>
                <Text style={upcomingStyles.countLabel}>{label}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
      <View style={upcomingStyles.section}>
        <Text accessibilityRole="header" style={upcomingStyles.sectionTitle}>
          {labels.prepare}
        </Text>
        <LinkRow
          icon="bell"
          onPress={onRemind}
          text={labels.remind.text}
          tint={challengeColors.sunTint}
          title={labels.remind.title}
        />
        <LinkRow
          icon="user"
          onPress={onAccount}
          text={labels.account.text}
          tint={challengeColors.skyTint}
          title={labels.account.title}
        />
      </View>
      <View style={upcomingStyles.section}>
        <Text accessibilityRole="header" style={upcomingStyles.sectionTitle}>
          {labels.coming}
        </Text>
        <View style={upcomingStyles.tiles}>
          {labels.tiles.map((tile, index) => (
            <View
              key={tile.text}
              style={[
                upcomingStyles.tile,
                { backgroundColor: TILE_TINTS[index] },
              ]}
            >
              <Text style={upcomingStyles.tileBig}>{tile.big}</Text>
              <Text style={upcomingStyles.tileText}>{tile.text}</Text>
            </View>
          ))}
        </View>
      </View>
    </>
  );
}
