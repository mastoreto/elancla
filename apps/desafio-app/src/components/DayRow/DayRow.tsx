import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { challengeColors, font, shadows } from '../../theme';
import { Icon } from '../Icon';

/** How a day of the edition looks in a list (the design's readings index). */
export type DayRowState = 'done' | 'read' | 'missed' | 'today' | 'locked';

interface DayRowProps {
  day: number;
  title: string;
  meta: string;
  state: DayRowState;
  /** The pill on the right ("Hoy", "Sin leer"); a chevron when absent. */
  badge?: string;
  /** `null` for a day not released yet. */
  slug: string | null;
}

const TILE = 48;

const rowTone = StyleSheet.create({
  done: { backgroundColor: challengeColors.surface, ...shadows.soft },
  read: { backgroundColor: challengeColors.surface, ...shadows.soft },
  missed: { backgroundColor: challengeColors.surface, ...shadows.soft },
  today: {
    backgroundColor: challengeColors.sun,
    boxShadow: '0 8px 18px rgba(255,185,56,0.35)',
  },
  locked: {
    borderWidth: 2,
    borderStyle: 'dashed' as const,
    borderColor: challengeColors.lineStrong,
  },
} satisfies Record<DayRowState, object>);

const tileTone = StyleSheet.create({
  done: { backgroundColor: challengeColors.sky },
  read: { backgroundColor: challengeColors.sky },
  missed: { backgroundColor: challengeColors.emberTint },
  today: { backgroundColor: challengeColors.paper },
  locked: { backgroundColor: 'rgba(31,42,48,0.06)' },
} satisfies Record<DayRowState, object>);

const badgeTone = StyleSheet.create({
  done: { backgroundColor: challengeColors.skyTint },
  read: { backgroundColor: challengeColors.sunTint },
  missed: { backgroundColor: challengeColors.emberTint },
  today: { backgroundColor: challengeColors.ink },
  locked: {},
} satisfies Record<DayRowState, object>);

const dayRowStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  pressed: { opacity: 0.85 },
  tile: {
    width: TILE,
    height: TILE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
  },
  tileText: { ...font.display, color: challengeColors.ink, fontSize: 20 },
  text: { flex: 1, gap: 3 },
  title: {
    ...font.bold,
    color: challengeColors.ink,
    fontSize: 16,
    lineHeight: 20,
  },
  meta: { ...font.semibold, color: challengeColors.bark, fontSize: 13 },
  badge: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  badgeText: { ...font.extrabold, color: challengeColors.ink, fontSize: 12 },
  badgeTextToday: { color: challengeColors.paper },
});

/** A day of the edition in a list: its number tile, title, meta and status pill. */
export function DayRow({
  day,
  title,
  meta,
  state,
  badge,
  slug,
}: DayRowProps): React.JSX.Element {
  const router = useRouter();
  const content = (
    <>
      <View style={[dayRowStyles.tile, tileTone[state]]}>
        {state === 'locked' ? (
          <Icon
            color={challengeColors.bark}
            name="lock"
            size={20}
            strokeWidth={2.2}
          />
        ) : (
          <Text style={dayRowStyles.tileText}>{day}</Text>
        )}
      </View>
      <View style={dayRowStyles.text}>
        <Text numberOfLines={2} style={dayRowStyles.title}>
          {title}
        </Text>
        <Text style={dayRowStyles.meta}>{meta}</Text>
      </View>
      {badge ? (
        <View style={[dayRowStyles.badge, badgeTone[state]]}>
          <Text
            style={[
              dayRowStyles.badgeText,
              state === 'today' && dayRowStyles.badgeTextToday,
            ]}
          >
            {badge}
          </Text>
        </View>
      ) : state === 'locked' ? null : (
        <Icon name="chevronRight" size={20} strokeWidth={2.4} />
      )}
    </>
  );
  if (!slug)
    return (
      <View style={[dayRowStyles.container, rowTone[state]]}>{content}</View>
    );
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push(`/dia/${slug}`)}
      style={({ pressed }) => [
        dayRowStyles.container,
        rowTone[state],
        pressed && dayRowStyles.pressed,
      ]}
    >
      {content}
    </Pressable>
  );
}
