import { LinearGradient } from 'expo-linear-gradient';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EXERCISES, type Category, type Exercise } from '../data';
import { useAppState } from '../state/AppState';
import { colors } from '../theme';
import { ExerciseCard } from './ExerciseCard';
import { Pill } from './ui';

export interface Filter {
  id: string;
  label: string;
  test: (e: Exercise) => boolean;
}

/** One tab of practices: a large title, an optional row of filters, and the cards. */
export function CategoryScreen({ title, subtitle, categories, filters }: { title: string; subtitle: string; categories: Category[]; filters?: Filter[] }) {
  const insets = useSafeAreaInsets();
  const { guru, favorites, toggleFavorite } = useAppState();
  const accent = guru.theme.accent;
  const all = useMemo(() => EXERCISES.filter((e) => categories.includes(e.category)), [categories]);
  const chips: Filter[] = useMemo(
    () => (filters ? [{ id: 'all', label: 'All', test: () => true }, ...filters, { id: 'fav', label: '♥ Saved', test: (e) => favorites.has(e.id) }] : []),
    [filters, favorites],
  );
  const [chip, setChip] = useState('all');
  const list = chips.length ? all.filter(chips.find((c) => c.id === chip)?.test ?? (() => true)) : all;

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient colors={[accent + '26', colors.bg + '00']} style={[StyleSheet.absoluteFill, { height: 260 }]} />
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 18, paddingBottom: 120, paddingHorizontal: 18 }} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        {chips.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18, marginTop: 16 }} contentContainerStyle={{ paddingHorizontal: 18 }}>
            {chips.map((c) => (
              <Pill key={c.id} label={c.label} active={chip === c.id} color={accent} onPress={() => setChip(c.id)} />
            ))}
          </ScrollView>
        )}
        <View style={{ marginTop: chips.length ? 8 : 20 }}>
          {list.map((e) => (
            <ExerciseCard key={e.id} exercise={e} accent={accent} guruId={guru.id} favorite={favorites.has(e.id)} onToggleFavorite={() => toggleFavorite(e.id)} />
          ))}
          {list.length === 0 && <Text style={styles.empty}>Tap the heart on any practice to save it here.</Text>}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontSize: 34, fontWeight: '800', letterSpacing: -0.5 },
  subtitle: { color: colors.muted, fontSize: 15, marginTop: 4, lineHeight: 21 },
  empty: { color: colors.faint, textAlign: 'center', marginTop: 32 },
});
