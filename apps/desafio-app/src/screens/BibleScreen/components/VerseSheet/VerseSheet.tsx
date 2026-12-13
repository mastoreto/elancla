import type { ChallengeIconName } from '@ancla/site-ui/challengeIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../../../components/Icon';
import { RoundButton } from '../../../../components/ui';
import { challengeColors, font } from '../../../../theme';
import type { HighlightColor } from '../ChapterText';

interface VerseSheetProps {
  reference: string;
  highlight: HighlightColor | null;
  saved: boolean;
  labels: {
    close: string;
    highlight: string;
    colors: Record<HighlightColor | 'none', string>;
    copy: string;
    share: string;
    save: string;
    saved: string;
  };
  onHighlight: (color: HighlightColor | null) => void;
  onCopy: () => void;
  onShare: () => void;
  onSave: () => void;
  onClose: () => void;
}

const SWATCH = 32;
const SWATCHES: [HighlightColor | null, string][] = [
  ['sun', challengeColors.sun],
  ['sky', challengeColors.sky],
  ['ember', challengeColors.ember],
  [null, 'transparent'],
];

const verseSheetStyles = StyleSheet.create({
  container: {
    gap: 10,
    marginHorizontal: 12,
    marginBottom: 10,
    borderRadius: 24,
    backgroundColor: challengeColors.surface,
    padding: 12,
    boxShadow: '0 10px 26px rgba(31,42,48,0.2)',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  swatches: { flexDirection: 'row', gap: 8, paddingHorizontal: 4 },
  swatch: { width: SWATCH, height: SWATCH, borderRadius: SWATCH / 2 },
  swatchOn: { borderWidth: 3, borderColor: challengeColors.ink },
  swatchNone: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: 'rgba(31,42,48,0.3)',
  },
  actions: { flexDirection: 'row', gap: 8 },
  action: {
    flex: 1,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 16,
    backgroundColor: challengeColors.paper,
  },
  actionText: { ...font.extrabold, color: challengeColors.ink, fontSize: 12 },
});

/** The card over the tab bar when a verse is tapped: highlight colors, copy, share and save. */
export function VerseSheet({
  reference,
  highlight,
  saved,
  labels,
  onHighlight,
  onCopy,
  onShare,
  onSave,
  onClose,
}: VerseSheetProps): React.JSX.Element {
  const actions: [ChallengeIconName, string, () => void][] = [
    ['copy', labels.copy, onCopy],
    ['share', labels.share, onShare],
    ['bookmark', saved ? labels.saved : labels.save, onSave],
  ];
  return (
    <View accessibilityLabel={reference} style={verseSheetStyles.container}>
      <View style={verseSheetStyles.head}>
        <Text style={verseSheetStyles.title}>{reference}</Text>
        <RoundButton
          icon="close"
          iconSize={16}
          label={labels.close}
          onPress={onClose}
          size={36}
          strokeWidth={2.6}
          tone="quiet"
        />
      </View>
      <View
        accessibilityLabel={labels.highlight}
        accessibilityRole="radiogroup"
        style={verseSheetStyles.swatches}
      >
        {SWATCHES.map(([color, background]) => {
          const on = highlight === color;
          return (
            <Pressable
              accessibilityLabel={labels.colors[color ?? 'none']}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              key={color ?? 'none'}
              onPress={() => onHighlight(color)}
              style={[
                verseSheetStyles.swatch,
                { backgroundColor: background },
                color === null && verseSheetStyles.swatchNone,
                on && color !== null && verseSheetStyles.swatchOn,
              ]}
            />
          );
        })}
      </View>
      <View style={verseSheetStyles.actions}>
        {actions.map(([icon, label, onPress]) => (
          <Pressable
            accessibilityRole="button"
            key={icon}
            onPress={onPress}
            style={verseSheetStyles.action}
          >
            <Icon
              fill={icon === 'bookmark' && saved ? challengeColors.sun : 'none'}
              name={icon}
              size={18}
              strokeWidth={2.2}
            />
            <Text style={verseSheetStyles.actionText}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}
