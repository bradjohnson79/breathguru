import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect, type Href } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HealthNotice } from '../../components/HealthNotice';
import { Thumb } from '../../components/Thumb';
import { Emblem } from '../../components/ui';
import { getExercise, type Exercise } from '../../data';
import { pickLine } from '../../data/gurus';
import { loadStats, recentSessions, type Stats } from '../../db/database';
import { WORLDS } from '../../scenes/journey/worlds';
import { useAppState } from '../../state/AppState';
import { colors, levelLabel } from '../../theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 5 ? 'Peaceful night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

/** The four practice tabs, each shown as a tile with a looping thumbnail. */
const EXPLORE: { title: string; caption: string; thumb: string; href: Href }[] = [
  { title: 'Breathwork', caption: 'Pranayama · walking · nidra', thumb: 'nadi-shodhana', href: '/breathwork' },
  { title: 'Postures', caption: '6 ways to sit and lie', thumb: 'posture-lotus', href: '/postures' },
  { title: 'Mudras', caption: '7 hand gestures', thumb: 'mudra-anjali', href: '/mudras' },
  { title: 'Mantras', caption: '6 sacred sounds', thumb: 'mantra-om', href: '/mantras' },
];

/** First run: ask for a name, so stats belong to someone. No account, nothing leaves the phone. */
function NamePrompt({ accent }: { accent: string }) {
  const { addProfile } = useAppState();
  const [name, setName] = useState('');
  const ok = name.trim().length > 0;
  return (
    <View style={[styles.panel, { marginTop: 16 }]}>
      <Text style={styles.promptTitle}>What should we call you?</Text>
      <Text style={styles.promptText}>Your sessions and stats stay under your name, on this phone only. No sign-up.</Text>
      <View style={styles.inputRow}>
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
        <Pressable onPress={() => ok && addProfile(name)} style={[styles.save, { backgroundColor: accent, opacity: ok ? 1 : 0.4 }]} accessibilityRole="button">
          <Text style={styles.saveText}>Save</Text>
        </Pressable>
      </View>
    </View>
  );
}

function IconButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityLabel={label} style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.6 }]}>
      <Ionicons name={icon} size={20} color={colors.text} />
    </Pressable>
  );
}

