// Menu bawah (tab bar)
import type { Tabs } from 'expo-router';
import type { ComponentProps, ComponentType } from 'react';
import { Text, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, F } from '@/theme';

type TabOptions = Exclude<ComponentProps<typeof Tabs>['screenOptions'], ((...a: never[]) => unknown) | undefined>;

export function useTabOptions(): TabOptions {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 16);
  return {
    headerShown: false,
    tabBarActiveTintColor: C.brand,
    tabBarInactiveTintColor: C.muted,
    tabBarStyle: {
      backgroundColor: C.surface,
      borderTopColor: C.divider,
      borderTopWidth: 1,
      height: 64 + bottom,
      paddingTop: 8,
      paddingBottom: bottom,
      paddingHorizontal: 6,
      elevation: 0,
    },
    tabBarIconStyle: { marginBottom: 2 },
    tabBarBadgeStyle: { backgroundColor: C.brand, fontFamily: F.semibold, fontSize: 10, minWidth: 16, height: 16, lineHeight: 16 },
    sceneStyle: { backgroundColor: C.bg },
    tabBarLabel: ({ focused, color, children }: { focused: boolean; color: ColorValue; children: string }) => (
      <Text style={{ fontFamily: focused ? F.semibold : F.medium, fontSize: 11, color }}>{children}</Text>
    ),
  };
}

export function tabIcon(Icon: ComponentType<{ size?: number; color?: string }>) {
  function TabIcon({ color }: { color: ColorValue; focused: boolean }) {
    return <Icon size={22} color={String(color)} />;
  }
  return TabIcon;
}
