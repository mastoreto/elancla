import type { ChallengeIconName } from '@ancla/site-ui/challengeIcons';
import type { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { challengeColors, font, shadows } from '../../theme';
import { Icon } from '../Icon';

type TabBarProps = Parameters<
  NonNullable<ComponentProps<typeof Tabs>['tabBar']>
>[0];

/** The icon of each tab route, as in the design. */
const TAB_ICONS: Readonly<Record<string, ChallengeIconName>> = {
  index: 'home',
  lecturas: 'readings',
  biblia: 'bible',
  ranking: 'trophy',
  progreso: 'chart',
};

const IDLE_COLOR = 'rgba(255,250,240,0.72)';
const BAR_BOTTOM = 16;

const tabBarStyles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
  },
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderRadius: 28,
    backgroundColor: challengeColors.ink,
    padding: 8,
    ...shadows.tabBar,
  },
  tab: {
    minWidth: 62,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 20,
  },
  active: { backgroundColor: challengeColors.sky },
  label: { ...font.bold, fontSize: 11, letterSpacing: 0.1, color: IDLE_COLOR },
  labelActive: { color: challengeColors.ink },
});

/** Height the screens leave free under their content for the floating bar. */
export const TAB_BAR_SPACE = 72 + BAR_BOTTOM + 16;

/** The dark floating pill of tabs: the current one lights up in sky. */
export function TabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: TabBarProps): React.JSX.Element {
  const { bottom } = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={[tabBarStyles.container, { paddingBottom: bottom + BAR_BOTTOM }]}
    >
      <View accessibilityRole="tablist" style={tabBarStyles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const title = descriptors[route.key]?.options.title ?? route.name;
          const onPress = (): void => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable
              accessibilityLabel={title}
              accessibilityRole="tab"
              accessibilityState={{ selected: focused }}
              key={route.key}
              onPress={onPress}
              style={[tabBarStyles.tab, focused && tabBarStyles.active]}
            >
              <Icon
                color={focused ? challengeColors.ink : IDLE_COLOR}
                name={TAB_ICONS[route.name] ?? 'home'}
              />
              <Text
                style={[
                  tabBarStyles.label,
                  focused && tabBarStyles.labelActive,
                ]}
              >
                {title}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
