import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useKeepAwake } from 'expo-keep-awake';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Emblem } from '../../components/ui';
import { getExercise } from '../../data';
import { recordSession } from '../../db/database';
import { buildTimeline, formatDuration, type Step } from '../../engine/timeline';
import { currentGuidedLine, useBreathSession } from '../../engine/useBreathSession';
import { speakAs } from '../../engine/voice';
import { BreathCounter } from '../../components/BreathCounter';
import { HEART } from '../../components/HeartMonitorCard';
import { heartMonitor, useHeartMonitor } from '../../engine/hr/monitor';
import { useHeartCoach } from '../../engine/hr/useHeartCoach';
import { sayLine } from '../../data/gurus';
import type { GuruLive } from '../../scenes/GuruFigure';
import { JourneyScene } from '../../scenes/JourneyScene';
import { SceneCanvas } from '../../scenes/SceneCanvas';
import { useAppState } from '../../state/AppState';
import { colors } from '../../theme';

function phaseTitle(step: Step, beat: number): string {
  switch (step.kind) {
    case 'inhale':
      return 'Breathe in';
    case 'exhale':
      return step.sound === 'hum' ? 'Hum out' : step.sound === 'om' ? 'Chant Om' : 'Breathe out';
    case 'hold':
      return 'Hold';
    case 'holdEmpty':
      return 'Rest';
    case 'rapid':
      return `${beat + 1} / ${step.beats}`;
    default:
      return step.stage ?? '';
  }
}

function phaseDetail(step: Step): string | undefined {
  const parts: string[] = [];
  if (step.nostril && step.nostril !== 'both') parts.push(`${step.nostril === 'left' ? 'Left' : 'Right'} nostril`);
  if (step.instruction) parts.push(step.instruction);
  else if (step.mouth) parts.push('Through the mouth');
  else if (step.sound === 'ocean') parts.push('Soft ocean sound');
  return parts.join(' · ') || undefined;
}

