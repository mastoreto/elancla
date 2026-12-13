import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../../../components/Icon';
import { Button } from '../../../../components/ui';
import { challengeColors, font } from '../../../../theme';

interface MarkReadBarProps {
  isRead: boolean;
  saving: boolean;
  failed: boolean;
  /** The passage has not been read yet (D-66): the button waits, with `labels.locked` as hint. */
  locked?: boolean;
  labels: { mark: string; read: string; saveError: string; locked?: string };
  onMark: () => void;
}

const markReadBarStyles = StyleSheet.create({
  container: {
    gap: 8,
    backgroundColor: challengeColors.paper,
    boxShadow: '0 -1px 0 rgba(31,42,48,0.08)',
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  done: {
    height: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    backgroundColor: challengeColors.skyTint,
  },
  doneText: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  error: {
    ...font.bold,
    color: challengeColors.ember,
    fontSize: 14,
    textAlign: 'center',
  },
});

/** The sticky bottom bar of a reading: mark it as read (+10), or that it is already read. */
export function MarkReadBar({
  isRead,
  saving,
  failed,
  labels,
  locked = false,
  onMark,
}: MarkReadBarProps): React.JSX.Element {
  const { bottom } = useSafeAreaInsets();
  return (
    <View style={[markReadBarStyles.container, { paddingBottom: bottom + 20 }]}>
      {failed ? (
        <Text accessibilityLiveRegion="polite" style={markReadBarStyles.error}>
          {labels.saveError}
        </Text>
      ) : null}
      {isRead ? (
        <View accessibilityLiveRegion="polite" style={markReadBarStyles.done}>
          <Icon name="check" size={20} strokeWidth={2.6} />
          <Text style={markReadBarStyles.doneText}>{labels.read}</Text>
        </View>
      ) : (
        <Button
          disabled={locked}
          icon={locked ? 'book' : 'check'}
          iconPosition="start"
          label={locked && labels.locked ? labels.locked : labels.mark}
          loading={saving}
          onPress={onMark}
          variant="sun"
        />
      )}
    </View>
  );
}
