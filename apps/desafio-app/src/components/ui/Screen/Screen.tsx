import { StatusBar } from 'expo-status-bar';
import { type PropsWithChildren, type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { challengeColors } from '../../../theme';
import { TAB_BAR_SPACE } from '../../TabBar';

interface ScreenProps {
  /** Drawn edge to edge above the content (a colored header). */
  header?: ReactNode;
  /** Floating over the bottom (a sticky action, the "you" bar of the ranking). */
  footer?: ReactNode;
  /** `true` on tab screens: leaves room for the floating tab bar. */
  tabs?: boolean;
  /** Space between the blocks of the content. */
  gap?: number;
  /** Status bar text color: `light` on dark headers. */
  statusBar?: 'dark' | 'light';
}

const SCREEN_GUTTER = 16;
const DEFAULT_GAP = 24;
const BOTTOM_SPACE = 32;
const FOOTER_SPACE = 96;
const TAB_BAR_OVERLAP = 22;
const SCROLLED_AT = 24;

const screenStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: challengeColors.paper },
  content: { paddingHorizontal: SCREEN_GUTTER },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  // Paper behind the status bar once the content scrolls under it.
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: challengeColors.paper,
  },
});

/** A scrolling page on the paper background; Android draws edge to edge. */
export function Screen({
  header,
  footer,
  tabs = false,
  gap = DEFAULT_GAP,
  statusBar = 'dark',
  children,
}: PropsWithChildren<ScreenProps>): React.JSX.Element {
  const { top, bottom } = useSafeAreaInsets();
  const [scrolled, setScrolled] = useState(false);
  const bottomSpace =
    (tabs ? TAB_BAR_SPACE : 0) +
    (footer ? FOOTER_SPACE : 0) +
    bottom +
    BOTTOM_SPACE;
  // A footer floats over the tab bar on tab screens, right on the bottom elsewhere.
  const footerOffset = tabs ? TAB_BAR_SPACE + bottom - TAB_BAR_OVERLAP : 0;
  return (
    <View style={screenStyles.container}>
      <StatusBar style={statusBar} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: bottomSpace }}
        onScroll={({ nativeEvent }) =>
          setScrolled(nativeEvent.contentOffset.y > SCROLLED_AT)
        }
        scrollEventThrottle={64}
      >
        {header ?? <View style={{ height: top }} />}
        <View style={[screenStyles.content, { gap }]}>{children}</View>
      </ScrollView>
      {scrolled ? (
        <View style={[screenStyles.backdrop, { height: top }]} />
      ) : null}
      {footer ? (
        <View style={[screenStyles.footer, { bottom: footerOffset }]}>
          {footer}
        </View>
      ) : null}
    </View>
  );
}
