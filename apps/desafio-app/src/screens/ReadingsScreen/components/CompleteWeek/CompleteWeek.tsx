import { type PropsWithChildren, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '../../../../components/Icon';
import { challengeColors, font } from '../../../../theme';

interface CompleteWeekProps {
  title: string;
  summary: string;
}

const completeWeekStyles = StyleSheet.create({
  container: { gap: 8 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 20,
    backgroundColor: challengeColors.sky,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  text: { flex: 1 },
  title: { ...font.extrabold, color: challengeColors.ink, fontSize: 16 },
  summary: { ...font.semibold, color: challengeColors.ink, fontSize: 13 },
  days: { gap: 8 },
});

/** A finished week folded into a sky bar; it opens to show its days. */
export function CompleteWeek({
  title,
  summary,
  children,
}: PropsWithChildren<CompleteWeekProps>): React.JSX.Element {
  const [open, setOpen] = useState(false);
  return (
    <View style={completeWeekStyles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((value) => !value)}
        style={completeWeekStyles.bar}
      >
        <Icon name="check" strokeWidth={2.6} />
        <View style={completeWeekStyles.text}>
          <Text style={completeWeekStyles.title}>{title}</Text>
          <Text style={completeWeekStyles.summary}>{summary}</Text>
        </View>
        <Icon
          name={open ? 'chevronUp' : 'chevronDown'}
          size={20}
          strokeWidth={2.4}
        />
      </Pressable>
      {open ? <View style={completeWeekStyles.days}>{children}</View> : null}
    </View>
  );
}
