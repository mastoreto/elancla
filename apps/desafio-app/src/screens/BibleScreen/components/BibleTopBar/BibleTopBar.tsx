import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../../../components/Icon';
import { challengeColors, font } from '../../../../theme';

interface BibleTopBarProps {
  reference: string;
  version: string;
  labels: { version: string; search: string; textSize: string };
  onPassage: () => void;
  onVersion: () => void;
  onSearch: () => void;
  onTextSize: () => void;
}

const BUTTON = 46;

const bibleTopBarStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: challengeColors.paper,
    paddingHorizontal: 12,
    paddingBottom: 10,
    boxShadow: '0 1px 0 rgba(31,42,48,0.08)',
  },
  passage: {
    flex: 1,
    height: BUTTON,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: challengeColors.sky,
  },
  passageText: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  outlined: {
    height: BUTTON,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: challengeColors.lineStrong,
    backgroundColor: challengeColors.surface,
  },
  version: { paddingHorizontal: 12 },
  round: { width: BUTTON },
  versionText: { ...font.extrabold, color: challengeColors.ink, fontSize: 13 },
  sizeText: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
});

/** Height of the bar under the status bar: the reader's text starts below it. */
export const BIBLE_TOP_BAR_HEIGHT = 66;

/** The reader's bar: the passage (opens the picker), the version, search and text size. */
export function BibleTopBar({
  reference,
  version,
  labels,
  onPassage,
  onVersion,
  onSearch,
  onTextSize,
}: BibleTopBarProps): React.JSX.Element {
  const { top } = useSafeAreaInsets();
  return (
    <View style={[bibleTopBarStyles.container, { paddingTop: top + 10 }]}>
      <Pressable
        accessibilityRole="button"
        onPress={onPassage}
        style={bibleTopBarStyles.passage}
      >
        <Icon name="book" size={18} strokeWidth={2.2} />
        <Text style={bibleTopBarStyles.passageText}>{reference}</Text>
        <Icon name="chevronDown" size={16} strokeWidth={2.6} />
      </Pressable>
      <Pressable
        accessibilityLabel={labels.version}
        accessibilityRole="button"
        onPress={onVersion}
        style={[bibleTopBarStyles.outlined, bibleTopBarStyles.version]}
      >
        <Text style={bibleTopBarStyles.versionText}>{version}</Text>
      </Pressable>
      <Pressable
        accessibilityLabel={labels.search}
        accessibilityRole="button"
        onPress={onSearch}
        style={[bibleTopBarStyles.outlined, bibleTopBarStyles.round]}
      >
        <Icon name="search" size={18} strokeWidth={2.4} />
      </Pressable>
      <Pressable
        accessibilityLabel={labels.textSize}
        accessibilityRole="button"
        onPress={onTextSize}
        style={[bibleTopBarStyles.outlined, bibleTopBarStyles.round]}
      >
        <Text style={bibleTopBarStyles.sizeText}>Aa</Text>
      </Pressable>
    </View>
  );
}
