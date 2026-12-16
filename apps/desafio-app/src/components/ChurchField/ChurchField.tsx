import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
} from 'react-native';
import { challengeColors, font } from '../../theme';

interface ChurchFieldProps
  extends Pick<
    TextInputProps,
    | 'autoCapitalize'
    | 'autoComplete'
    | 'keyboardType'
    | 'maxLength'
    | 'multiline'
    | 'placeholder'
  > {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}

const churchFieldStyles = StyleSheet.create({
  field: { gap: 6 },
  label: { ...font.bold, color: challengeColors.ink, fontSize: 14 },
  input: {
    ...font.semibold,
    minHeight: 48,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(31,42,48,0.16)',
    backgroundColor: challengeColors.paper,
    color: challengeColors.ink,
    fontSize: 15,
    paddingHorizontal: 14,
  },
  multiline: { minHeight: 96, paddingTop: 12, textAlignVertical: 'top' },
});

/** A labeled text field in the style of the account form, for the church screens. */
export function ChurchField({
  label,
  value,
  onChangeText,
  multiline,
  ...input
}: ChurchFieldProps): React.JSX.Element {
  return (
    <View style={churchFieldStyles.field}>
      <Text style={churchFieldStyles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholderTextColor={challengeColors.inkMuted}
        style={[
          churchFieldStyles.input,
          multiline ? churchFieldStyles.multiline : null,
        ]}
        value={value}
        {...input}
      />
    </View>
  );
}
