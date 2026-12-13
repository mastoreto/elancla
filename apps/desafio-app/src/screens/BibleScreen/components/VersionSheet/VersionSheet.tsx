import { BIBLE_VERSIONS, type BibleVersion } from '@ancla/content/bibleBooks';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../../../components/Icon';
import { RoundButton } from '../../../../components/ui';
import { challengeColors, font } from '../../../../theme';

interface VersionSheetProps {
  visible: boolean;
  value: BibleVersion;
  onChange: (version: BibleVersion) => void;
  onClose: () => void;
  names: Record<BibleVersion, string>;
  notes: Record<BibleVersion, string>;
  /** The chosen verse in each version, once loaded. */
  compare: {
    title: string;
    note: string;
    texts: Partial<Record<BibleVersion, string>>;
  } | null;
  labels: { title: string; close: string };
}

const SCRIM = 'rgba(31,42,48,0.55)';

const versionSheetStyles = StyleSheet.create({
  scrim: { flex: 1, justifyContent: 'flex-end', backgroundColor: SCRIM },
  sheet: {
    maxHeight: '88%',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    backgroundColor: challengeColors.paper,
    boxShadow: '0 -10px 30px rgba(31,42,48,0.25)',
  },
  content: { gap: 16, paddingHorizontal: 16, paddingTop: 10 },
  handle: {
    alignSelf: 'center',
    width: 44,
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(31,42,48,0.2)',
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  title: {
    ...font.display,
    color: challengeColors.ink,
    fontSize: 26,
    lineHeight: 30,
  },
  options: { gap: 8 },
  option: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: challengeColors.surface,
    paddingVertical: 10,
    paddingLeft: 10,
    paddingRight: 14,
  },
  optionOn: {
    borderColor: challengeColors.ink,
    backgroundColor: challengeColors.skyTint,
  },
  chip: {
    minWidth: 64,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: challengeColors.sunTint,
    paddingHorizontal: 8,
  },
  chipOn: { backgroundColor: challengeColors.sky },
  code: { ...font.extrabold, color: challengeColors.ink, fontSize: 13 },
  text: { flex: 1, gap: 2 },
  name: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  note: { ...font.semibold, color: challengeColors.bark, fontSize: 12 },
  check: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: challengeColors.sky,
  },
  hidden: { opacity: 0 },
  compare: {
    gap: 12,
    borderRadius: 24,
    backgroundColor: challengeColors.surface,
    padding: 16,
  },
  compareHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
  },
  compareTitle: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  compareNote: { ...font.bold, color: challengeColors.bark, fontSize: 12 },
  compareRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  compareCode: {
    ...font.extrabold,
    width: 58,
    color: challengeColors.ink,
    fontSize: 12,
    paddingTop: 3,
  },
  compareText: {
    ...font.regular,
    flex: 1,
    color: challengeColors.ink,
    fontSize: 15,
    lineHeight: 23,
  },
});

/** The bottom sheet to pick the version, comparing the chosen verse in all of them. */
export function VersionSheet({
  visible,
  value,
  onChange,
  onClose,
  names,
  notes,
  compare,
  labels,
}: VersionSheetProps): React.JSX.Element {
  const { bottom } = useSafeAreaInsets();
  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={versionSheetStyles.scrim}>
        <Pressable
          accessibilityLabel={labels.close}
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View accessibilityViewIsModal style={versionSheetStyles.sheet}>
          <ScrollView
            contentContainerStyle={[
              versionSheetStyles.content,
              { paddingBottom: bottom + 28 },
            ]}
          >
            <View style={versionSheetStyles.handle} />
            <View style={versionSheetStyles.head}>
              <Text accessibilityRole="header" style={versionSheetStyles.title}>
                {labels.title}
              </Text>
              <RoundButton
                icon="close"
                iconSize={16}
                label={labels.close}
                onPress={onClose}
                size={40}
                strokeWidth={2.6}
                tone="quiet"
              />
            </View>
            <View
              accessibilityRole="radiogroup"
              style={versionSheetStyles.options}
            >
              {BIBLE_VERSIONS.map((version) => {
                const on = version === value;
                return (
                  <Pressable
                    accessibilityRole="radio"
                    accessibilityState={{ checked: on }}
                    key={version}
                    onPress={() => {
                      onChange(version);
                      onClose();
                    }}
                    style={[
                      versionSheetStyles.option,
                      on && versionSheetStyles.optionOn,
                    ]}
                  >
                    <View
                      style={[
                        versionSheetStyles.chip,
                        on && versionSheetStyles.chipOn,
                      ]}
                    >
                      <Text style={versionSheetStyles.code}>{version}</Text>
                    </View>
                    <View style={versionSheetStyles.text}>
                      <Text style={versionSheetStyles.name}>
                        {names[version]}
                      </Text>
                      <Text style={versionSheetStyles.note}>
                        {notes[version]}
                      </Text>
                    </View>
                    <View
                      style={[
                        versionSheetStyles.check,
                        !on && versionSheetStyles.hidden,
                      ]}
                    >
                      <Icon name="check" size={14} strokeWidth={3.2} />
                    </View>
                  </Pressable>
                );
              })}
            </View>
            {compare ? (
              <View style={versionSheetStyles.compare}>
                <View style={versionSheetStyles.compareHead}>
                  <Text style={versionSheetStyles.compareTitle}>
                    {compare.title}
                  </Text>
                  <Text style={versionSheetStyles.compareNote}>
                    {compare.note}
                  </Text>
                </View>
                {BIBLE_VERSIONS.map((version) =>
                  compare.texts[version] ? (
                    <View key={version} style={versionSheetStyles.compareRow}>
                      <Text style={versionSheetStyles.compareCode}>
                        {version}
                      </Text>
                      <Text style={versionSheetStyles.compareText}>
                        {compare.texts[version]}
                      </Text>
                    </View>
                  ) : null
                )}
              </View>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
