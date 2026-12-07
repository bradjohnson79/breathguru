import { router, Stack, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Card, Pill, SectionTitle } from '../../components/ui';
import { CATEGORY_LABEL, getExercise, type BreathPhase } from '../../data';
import { buildTimeline, formatDuration } from '../../engine/timeline';
import { useAppState } from '../../state/AppState';
import { colors, levelLabel } from '../../theme';

const PHASE_SHORT: Record<BreathPhase['kind'], string> = { inhale: 'In', hold: 'Hold', exhale: 'Out', holdEmpty: 'Rest', rapid: 'Pump' };

export default function ExerciseDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const exercise = getExercise(id);
  const insets = useSafeAreaInsets();
  const { guru, favorites, toggleFavorite, settings } = useAppState();
  const accent = guru.theme.accent;

  const variants = exercise?.type === 'pranayama' ? exercise.variants : [];
  const [variantId, setVariantId] = useState((variants.find((v) => v.level === settings.level) ?? variants[0])?.id);
  const variant = variants.find((v) => v.id === variantId) ?? variants[0];
  const [rounds, setRounds] = useState(variant?.defaultRounds ?? 0);
  const [showNotice, setShowNotice] = useState(false);

  const timeline = useMemo(() => (exercise ? buildTimeline(exercise, { variantId, rounds }) : null), [exercise, variantId, rounds]);

  if (!exercise || !timeline) {
    return <Text style={{ color: colors.text, padding: 24 }}>Practice not found.</Text>;
  }

  const fav = favorites.has(exercise.id);
  const begin = () => router.push({ pathname: '/session/[id]', params: { id: exercise.id, variant: variantId ?? '', rounds: String(rounds) } });

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen
        options={{
          headerRight: () => (
            <Pressable onPress={() => toggleFavorite(exercise.id)} hitSlop={10}>
              <Text style={{ color: fav ? accent : colors.muted, fontSize: 24 }}>{fav ? '♥' : '♡'}</Text>
            </Pressable>
          ),
        }}
      />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140 }}>
        <Text style={[styles.kicker, { color: accent }]}>
          {CATEGORY_LABEL[exercise.category]} · {levelLabel[exercise.level]}
        </Text>
        <Text style={styles.title}>{exercise.name}</Text>
        <Text style={styles.sanskrit}>
          {exercise.sanskrit} · <Text style={{ fontStyle: 'normal' }}>“{exercise.meaning}”</Text>
        </Text>
        <Text style={styles.body}>{exercise.description}</Text>

        {variant && (
          <>
            <SectionTitle>Rhythm</SectionTitle>
            <View style={styles.wrap}>
              {variants.map((v) => (
                <Pill
                  key={v.id}
                  label={v.label}
                  active={v.id === variantId}
                  color={accent}
                  onPress={() => {
                    setVariantId(v.id);
                    setRounds(v.defaultRounds);
                  }}
                />
              ))}
            </View>
            <View style={styles.wrap}>
              {variant.cycle.map((p, i) => (
                <View key={i} style={styles.phase}>
                  <Text style={styles.phaseKind}>
                    {PHASE_SHORT[p.kind]}
                    {p.nostril && p.nostril !== 'both' ? ` ${p.nostril === 'left' ? 'L' : 'R'}` : ''}
                  </Text>
                  <Text style={styles.phaseSecs}>{p.kind === 'rapid' ? `×${p.beats}` : `${p.seconds}s`}</Text>
                </View>
              ))}
            </View>

            <View style={styles.roundsRow}>
              <Text style={styles.roundsLabel}>Rounds</Text>
              <View style={styles.stepper}>
                <StepBtn label="−" onPress={() => setRounds((r) => Math.max(variant.minRounds, r - 1))} />
                <Text style={styles.roundsValue}>{rounds}</Text>
                <StepBtn label="+" onPress={() => setRounds((r) => Math.min(variant.maxRounds, r + 1))} />
              </View>
            </View>
          </>
        )}
        {exercise.type !== 'pranayama' && (
          <>
            <SectionTitle>Stages</SectionTitle>
            <Text style={styles.body}>{[...new Set(exercise.segments.map((s) => s.stage.split(':')[0]))].join(' · ')}</Text>
          </>
        )}

        {exercise.advancedNotice && (
          <Card style={{ backgroundColor: colors.warnBg, borderColor: colors.warn, marginTop: 16 }}>
            <Text style={[styles.noticeTitle, { color: colors.warn }]}>Advanced practitioners only</Text>
            <Text style={[styles.listItem, { color: colors.warn }]}>{exercise.advancedNotice}</Text>
          </Card>
        )}

        <SectionTitle>Cautions</SectionTitle>
        <Card style={{ backgroundColor: colors.warnBg, borderColor: colors.warn + '55' }}>
          {exercise.cautions.map((c) => (
            <Text key={c} style={[styles.listItem, { color: colors.warn }]}>
              • {c}
            </Text>
          ))}
        </Card>

        <SectionTitle>Benefits</SectionTitle>
        {exercise.benefits.map((b) => (
          <Text key={b} style={styles.listItem}>
            • {b}
          </Text>
        ))}

        <SectionTitle>Technique</SectionTitle>
        {exercise.technique.map((t, i) => (
          <View key={t} style={styles.stepRow}>
            <Text style={[styles.stepNum, { color: accent }]}>{i + 1}</Text>
            <Text style={[styles.listItem, { flex: 1 }]}>{t}</Text>
          </View>
        ))}

        <SectionTitle>Posture</SectionTitle>
        <Text style={styles.body}>{exercise.posture}</Text>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Button
          label={`Begin with ${guru.name} · ${formatDuration(timeline.totalSeconds)}`}
          color={accent}
          onPress={() => (exercise.advancedNotice ? setShowNotice(true) : begin())}
        />
      </View>

      {showNotice && exercise.advancedNotice && (
        <View style={styles.backdrop}>
          <View style={styles.sheet}>
            <Text style={styles.sheetTitle}>{exercise.name} is for advanced practitioners only</Text>
            <Text style={styles.sheetText}>{exercise.advancedNotice}</Text>
            <Button
              label="I'm an advanced practitioner. Begin"
              color={accent}
              onPress={() => {
                setShowNotice(false);
                begin();
              }}
              style={{ marginTop: 8 }}
            />
            <Button label="Choose another practice" variant="ghost" color={colors.text} onPress={() => setShowNotice(false)} style={{ marginTop: 10 }} />
          </View>
        </View>
      )}
    </View>
  );
}

