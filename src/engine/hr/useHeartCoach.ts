// Collects heart readings during a session and lets the guru respond to them.
import { useEffect, useRef } from 'react';

import { heartSay } from '../../data/heartLines';
import type { Guru } from '../../data/gurus';
import { speakAs, voiceState } from '../voice';
import type { SessionState } from '../timeline';
import { markSaid, newCoachState, nextHeartLine, summarize, type HeartSample, type HeartSummary } from './coach';
import { heartMonitor } from './monitor';

export interface HeartCoach {
  /** Summary of the session so far, or null without enough readings. */
  summary: () => HeartSummary | null;
  /** Says the closing remark if the heart slowed by 3 bpm or more. */
  closing: () => void;
}

export function useHeartCoach(sample: () => SessionState, guru: Guru, voice: boolean, paused: boolean): HeartCoach {
  const samples = useRef<HeartSample[]>([]);
  const coach = useRef(newCoachState());
  const sampleRef = useRef(sample);
  sampleRef.current = sample;
  const live = useRef({ voice, paused });
  live.current = { voice, paused };

  useEffect(() => {
    const off = heartMonitor.onReading((r) => {
      if (live.current.paused) return;
      const s = sampleRef.current();
      if (!s.done) samples.current.push({ t: s.elapsed, bpm: r.bpm });
    });
    const id = setInterval(() => {
      if (live.current.paused) return;
      const s = sampleRef.current();
      if (s.done) return;
      const m = heartMonitor.get();
      if (m.status === 'off' && coach.current.said.connected === undefined) return;
      const line = nextHeartLine(
        { now: s.elapsed, samples: samples.current, connected: m.status === 'connected', rapid: s.step.kind === 'rapid', guided: s.step.kind === 'guided' },
        coach.current,
      );
      if (!line) return;
      // Wait for the guru to finish the current cue; the safety line goes first in the queue.
      if (voiceState.speaking && line !== 'rest') return;
      markSaid(coach.current, line, s.elapsed);
      if (live.current.voice) speakAs(guru, heartSay(line), line === 'rest');
    }, 1000);
    return () => {
      off();
      clearInterval(id);
    };
  }, [guru]);

  return {
    summary: () => summarize(samples.current),
    closing: () => {
      const sm = summarize(samples.current);
      if (live.current.voice && sm && sm.end <= sm.start - 3) speakAs(guru, heartSay('complete'));
    },
  };
}
