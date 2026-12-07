import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, SectionTitle } from '../components/ui';
import { loadStats, type Profile, type Stats } from '../db/database';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';

/** Who is practising: pick a person, add one, rename or remove. No login; all on this phone. */
export default function Profiles() {
  const db = useSQLiteContext();
  const { profiles, profile, selectProfile, addProfile, renameProfile, removeProfile, guru, historyVersion } = useAppState();
  const [stats, setStats] = useState<Record<number, Stats>>({});
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [confirm, setConfirm] = useState<number | null>(null);
  const accent = guru.theme.accent;

  useEffect(() => {
    Promise.all(profiles.map(async (p) => [p.id, await loadStats(db, p.id)] as const))
      .then((rows) => setStats(Object.fromEntries(rows)))
      .catch(() => {});
  }, [db, profiles, historyVersion]);

  const choose = (p: Profile) => {
    selectProfile(p.id);
    router.back();
  };
  const add = async () => {
    if (!name.trim()) return;
    await addProfile(name);
    setName('');
    router.back();
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
      {profiles.length > 0 && <SectionTitle>Who's breathing today?</SectionTitle>}
      {profiles.map((p) => {
        const st = stats[p.id];
        const active = profile?.id === p.id;
        return (
          <Card key={p.id} style={[styles.card, active && { borderColor: accent }]}>
            {editing === p.id ? (
              <View style={styles.row}>
                <TextInput value={editName} onChangeText={setEditName} style={styles.input} autoFocus maxLength={30} />
                <Button
                  label="Save"
                  color={accent}
                  onPress={async () => {
                    if (editName.trim()) await renameProfile(p.id, editName);
                    setEditing(null);
                  }}
                  style={styles.small}
                />
              </View>
            ) : (
              <Pressable onPress={() => choose(p)} style={styles.row}>
                <View style={[styles.avatar, { backgroundColor: active ? accent : colors.cardHigh }]}>
                  <Text style={[styles.initial, { color: active ? colors.bg : colors.text }]}>{p.name.slice(0, 1).toUpperCase()}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={styles.name}>{p.name}</Text>
                  <Text style={styles.meta}>
                    {st ? `${st.sessions} sessions · ${st.minutes} min · ${st.streakDays} day streak` : ' '}
                  </Text>
                </View>
                {active && <Text style={[styles.badge, { color: accent }]}>Active</Text>}
              </Pressable>
            )}
            {editing !== p.id && (
              <View style={styles.actions}>
                {confirm === p.id ? (
                  <>
                    <Text style={styles.warn}>Remove {p.name} and their sessions?</Text>
                    <Pressable onPress={() => removeProfile(p.id).then(() => setConfirm(null))} hitSlop={8}>
                      <Text style={[styles.action, { color: '#ffb4a8' }]}>Remove</Text>
                    </Pressable>
                    <Pressable onPress={() => setConfirm(null)} hitSlop={8}>
                      <Text style={styles.action}>Keep</Text>
                    </Pressable>
                  </>
                ) : (
                  <>
                    <Pressable
                      onPress={() => {
                        setEditing(p.id);
                        setEditName(p.name);
                      }}
                      hitSlop={8}
                    >
                      <Text style={styles.action}>Rename</Text>
                    </Pressable>
                    <Pressable onPress={() => setConfirm(p.id)} hitSlop={8}>
                      <Text style={styles.action}>Remove</Text>
                    </Pressable>
                  </>
                )}
              </View>
            )}
          </Card>
        );
      })}

      <SectionTitle>{profiles.length ? 'Add a person' : 'Your name'}</SectionTitle>
      <Card>
        <View style={styles.row}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Name"
            placeholderTextColor={colors.faint}
            style={styles.input}
            maxLength={30}
            returnKeyType="done"
            onSubmitEditing={add}
          />
          <Button label="Add" color={accent} onPress={add} disabled={!name.trim()} style={[styles.small, !name.trim() && { opacity: 0.4 }]} />
        </View>
        <Text style={styles.hint}>Each person gets their own sessions, minutes, streak and journal. Everything stays on this phone; there is no account.</Text>
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center' },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  initial: { fontSize: 19, fontWeight: '800' },
  name: { color: colors.text, fontSize: 17, fontWeight: '700' },
  meta: { color: colors.muted, fontSize: 13, marginTop: 3 },
  badge: { fontSize: 13, fontWeight: '700' },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 18, marginTop: 10 },
  action: { color: colors.muted, fontSize: 14, fontWeight: '600' },
  warn: { color: colors.text, fontSize: 13, flex: 1 },
  input: { flex: 1, flexBasis: 0, minWidth: 0, color: colors.text, fontSize: 16, borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, backgroundColor: colors.bg },
  small: { marginLeft: 10, paddingVertical: 10, paddingHorizontal: 18 },
  hint: { color: colors.faint, fontSize: 13, marginTop: 10, lineHeight: 18 },
});
