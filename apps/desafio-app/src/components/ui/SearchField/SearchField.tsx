import { StyleSheet, TextInput, View } from 'react-native';
import { challengeColors, font, radii } from '../../../theme';
import { Icon } from '../../Icon';

interface SearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  height?: number;
}

const searchFieldStyles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: radii.pill,
    backgroundColor: challengeColors.surface,
    paddingHorizontal: 16,
    boxShadow: '0 2px 8px rgba(31,42,48,0.08)',
  },
  input: {
    ...font.semibold,
    flex: 1,
    color: challengeColors.ink,
    fontSize: 15,
    paddingVertical: 0,
  },
});

/** The white rounded search box with its magnifier. */
export function SearchField({
  value,
  onChange,
  placeholder,
  height = 48,
}: SearchFieldProps): React.JSX.Element {
  return (
    <View style={[searchFieldStyles.container, { height }]}>
      <Icon
        color={challengeColors.bark}
        name="search"
        size={18}
        strokeWidth={2.2}
      />
      <TextInput
        accessibilityLabel={placeholder}
        autoCorrect={false}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={challengeColors.bark}
        returnKeyType="search"
        style={searchFieldStyles.input}
        value={value}
      />
    </View>
  );
}