export default function Home() {
  const insets = useSafeAreaInsets();
  const db = useSQLiteContext();
  const { guru, settings, ready, historyVersion, update, profile } = useAppState();
  const [stats, setStats] = useState<Stats>({ sessions: 0, minutes: 0, streakDays: 0 });
  const [last, setLast] = useState<Exercise | undefined>();
  const accent = guru.theme.accent;

  useFocusEffect(
    useCallback(() => {
      loadStats(db, profile?.id ?? null).then(setStats).catch(() => {});
      recentSessions(db, 1, profile?.id ?? null)
        .then((r) => setLast(getExercise(r[0]?.exercise_id)))
        .catch(() => {});
    }, [db, historyVersion, profile]),
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient colors={[accent + '33', colors.bg + '00']} style={[StyleSheet.absoluteFill, { height: 340 }]} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 14, paddingBottom: 120, paddingHorizontal: 18 }} showsVerticalScrollIndicator={false}>
        <View style={styles.topRow}>
          <View>
            <Text style={styles.kicker}>{greeting().toUpperCase()}</Text>
            <Text style={styles.brand}>{profile ? profile.name : '3D Prana Guru'}</Text>
          </View>
          <View style={{ flexDirection: 'row' }}>
            <IconButton icon="book-outline" label="Journal" onPress={() => router.push('/history')} />
            <IconButton icon="settings-outline" label="Settings" onPress={() => router.push('/settings')} />
            <Pressable onPress={() => router.push('/profiles')} hitSlop={6} accessibilityLabel={profile ? `Profile: ${profile.name}` : 'Profiles'}>
              <View style={[styles.avatar, { backgroundColor: accent }]}>
                <Text style={styles.avatarText}>{profile ? profile.name.slice(0, 1).toUpperCase() : '+'}</Text>
              </View>
            </Pressable>
          </View>
        </View>

        <Pressable onPress={() => router.push('/gurus')} style={({ pressed }) => pressed && { opacity: 0.85 }}>
          <LinearGradient colors={[accent + '40', colors.card]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.hero, { borderColor: accent + '55' }]}>
            <Thumb id="dirgha" guruId={guru.id} size={92} radius={22} />
            <View style={{ flex: 1, marginLeft: 14 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Emblem glyph={guru.emblem} color={accent} size={22} />
                <Text style={styles.heroName}>{guru.name}</Text>
              </View>
              <Text style={styles.heroLine} numberOfLines={3}>
                “{pickLine(guru.lines.welcome, new Date().getDate())}”
              </Text>
              <Text style={[styles.change, { color: accent }]}>Change guru</Text>
            </View>
          </LinearGradient>
        </Pressable>

        {ready && !profile && <NamePrompt accent={accent} />}

        <View style={styles.stats}>
          <Stat icon="leaf" value={stats.sessions} label="Sessions" accent={accent} />
          <View style={styles.divider} />
          <Stat icon="time" value={stats.minutes} label="Minutes" accent={accent} />
          <View style={styles.divider} />
          <Stat icon="flame" value={stats.streakDays} label="Day streak" accent={accent} />
        </View>

        {last && (
          <Pressable onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: last.id } })} style={({ pressed }) => [styles.panel, styles.continue, pressed && { opacity: 0.85 }]}>
            <Thumb id={last.id} guruId={guru.id} size={52} radius={14} />
            <View style={{ flex: 1, marginLeft: 12 }}>
              <Text style={styles.small}>Continue</Text>
              <Text style={styles.continueName} numberOfLines={1}>{last.name}</Text>
            </View>
            <View style={[styles.play, { backgroundColor: accent }]}>
              <Ionicons name="play" size={16} color={colors.bg} style={{ marginLeft: 2 }} />
            </View>
          </Pressable>
        )}

        <Text style={styles.section}>Your level</Text>
        <View style={styles.segment}>
          {(['beginner', 'intermediate', 'advanced'] as const).map((l) => {
            const on = settings.level === l;
            return (
              <Pressable key={l} onPress={() => update('level', l)} style={[styles.segItem, on && { backgroundColor: accent }]} accessibilityState={{ selected: on }}>
                <Text style={[styles.segText, on && { color: colors.bg }]}>{levelLabel[l]}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.hint}>Each practice opens on the breath cycle for your level.</Text>

        <Text style={styles.section}>Your world</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ paddingHorizontal: 18 }}>
          {[{ id: 'journey', name: 'Journey', sub: 'Flow through all', cols: ['#3b2a63', '#ffb37a', '#2f6fb0', '#101c33', '#5b2a8a', '#140c30'] }, ...WORLDS.map((w, i) => ({ id: String(i), name: w.name, sub: 'Stay here', cols: [w.skyTop, w.skyHorizon, w.skyBottom] }))].map((w) => {
            const on = settings.world === w.id;
            return (
              <Pressable key={w.id} onPress={() => update('world', w.id)} accessibilityState={{ selected: on }} style={[styles.world, on && { borderColor: accent }]}>
                <LinearGradient colors={w.cols as [string, string, ...string[]]} start={{ x: 0, y: 0 }} end={{ x: w.id === 'journey' ? 1 : 0, y: 1 }} style={StyleSheet.absoluteFill} />
                {w.name === 'Crystal Cave' && <View style={styles.newBadge}><Text style={styles.newText}>NEW</Text></View>}
                <View style={styles.worldText}>
                  <Text style={styles.worldName} numberOfLines={1}>{w.name}</Text>
                  <Text style={styles.worldSub}>{on ? 'Selected' : w.sub}</Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        <Text style={styles.section}>Explore</Text>
        <View style={styles.grid}>
          {EXPLORE.map((t) => (
            <Pressable key={t.title} onPress={() => router.navigate(t.href)} style={({ pressed }) => [styles.tile, pressed && { transform: [{ scale: 0.98 }] }]}>
              <Thumb id={t.thumb} guruId={guru.id} size={200} radius={0} style={styles.tileThumb} />
              <LinearGradient colors={['transparent', 'rgba(11,10,26,0.92)']} style={styles.tileShade} />
              <View style={styles.tileText}>
                <Text style={styles.tileTitle}>{t.title}</Text>
                <Text style={styles.tileCaption}>{t.caption}</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
      {ready && !settings.acceptedNotice && <HealthNotice />}
    </View>
  );
}

function Stat({ icon, value, label, accent }: { icon: IconName; value: number; label: string; accent: string }) {
  return (
    <View style={styles.stat}>
      <Ionicons name={icon} size={16} color={accent} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 },
  kicker: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1.4 },
  brand: { color: colors.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.5, marginTop: 2 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.07)', marginLeft: 8 },
  avatar: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', marginLeft: 8 },
  avatarText: { color: colors.bg, fontSize: 16, fontWeight: '800' },
  hero: { flexDirection: 'row', alignItems: 'center', padding: 14, borderRadius: 26, borderWidth: StyleSheet.hairlineWidth },
  heroName: { color: colors.text, fontSize: 18, fontWeight: '800', marginLeft: 8 },
  heroLine: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 6 },
  change: { fontSize: 13, fontWeight: '700', marginTop: 8 },
  panel: { backgroundColor: colors.card, borderRadius: 22, padding: 16, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.06)' },
  promptTitle: { color: colors.text, fontSize: 17, fontWeight: '700' },
  promptText: { color: colors.muted, fontSize: 14, marginTop: 4, lineHeight: 20 },
  inputRow: { flexDirection: 'row', marginTop: 12, alignItems: 'center' },
  input: { flex: 1, flexBasis: 0, minWidth: 0, color: colors.text, fontSize: 16, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 11, backgroundColor: colors.bg },
  save: { marginLeft: 10, borderRadius: 14, paddingHorizontal: 18, paddingVertical: 11 },
  saveText: { color: colors.bg, fontWeight: '800', fontSize: 15 },
  stats: { flexDirection: 'row', alignItems: 'center', marginTop: 16, backgroundColor: colors.card, borderRadius: 22, paddingVertical: 14, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.06)' },
  stat: { flex: 1, alignItems: 'center' },
  divider: { width: StyleSheet.hairlineWidth, height: 36, backgroundColor: colors.border },
  statValue: { color: colors.text, fontSize: 22, fontWeight: '800', marginTop: 4 },
  statLabel: { color: colors.faint, fontSize: 12, marginTop: 1 },
  continue: { flexDirection: 'row', alignItems: 'center', marginTop: 12, padding: 12 },
  small: { color: colors.faint, fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  continueName: { color: colors.text, fontSize: 16, fontWeight: '700', marginTop: 2 },
  play: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  section: { color: colors.text, fontSize: 20, fontWeight: '800', marginTop: 26, marginBottom: 10, letterSpacing: -0.2 },
  segment: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: 16, padding: 4 },
  segItem: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 12 },
  segText: { color: colors.muted, fontSize: 14, fontWeight: '700' },
  hint: { color: colors.faint, fontSize: 13, marginTop: 8 },
  world: { width: 118, height: 92, borderRadius: 18, overflow: 'hidden', marginRight: 10, borderWidth: 2, borderColor: 'transparent' },
  worldText: { position: 'absolute', left: 10, right: 8, bottom: 8 },
  worldName: { color: '#fff', fontSize: 14, fontWeight: '800', textShadowColor: 'rgba(0,0,0,0.6)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  worldSub: { color: 'rgba(255,255,255,0.8)', fontSize: 11, fontWeight: '600', marginTop: 1 },
  newBadge: { position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 6, paddingHorizontal: 5, paddingVertical: 1 },
  newText: { color: '#140c30', fontSize: 9, fontWeight: '900', letterSpacing: 0.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  tile: { width: '48.5%', aspectRatio: 0.86, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.card, marginBottom: 12 },
  tileThumb: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%', borderWidth: 0 },
  tileShade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' },
  tileText: { position: 'absolute', left: 14, right: 14, bottom: 12 },
  tileTitle: { color: colors.text, fontSize: 17, fontWeight: '800' },
  tileCaption: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
