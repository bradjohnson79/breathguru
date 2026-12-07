import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CATEGORY_LABEL, type Exercise } from '../data';
import { buildTimeline, formatDuration } from '../engine/timeline';
import { colors, levelLabel, radius } from '../theme';
import { Thumb } from './Thumb';

export function ExerciseCard({ exercise, accent, guruId, favorite, onToggleFavorite }: { exercise: Exercise; accent: string; guruId: string; favorite: boolean; onToggleFavorite: () => void }) {
  const minutes = useMemo(() => Math.max(1, Math.round(buildTimeline(exercise).totalSeconds / 60)), [exercise]);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: exercise.id } })}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.cardHigh, transform: [{ scale: 0.985 }] }]}
    >
      <Thumb id={exercise.id} guruId={guruId} />
      <View style={styles.body}>
        <Text style={styles.name} numberOfLines={1}>
          {exercise.name}
        </Text>
        <Text style={styles.sanskrit} numberOfLines={1}>
          {exercise.sanskrit}
        </Text>
        <View style={styles.metaRow}>
          <Text style={[styles.meta, { color: accent }]}>{CATEGORY_LABEL[exercise.category]}</Text>
          <View style={styles.dot} />
          <Text style={styles.meta}>{levelLabel[exercise.level]}</Text>
          <View style={styles.dot} />
          <Ionicons name="time-outline" size={12} color={colors.faint} style={{ marginRight: 3 }} />
          <Text style={styles.meta}>{minutes} min</Text>
        </View>
      </View>
      <Pressable hitSlop={12} onPress={onToggleFavorite} accessibilityLabel={favorite ? 'Remove from favourites' : 'Add to favourites'} style={styles.heartBtn}>
        <Ionicons name={favorite ? 'heart' : 'heart-outline'} size={20} color={favorite ? accent : colors.faint} />
      </Pressable>
    </Pressable>
  );
}

export { formatDuration };

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 10,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  body: { flex: 1, marginLeft: 14, minWidth: 0 },
  name: { color: colors.text, fontSize: 17, fontWeight: '700', letterSpacing: 0.1 },
  sanskrit: { color: colors.muted, fontSize: 13, fontStyle: 'italic', marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  meta: { color: colors.faint, fontSize: 12, fontWeight: '600' },
  dot: { width: 3, height: 3, borderRadius: 2, backgroundColor: colors.faint, marginHorizontal: 7, opacity: 0.6 },
  heartBtn: { padding: 8 },
});
