import { StyleSheet, Text, View } from 'react-native';
import { challengeColors, font } from '../../theme';
import { Icon } from '../Icon';

interface GraceNoticeProps {
  title: string;
  text: string;
}

const graceNoticeStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: challengeColors.sun,
    backgroundColor: challengeColors.sunTint,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  icon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: challengeColors.sun,
  },
  body: { flex: 1, gap: 4 },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 15 },
  text: {
    ...font.semibold,
    color: challengeColors.ink,
    fontSize: 14,
    lineHeight: 21,
  },
});

/** The "salvada de gracia" told in the gospel's tone: that it is available, covers a day or is gone. */
export function GraceNotice({
  title,
  text,
}: GraceNoticeProps): React.JSX.Element {
  return (
    <View accessible style={graceNoticeStyles.container}>
      <View style={graceNoticeStyles.icon}>
        <Icon
          color={challengeColors.ink}
          name="shield"
          size={20}
          strokeWidth={2.4}
        />
      </View>
      <View style={graceNoticeStyles.body}>
        <Text accessibilityRole="header" style={graceNoticeStyles.title}>
          {title}
        </Text>
        <Text style={graceNoticeStyles.text}>{text}</Text>
      </View>
    </View>
  );
}
