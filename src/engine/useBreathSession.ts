import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import type { Guru, Utterance } from '../data/gurus';
import { cuesForStep, type Cue, type SessionOptions } from './cues';
import { pauseBed, resumeBed, startBed, stopBed, strikeBowl } from './ambience';
import { speakAs, stopSpeaking, voiceState } from './voice';
import { stateAt, type SessionState, type Step, type Timeline } from './timeline';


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
    const speak = (say: Utterance, interrupt?: boolean, skipIfBusy?: boolean) => {
      if (!optsRef.current.voice) return;
      if (skipIfBusy && voiceState.speaking) return;
      speakAs(guru, say, interrupt);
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
        if (c.say) speak(c.say, c.interrupt, c.skipIfBusy);
        if (c.haptic) buzz(c.haptic);
        if (c.bell && optsRef.current.voice) strikeBowl();
      }
      setState(s);
      if (s.done) {
        finished.current = true;
        stopBed();
        onCompleteRef.current(Math.round(timeline.totalSeconds), timeline.rounds);
      }
    };
    if (timeline.ambience && optsRef.current.voice) startBed(timeline.ambience);
    const id = setInterval(tick, 100);
    tick();
    return () => {
      clearInterval(id);
      stopBed();
    };
  }, [timeline, guru, sample, cueCache]);

  const pause = useCallback(() => {
    if (clock.current.paused) return;
    clock.current.paused = true;
    clock.current.pausedAt = Date.now();
    stopSpeaking();
    pauseBed();
    setPaused(true);
  }, []);
  const resume = useCallback(() => {
    if (!clock.current.paused) return;
    clock.current.pausedTotal += Date.now() - clock.current.pausedAt;
    clock.current.paused = false;
    resumeBed();
    setPaused(false);
  }, []);
  const stop = useCallback(() => {
    finished.current = true;
    stopSpeaking();
    stopBed();
  }, []);

  // Pause automatically when the app goes to the background.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') pause();
    });
    return () => {
      sub.remove();
      stopSpeaking();
    };
  }, [pause]);

  return { state, sample, paused, pause, resume, stop };
}

/** The guidance line currently being spoken in a guided step (for captions). */
export function currentGuidedLine(step: Step, guru: Guru, stepElapsed: number): string | undefined {
  if (step.kind !== 'guided') return undefined;
  const cues = cuesForStep(step, guru, { voice: true, counting: false, haptics: false });
  let line: string | undefined;
  for (const c of cues) if (c.say && c.at <= stepElapsed + 0.05) line = c.say.text;
  return line;
}
