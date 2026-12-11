import { StatusBar } from 'expo-status-bar';
import type { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { challengeColors } from '../../../theme';

interface ScreenProps {
  /** `false` under a native header, which already clears the status bar. */
  clearStatusBar?: boolean;
}

const SCREEN_PADDING = 20;
const SCREEN_BOTTOM_SPACE = 32;

const screenStyles = StyleSheet.create({
  container: { flexGrow: 1, backgroundColor: challengeColors.paper },
  content: { gap: 24, paddingHorizontal: SCREEN_PADDING },
});

/** A scrolling page on the challenge's paper background; Android draws edge to edge. */
export function Screen({
  children,
  clearStatusBar = true,
}: PropsWithChildren<ScreenProps>): React.JSX.Element {
  const { top, bottom } = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={[
        screenStyles.content,
        {
          paddingTop: clearStatusBar ? top + SCREEN_PADDING : SCREEN_PADDING,
          paddingBottom: bottom + SCREEN_BOTTOM_SPACE,
        },
      ]}
      style={screenStyles.container}
    >
      <StatusBar style="dark" />
      {children}
    </ScrollView>
  );
}
