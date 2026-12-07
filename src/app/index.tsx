import { router, useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExerciseCard } from '../components/ExerciseCard';
import { HealthNotice } from '../components/HealthNotice';
import { Button, Card, Emblem, Pill, SectionTitle } from '../components/ui';
import { CATEGORIES, EXERCISES, type Category } from '../data';
import { pickLine } from '../data/gurus';
import { loadStats, type Stats } from '../db/database';
import { useAppState } from '../state/AppState';
import { colors, levelLabel } from '../theme';

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 5 ? 'Peaceful night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** First run: ask for a name, so stats belong to someone. No account, nothing leaves the phone. */
function NamePrompt({ accent }: { accent: string }) {
  const { addProfile } = useAppState();
  const [name, setName] = useState('');
  const ok = name.trim().length > 0;
  return (
    <Card style={{ marginTop: 14 }}>
      <Text style={styles.promptTitle}>What should we call you?</Text>
      <Text style={styles.promptText}>Your sessions and stats are kept under your name, on this phone only. No sign-up.</Text>
      <View style={{ flexDirection: 'row', marginTop: 12, alignItems: 'center' }}>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Your name"
          placeholderTextColor={colors.faint}
          style={styles.input}
          returnKeyType="done"
          maxLength={30}
          onSubmitEditing={() => ok && addProfile(name)}
        />
        <Button label="Save" color={accent} disabled={!ok} onPress={() => addProfile(name)} style={{ marginLeft: 10, paddingVertical: 10, opacity: ok ? 1 : 0.4 }} />
      </View>
    </Card>
  );
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const db = useSQLiteContext();
  const { guru, favorites, toggleFavorite, settings, ready, historyVersion, update, profile } = useAppState();
  const [filter, setFilter] = useState<Category | 'all' | 'favorites'>('all');
  const [stats, setStats] = useState<Stats>({ sessions: 0, minutes: 0, streakDays: 0 });

  useFocusEffect(
    useCallback(() => {
      loadStats(db, profile?.id ?? null).then(setStats).catch(() => {});
    }, [db, historyVersion, profile]),
  );

  const list = useMemo(
    () =>
      EXERCISES.filter((e) => (filter === 'all' ? true : filter === 'favorites' ? favorites.has(e.id) : e.category === filter)),
    [filter, favorites],
  );
  const accent = guru.theme.accent;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 16, paddingBottom: insets.bottom + 40, paddingHorizontal: 20 }}>
        <View style={styles.topRow}>
          <Text style={styles.brand}>Breath Guru</Text>
          <View style={{ flexDirection: 'row' }}>
            <Pressable onPress={() => router.push('/profiles')} hitSlop={8} accessibilityLabel={profile ? `Profile: ${profile.name}` : 'Profiles'}>
              <View style={[styles.avatar, { borderColor: accent }]}>
                <Text style={[styles.avatarText, { color: accent }]}>{profile ? profile.name.slice(0, 1).toUpperCase() : '+'}</Text>
              </View>
            </Pressable>
            <Pressable onPress={() => router.push('/history')} hitSlop={8}>
              <Text style={styles.link}>Journal</Text>
            </Pressable>
            <Pressable onPress={() => router.push('/settings')} hitSlop={8}>
              <Text style={[styles.link, { marginLeft: 18 }]}>Settings</Text>
            </Pressable>
          </View>
        </View>

        <Pressable onPress={() => router.push('/gurus')}>
          <Card style={[styles.guruCard, { borderColor: accent + '55' }]}>
            <Emblem glyph={guru.emblem} color={accent} size={56} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.greeting}>
                {greeting()}
                {profile ? `, ${profile.name}` : ''}
              </Text>
              <Text style={styles.guruLine}>
                {guru.name}: “{pickLine(guru.lines.welcome, new Date().getDate())}”
              </Text>
              <Text style={[styles.change, { color: accent }]}>Change guru ›</Text>
            </View>
          </Card>
        </Pressable>

        {ready && !profile && <NamePrompt accent={accent} />}

        <View style={styles.stats}>
          <Stat value={stats.sessions} label="sessions" />
          <Stat value={stats.minutes} label="minutes" />
          <Stat value={stats.streakDays} label="day streak" />
        </View>

        <SectionTitle>Your level</SectionTitle>
        <View style={styles.chips}>
          {(['beginner', 'intermediate', 'advanced'] as const).map((l) => (
            <Pill key={l} label={levelLabel[l]} active={settings.level === l} color={accent} onPress={() => update('level', l)} />
          ))}
        </View>
        <Text style={styles.levelHint}>Every practice opens on the breath cycle for your level. You can still pick another level inside each practice.</Text>

        <SectionTitle>Practices</SectionTitle>
        <View style={styles.chips}>
          {CATEGORIES.map((c) => (
            <Pill key={c.id} label={c.label} active={filter === c.id} color={accent} onPress={() => setFilter(c.id)} />
          ))}
          <Pill label={'♥ Favourites'} active={filter === 'favorites'} color={accent} onPress={() => setFilter('favorites')} />
        </View>

        {list.map((e) => (
          <ExerciseCard key={e.id} exercise={e} accent={accent} favorite={favorites.has(e.id)} onToggleFavorite={() => toggleFavorite(e.id)} />
        ))}
        {list.length === 0 && <Text style={styles.empty}>Tap the heart on any practice to save it here.</Text>}
      </ScrollView>
      {ready && !settings.acceptedNotice && <HealthNotice />}
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  promptTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  promptText: { color: colors.muted, fontSize: 14, marginTop: 4, lineHeight: 20 },
  input: { flex: 1, flexBasis: 0, minWidth: 0, color: colors.text, fontSize: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: colors.bg },
  levelHint: { color: colors.muted, fontSize: 13, lineHeight: 18, marginTop: 8 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  brand: { color: colors.text, fontSize: 28, fontWeight: '800', letterSpacing: 0.5 },
  link: { color: colors.muted, fontSize: 15, fontWeight: '600' },
  avatar: { width: 26, height: 26, borderRadius: 13, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginRight: 18, marginTop: -3 },
  avatarText: { fontSize: 13, fontWeight: '800' },
  guruCard: { flexDirection: 'row', alignItems: 'center' },
  greeting: { color: colors.text, fontSize: 20, fontWeight: '700' },
  guruLine: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 4 },
  change: { fontSize: 13, fontWeight: '700', marginTop: 8 },
  stats: { flexDirection: 'row', marginTop: 14 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 12, marginHorizontal: 4, backgroundColor: colors.card, borderRadius: 14 },
  statValue: { color: colors.text, fontSize: 22, fontWeight: '800' },
  statLabel: { color: colors.faint, fontSize: 12, marginTop: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  empty: { color: colors.faint, textAlign: 'center', marginTop: 24 },
});
