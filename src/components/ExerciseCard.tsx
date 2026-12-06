import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CATEGORY_LABEL, type Exercise } from '../data';
import { buildTimeline, formatDuration } from '../engine/timeline';
import { colors, levelLabel, radius } from '../theme';

export function ExerciseCard({ exercise, accent, favorite, onToggleFavorite }: { exercise: Exercise; accent: string; favorite: boolean; onToggleFavorite: () => void }) {
  const minutes = useMemo(() => Math.max(1, Math.round(buildTimeline(exercise).totalSeconds / 60)), [exercise]);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/exercise/[id]', params: { id: exercise.id } })}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: colors.cardHigh }]}
    >
      <View style={{ flex: 1 }}>
        <Text style={[styles.kicker, { color: accent }]}>
          {CATEGORY_LABEL[exercise.category]} · {levelLabel[exercise.level]} · {minutes} min
        </Text>
        <Text style={styles.name}>{exercise.name}</Text>
        <Text style={styles.sanskrit}>{exercise.sanskrit}</Text>
        <Text style={styles.summary} numberOfLines={2}>
          {exercise.summary}
        </Text>
      </View>
      <Pressable hitSlop={12} onPress={onToggleFavorite} accessibilityLabel={favorite ? 'Remove from favourites' : 'Add to favourites'}>
        <Text style={[styles.heart, { color: favorite ? accent : colors.faint }]}>{favorite ? '♥' : '♡'}</Text>
      </Pressable>
    </Pressable>
  );
}

export { formatDuration };

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    marginBottom: 12,
  },
  kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  name: { color: colors.text, fontSize: 19, fontWeight: '700', marginTop: 6 },
  sanskrit: { color: colors.muted, fontSize: 14, fontStyle: 'italic', marginTop: 2 },
  summary: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 8 },
  heart: { fontSize: 24, paddingLeft: 12 },
});