export default function Session() {
  useKeepAwake();
  const params = useLocalSearchParams<{ id: string; variant?: string; rounds?: string }>();
  const exercise = getExercise(params.id);
  const db = useSQLiteContext();
  const insets = useSafeAreaInsets();
  const { guru, settings, bumpHistory, profile } = useAppState();
  const startedAt = useRef(Date.now());
  const saved = useRef(false);
  const [complete, setComplete] = useState(false);
  const live = useRef<GuruLive>({ tappedAt: -1e9 });
  const tapCount = useRef(0);

  const timeline = useMemo(
    () => buildTimeline(exercise!, { variantId: params.variant || undefined, rounds: params.rounds ? Number(params.rounds) : undefined }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const save = useCallback(
    (seconds: number, roundsDone: number, completed: boolean) => {
      if (saved.current || !exercise || seconds < 20) return;
      saved.current = true;
      const hr = heartRef.current?.summary();
      recordSession(db, {
        exercise_id: exercise.id,
        variant_id: timeline.variantId ?? null,
        guru_id: guru.id,
        started_at: startedAt.current,
        duration_seconds: Math.round(seconds),
        rounds_completed: roundsDone,
        rounds_planned: timeline.rounds,
        completed: completed ? 1 : 0,
        hr_start: hr?.start ?? null,
        hr_end: hr?.end ?? null,
        hr_min: hr?.min ?? null,
        hr_avg: hr?.avg ?? null,
        profile_id: profile?.id ?? null,
      })
        .then(bumpHistory)
        .catch((e) => console.warn('recordSession failed', e));
    },
    [db, exercise, guru.id, timeline, bumpHistory, profile],
  );

  const heartRef = useRef<ReturnType<typeof useHeartCoach> | null>(null);
  const session = useBreathSession(timeline, guru, settings, (secs, rounds) => {
    save(secs, rounds, true);
    heartRef.current?.closing();
    setComplete(true);
  });
  const { state, paused } = session;
  const heart = useHeartCoach(session.sample, guru, settings.voice, paused);
  heartRef.current = heart;
  const monitor = useHeartMonitor();
  // Reconnect the paired monitor. (A browser only connects from a tap, in Settings.)
  useEffect(() => {
    if (heartMonitor.get().status !== 'off' || !settings.hrDevice) return;
    if (settings.hrDevice === 'sim') heartMonitor.connectSimulated();
    else if (Platform.OS !== 'web') heartMonitor.connect(settings.hrDevice);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Tapping the guru: a smile, an aura flare, and a word of encouragement.
  const onGuruTap = () => {
    if (settings.voice) speakAs(guru, sayLine(guru, 'encouragement', tapCount.current++ + 3));
  };
  const { step } = state;

  const exit = () => {
    const s = session.sample();
    session.stop();
    const roundsDone = Math.max(0, s.step.round - (s.step.kind === 'guided' ? 0 : 1));
    save(s.elapsed, s.step.role === 'outro' ? timeline.rounds : roundsDone, s.done);
    router.back();
  };

  if (!exercise) return null;
  const accent = guru.theme.accent;
  const caption = currentGuidedLine(step, guru, state.stepElapsed);
  const isGuided = step.kind === 'guided';
  const overall = state.elapsed / timeline.totalSeconds;

  return (
    <View style={{ flex: 1, backgroundColor: guru.theme.sky }}>
      <SceneCanvas>
        <JourneyScene
          theme={guru.theme}
          guruId={guru.id}
          sample={session.sample}
          totalSeconds={timeline.totalSeconds}
          live={live}
          onGuruTap={onGuruTap}
          technique={exercise.type === 'pranayama' ? exercise.demo : undefined}
          lesson={exercise.type === 'posture'}
          walk={exercise.category === 'walking'}
          world={settings.world === 'journey' ? null : Number(settings.world)}
        />
      </SceneCanvas>

      <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
        <Pressable onPress={exit} hitSlop={12} accessibilityLabel="End session">
          <Text style={styles.close}>✕</Text>
        </Pressable>
        <View style={{ alignItems: 'center', flex: 1 }}>
          <Text style={styles.exName}>{exercise.name}</Text>
          {step.round > 0 && (
            <Text style={styles.round}>
              Round {step.round} of {step.totalRounds}
            </Text>
          )}
        </View>
        {monitor.status === 'connected' && monitor.bpm != null ? (
          <View style={styles.hrChip} accessibilityLabel={`Heart rate ${monitor.bpm} beats per minute`}>
            <Text style={[styles.hrHeart, { transform: [{ scale: 0.9 + 0.25 * Math.max(0, Math.sin((state.elapsed * monitor.bpm * Math.PI) / 60)) ** 8 }] }]}>♥</Text>
            <Text style={styles.hrBpm}>{monitor.bpm}</Text>
          </View>
        ) : monitor.status === 'reconnecting' || monitor.status === 'connecting' ? (
          <View style={styles.hrChip}>
            <Text style={[styles.hrHeart, { opacity: 0.4 }]}>♥</Text>
            <Text style={[styles.hrBpm, { opacity: 0.5 }]}>…</Text>
          </View>
        ) : (
          <View style={{ width: 24 }} />
        )}
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 20 }]} pointerEvents="box-none">
        {!complete ? (
          <>
            {isGuided ? (
              <Text style={[styles.phase, styles.stage, { textShadowColor: accent }]}>{phaseTitle(step, state.beat)}</Text>
            ) : (
              <BreathCounter step={step} stepElapsed={state.stepElapsed} beat={state.beat} />
            )}
            {!isGuided && phaseDetail(step) && <Text style={styles.detail}>{phaseDetail(step)}</Text>}
            {caption && <Text style={styles.caption}>{caption}</Text>}

            <View style={styles.guruRow}>
              <Emblem glyph={guru.emblem} color={accent} size={34} />
              <Text style={styles.guruName}>{guru.name}</Text>
              <Text style={styles.time}>
                {formatDuration(state.elapsed)} / {formatDuration(timeline.totalSeconds)}
              </Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.min(100, overall * 100)}%`, backgroundColor: accent }]} />
            </View>
            <Button
              label={paused ? 'Resume' : 'Pause'}
              variant="ghost"
              color={colors.text}
              onPress={paused ? session.resume : session.pause}
              style={{ marginTop: 18, alignSelf: 'center', minWidth: 160, paddingVertical: 12 }}
            />
          </>
        ) : (
          <View style={styles.summary}>
            <Text style={styles.doneTitle}>Practice complete</Text>
            <Text style={styles.doneText}>
              {formatDuration(timeline.totalSeconds)} of {exercise.name}
              {timeline.rounds ? ` · ${timeline.rounds} rounds` : ''}
            </Text>
            {(() => {
              const hr = heart.summary();
              return hr ? (
                <Text style={styles.doneHeart}>
                  ♥ {hr.start} → {hr.end} bpm · lowest {hr.min}
                </Text>
              ) : null;
            })()}
            <Text style={[styles.doneQuote, { color: accent }]}>“{guru.lines.complete[0]}”</Text>
            <Button label="Done" color={accent} onPress={() => router.back()} style={{ marginTop: 20 }} />
          </View>
        )}
      </View>
    </View>
  );
}

const shadow = { textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 18 };

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0, flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: 20 },
  close: { color: colors.text, fontSize: 22, opacity: 0.8 },
  exName: { color: colors.text, fontSize: 16, fontWeight: '700' },
  round: { color: colors.muted, fontSize: 13, marginTop: 2 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 24, alignItems: 'stretch' },
  phase: { color: colors.text, fontSize: 40, fontWeight: '800', textAlign: 'center', ...shadow },
  stage: { fontSize: 26 },
  count: { color: colors.text, fontSize: 64, fontWeight: '200', textAlign: 'center', marginTop: -4 },
  detail: { color: colors.muted, fontSize: 16, textAlign: 'center', marginTop: 2 },
  caption: { color: colors.text, fontSize: 18, lineHeight: 26, textAlign: 'center', marginTop: 12, opacity: 0.92, minHeight: 52 },
  guruRow: { flexDirection: 'row', alignItems: 'center', marginTop: 22 },
  guruName: { color: colors.text, fontSize: 15, fontWeight: '600', marginLeft: 10, flex: 1 },
  time: { color: colors.muted, fontSize: 14, fontVariant: ['tabular-nums'] },
  track: { height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.12)', marginTop: 12, overflow: 'hidden' },
  fill: { height: 4 },
  summary: { backgroundColor: 'rgba(11,10,26,0.82)', borderRadius: 24, padding: 24, borderWidth: 1, borderColor: colors.border },
  doneTitle: { color: colors.text, fontSize: 26, fontWeight: '800', textAlign: 'center' },
  doneText: { color: colors.muted, fontSize: 15, textAlign: 'center', marginTop: 8 },
  doneHeart: { color: HEART, fontSize: 16, textAlign: 'center', marginTop: 10, fontVariant: ['tabular-nums'] },
  hrChip: { flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(11,10,26,0.55)', borderRadius: 16, paddingHorizontal: 10, paddingVertical: 4 },
  hrHeart: { color: HEART, fontSize: 16, marginRight: 5 },
  hrBpm: { color: colors.text, fontSize: 16, fontWeight: '700', fontVariant: ['tabular-nums'] },
  doneQuote: { fontSize: 17, lineHeight: 24, textAlign: 'center', marginTop: 16, fontStyle: 'italic' },
});
