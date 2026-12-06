import * as Haptics from 'expo-haptics';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { countWord, pickLine, phaseCue, type Guru } from '../data/gurus';
import { stateAt, type SessionState, type Step, type Timeline } from './timeline';

export interface SessionOptions {
  voice: boolean;
  counting: boolean;
  haptics: boolean;
}

interface Cue {
  at: number; // seconds into the step
  text?: string;
  haptic?: 'inhale' | 'exhale' | 'hold' | 'beat' | 'done';
  /** Stop any queued speech first (keeps phase cues on time). */
  interrupt?: boolean;
}

const COUNTED: Step['kind'][] = ['inhale', 'exhale', 'hold', 'holdEmpty'];

/** Every spoken word and haptic tap for one step, in the guru's voice. */
export function cuesForStep(step: Step, guru: Guru, opts: SessionOptions): Cue[] {
  const cues: Cue[] = [];
  const seed = step.index * 7 + step.round;

  if (step.kind === 'guided') {
    let lines = step.lines ?? [];
    if (step.role === 'intro') lines = [pickLine(guru.lines.welcome, seed), pickLine(guru.lines.begin, seed)];
    if (step.role === 'outro') lines = [pickLine(guru.lines.complete, seed)];
    const spacing = lines.length ? (step.seconds * 0.85) / lines.length : 0;
    lines.forEach((text, i) => cues.push({ at: i * spacing, text }));
    if (step.role === 'outro') cues.push({ at: 0, haptic: 'done' });
    return cues;
  }

  let cue = phaseCue(guru, { ...step, kind: step.kind as Exclude<Step["kind"], "guided"> }, seed);
  if (step.roundStart && step.round > 1) {
    if (step.round === step.totalRounds) cue = `${pickLine(guru.lines.lastRound, seed)} ${cue}`;
    else if (step.round % 2 === 0) cue = `${pickLine(guru.lines.encouragement, seed)} ${cue}`;
  }
  if (step.kind === 'rapid') cue = pickLine(guru.lines.rapid, seed);

  const haptic = step.kind === 'inhale' ? 'inhale' : step.kind === 'exhale' ? 'exhale' : step.kind === 'rapid' ? 'beat' : 'hold';
  cues.push({ at: 0, text: cue, haptic, interrupt: true });

  if (step.kind === 'rapid' && step.beats && step.beatSeconds) {
    for (let b = 1; b < step.beats; b++) {
      const spoken = opts.counting && b % 10 === 0 ? String(b) : undefined;
      cues.push({ at: b * step.beatSeconds, haptic: 'beat', text: spoken });
    }
  } else if (opts.counting && COUNTED.includes(step.kind) && step.seconds >= 3 && step.sound !== 'hum' && step.sound !== 'om') {
    // "Breathe in ... two ... three ... four"
    for (let s = 1; s < Math.floor(step.seconds); s++) cues.push({ at: s, text: countWord(s + 1) });
  }
  return cues;
}

export interface BreathSession {
  /** Snapshot for the UI, updated about 10 times a second. */
  state: SessionState;
  /** Fresh state for the 3D scene; call every frame. */
  sample: () => SessionState;
  paused: boolean;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

export function useBreathSession(
  timeline: Timeline,
  guru: Guru,
  opts: SessionOptions,
  onComplete: (elapsedSeconds: number, roundsCompleted: number) => void,
): BreathSession {
  const clock = useRef({ startedAt: Date.now(), pausedAt: 0, pausedTotal: 0, paused: false });
  const fired = useRef({ step: -1, cue: 0 });
  const finished = useRef(false);
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const elapsed = useCallback(() => {
    const c = clock.current;
    const now = c.paused ? c.pausedAt : Date.now();
    return (now - c.startedAt - c.pausedTotal) / 1000;
  }, []);
  const sample = useCallback(() => stateAt(timeline, elapsed()), [timeline, elapsed]);

  const [state, setState] = useState<SessionState>(() => stateAt(timeline, 0));
  const [paused, setPaused] = useState(false);
  const cueCache = useMemo(() => new Map<number, Cue[]>(), [timeline, guru, opts.counting]);

  useEffect(() => {
    const speak = (text: string, interrupt?: boolean) => {
      if (!optsRef.current.voice) return;
      if (interrupt) Speech.stop();
      Speech.speak(text, { pitch: guru.voice.pitch, rate: guru.voice.rate, language: 'en-US' });
    };
    const buzz = (kind: NonNullable<Cue['haptic']>) => {
      if (!optsRef.current.haptics || Platform.OS === 'web') return;
      if (kind === 'done') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      else if (kind === 'inhale') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      else if (kind === 'exhale') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Soft);
      else if (kind === 'beat') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      else Haptics.selectionAsync();
    };

    const tick = () => {
      if (clock.current.paused || finished.current) return;
      const s = sample();
      const step = s.step;
      if (fired.current.step !== step.index) fired.current = { step: step.index, cue: 0 };
      let cues = cueCache.get(step.index);
      if (!cues) {
        cues = cuesForStep(step, guru, optsRef.current);
        cueCache.set(step.index, cues);
      }
      while (fired.current.cue < cues.length && cues[fired.current.cue].at <= s.stepElapsed + 0.05) {
        const c = cues[fired.current.cue++];
        if (c.text) speak(c.text, c.interrupt);
        if (c.haptic) buzz(c.haptic);
      }
      setState((prev) =>
        prev.step.index === step.index && prev.stepRemaining === s.stepRemaining && prev.beat === s.beat && prev.done === s.done ? prev : s,
      );
      if (s.done) {
        finished.current = true;
        onCompleteRef.current(Math.round(timeline.totalSeconds), timeline.rounds);
      }
    };
    const id = setInterval(tick, 100);
    tick();
    return () => clearInterval(id);
  }, [timeline, guru, sample, cueCache]);

  const pause = useCallback(() => {
    if (clock.current.paused) return;
    clock.current.paused = true;
    clock.current.pausedAt = Date.now();
    Speech.stop();
    setPaused(true);
  }, []);
  const resume = useCallback(() => {
    if (!clock.current.paused) return;
    clock.current.pausedTotal += Date.now() - clock.current.pausedAt;
    clock.current.paused = false;
    setPaused(false);
  }, []);
  const stop = useCallback(() => {
    finished.current = true;
    Speech.stop();
  }, []);

  // Pause automatically when the app goes to the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') pause();
    });
    return () => {
      sub.remove();
      Speech.stop();
    };
  }, [pause]);

  return { state, sample, paused, pause, resume, stop };
}

/** The guidance line currently being spoken in a guided step (for captions). */
export function currentGuidedLine(step: Step, guru: Guru, stepElapsed: number): string | undefined {
  if (step.kind !== 'guided') return undefined;
  const cues = cuesForStep(step, guru, { voice: true, counting: false, haptics: false });
  let line: string | undefined;
  for (const c of cues) if (c.text && c.at <= stepElapsed + 0.05) line = c.text;
  return line;
}