function StepBtn({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.stepBtn} hitSlop={6}>
      <Text style={styles.stepBtnText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  noticeTitle: { fontSize: 16, fontWeight: '800', marginBottom: 6 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(5,4,12,0.88)', justifyContent: 'center', padding: 24 },
  sheet: { backgroundColor: colors.card, borderRadius: 20, padding: 24, borderWidth: 1, borderColor: colors.warn },
  sheetTitle: { color: colors.text, fontSize: 20, fontWeight: '800', marginBottom: 12 },
  sheetText: { color: colors.muted, fontSize: 15, lineHeight: 22, marginBottom: 12 },
  kicker: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, textTransform: 'uppercase' },
  title: { color: colors.text, fontSize: 30, fontWeight: '800', marginTop: 6 },
  sanskrit: { color: colors.muted, fontSize: 15, fontStyle: 'italic', marginTop: 4 },
  body: { color: colors.muted, fontSize: 15, lineHeight: 23, marginTop: 14 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  phase: { backgroundColor: colors.card, borderRadius: 12, paddingVertical: 8, paddingHorizontal: 12, marginRight: 8, marginBottom: 8, alignItems: 'center', minWidth: 58 },
  phaseKind: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  phaseSecs: { color: colors.text, fontSize: 18, fontWeight: '800', marginTop: 2 },
  roundsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  roundsLabel: { color: colors.text, fontSize: 16, fontWeight: '600' },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  stepBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.cardHigh, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { color: colors.text, fontSize: 22, fontWeight: '600' },
  roundsValue: { color: colors.text, fontSize: 20, fontWeight: '800', width: 48, textAlign: 'center' },
  listItem: { color: colors.muted, fontSize: 15, lineHeight: 22, marginBottom: 6 },
  stepRow: { flexDirection: 'row' },
  stepNum: { width: 24, fontSize: 15, fontWeight: '800', lineHeight: 22 },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 12, backgroundColor: colors.bg + 'F0' },
});
