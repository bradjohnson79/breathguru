import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';

import { useAppState } from '../../state/AppState';
import { colors } from '../../theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const TABS: { name: string; title: string; icon: IconName; active: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home-outline', active: 'home' },
  { name: 'breathwork', title: 'Breathwork', icon: 'leaf-outline', active: 'leaf' },
  { name: 'postures', title: 'Postures', icon: 'body-outline', active: 'body' },
  { name: 'mudras', title: 'Mudras', icon: 'hand-left-outline', active: 'hand-left' },
  { name: 'mantras', title: 'Mantras', icon: 'musical-notes-outline', active: 'musical-notes' },
];

export default function TabLayout() {
  const { guru } = useAppState();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: guru.theme.accent,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: styles.bar,
        tabBarLabelStyle: styles.label,
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {TABS.map((t) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: ({ color, focused }) => <Ionicons name={focused ? t.active : t.icon} size={22} color={color as string} />,
          }}
        />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: '#100E22',
    borderTopColor: 'rgba(255,255,255,0.06)',
    borderTopWidth: StyleSheet.hairlineWidth,
    height: Platform.OS === 'web' ? 64 : undefined,
    paddingTop: 6,
  },
  label: { fontSize: 11, fontWeight: '600', letterSpacing: 0.2 },
});
