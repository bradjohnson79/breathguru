import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';

import { getExercise, getGuru } from '../data';
import { recentSessions, type SessionRecord } from '../db/database';
import { formatDuration } from '../engine/timeline';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';

export default function History() {
  const db = useSQLiteContext();
  const { historyVersion, profile } = useAppState();
  const [rows, setRows] = useState<SessionRecord[]>([]);

  useFocusEffect(
    useCallback(() => {
      recentSessions(db, 100, profile?.id ?? null).then(setRows).catch(() => {});
    }, [db, historyVersion, profile]),
  );

  return (
    <FlatList
      data={rows}
      keyExtractor={(r) => String(r.id)}
      contentContainerStyle={{ padding: 20, paddingBottom: 48 }}
      ListHeaderComponent={profile ? <Text style={styles.who}>{profile.name}'s practice</Text> : undefined}
      ListEmptyComponent={<Text style={styles.empty}>Your completed practices will appear here.</Text>}
      renderItem={({ item }) => {
        const ex = getExercise(item.exercise_id);
        const guru = getGuru(item.guru_id);
        const d = new Date(item.started_at);
        return (
          <View style={styles.row}>
            <View style={[styles.dot, { backgroundColor: item.completed ? guru.theme.accent : colors.faint }]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{ex?.name ?? item.exercise_id}</Text>
              <Text style={styles.meta}>
                {d.toLocaleDateString()} · {d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })} · with {guru.name}
              </Text>
              {item.hr_start != null && item.hr_end != null && (
                <Text style={styles.heart}>
                  ♥ {item.hr_start} → {item.hr_end} bpm{item.hr_min != null ? ` · low ${item.hr_min}` : ''}
                </Text>
              )}
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.duration}>{formatDuration(item.duration_seconds)}</Text>
              {item.rounds_planned > 0 && (
                <Text style={styles.meta}>
                  {item.rounds_completed}/{item.rounds_planned} rounds
                </Text>
              )}
            </View>
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  who: { color: colors.muted, fontSize: 14, fontWeight: '600', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 },
  empty: { color: colors.faint, textAlign: 'center', marginTop: 48, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.border },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 14 },
  name: { color: colors.text, fontSize: 16, fontWeight: '600' },
  meta: { color: colors.faint, fontSize: 13, marginTop: 3 },
  heart: { color: '#ff8fa3', fontSize: 13, marginTop: 3, fontVariant: ['tabular-nums'] },
  duration: { color: colors.text, fontSize: 16, fontWeight: '700' },
});
