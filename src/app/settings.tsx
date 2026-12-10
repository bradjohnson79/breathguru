import { Link } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { HEALTH_NOTICE } from '../components/HealthNotice';
import { HeartMonitorCard } from '../components/HeartMonitorCard';
import { Card, SectionTitle } from '../components/ui';
import type { Settings } from '../db/database';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';

const TOGGLES: { key: keyof Pick<Settings, 'voice' | 'counting' | 'haptics'>; label: string; hint: string }[] = [
  { key: 'voice', label: 'Spoken guidance', hint: 'Your guru speaks each cue and encouragement.' },
  { key: 'counting', label: 'Count aloud', hint: 'Counts the seconds of each breath and hold.' },
  { key: 'haptics', label: 'Haptic pulses', hint: 'Gentle vibrations mark each phase, so you can practise with eyes closed.' },
];

export default function SettingsScreen() {
  const { settings, update, guru } = useAppState();
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }}>
      <SectionTitle>Guidance</SectionTitle>
      <Card style={{ paddingVertical: 4 }}>
        {TOGGLES.map((t, i) => (
          <View key={t.key} style={[styles.row, i > 0 && styles.divider]}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={styles.label}>{t.label}</Text>
              <Text style={styles.hint}>{t.hint}</Text>
            </View>
            <Switch value={settings[t.key]} onValueChange={(v) => update(t.key, v)} trackColor={{ true: guru.theme.accent }} />
          </View>
        ))}
      </Card>

      <SectionTitle>Heart rate monitor</SectionTitle>
      <HeartMonitorCard />

      <SectionTitle>Your data</SectionTitle>
      <Card>
        <Text style={styles.body}>
          Everything you do in 3D Prana Guru, including your history, favourites and settings, is stored only on this device. No account, no
          internet connection and no tracking.
        </Text>
        <Link href="/privacy" style={[styles.body, { color: colors.text, fontWeight: '700', marginTop: 10 }]}>
          Read the privacy policy ›
        </Link>
      </Card>

      <SectionTitle>Health notice</SectionTitle>
      <Card>
        {HEALTH_NOTICE.map((p) => (
          <Text key={p} style={[styles.body, { marginBottom: 10 }]}>
            {p}
          </Text>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  label: { color: colors.text, fontSize: 16, fontWeight: '600' },
  hint: { color: colors.faint, fontSize: 13, marginTop: 3, lineHeight: 18 },
  body: { color: colors.muted, fontSize: 15, lineHeight: 22 },
});
