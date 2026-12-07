// Decides when the guru should say something about the user's heart rate.
// Pure: give it the readings so far and what has been said, get back a line or null.

export type HeartLine = 'connected' | 'settling' | 'calm' | 'high' | 'rapid' | 'rest' | 'lost' | 'complete';

export interface HeartSample {
  /** Session time in seconds. */
  t: number;
  bpm: number;
}

export interface CoachState {
  said: Partial<Record<HeartLine, number>>;
  lastAt: number;
}

export const newCoachState = (): CoachState => ({ said: {}, lastAt: -1e9 });

/** Seconds between heart-rate remarks, so they never crowd the breath cues. */
export const MIN_GAP = 45;
/** Above this the guru asks the user to pause, whatever their baseline. */
export const REST_BPM = 150;

const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length);

/** Median of the first 30 s of readings: the user's resting point for this session. */
export function baseline(samples: HeartSample[]): number | null {
  const first = samples.filter((s) => s.t <= samples[0]?.t + 30).map((s) => s.bpm).sort((a, b) => a - b);
  if (!samples.length || samples[samples.length - 1].t - samples[0].t < 20) return null;
  return first[Math.floor(first.length / 2)];
}

/** Average over the last `window` seconds. */
export function recent(samples: HeartSample[], now: number, window = 10): number | null {
  const xs = samples.filter((s) => s.t > now - window).map((s) => s.bpm);
  return xs.length ? avg(xs) : null;
}

export interface CoachInput {
  now: number;
  samples: HeartSample[];
  connected: boolean;
  /** True during rapid breathing (Kapalabhati, Bhastrika), when a rising heart is expected. */
  rapid: boolean;
  /** True during a guided (spoken) step, when the guru should not interrupt. */
  guided: boolean;
}

export function nextHeartLine(inp: CoachInput, st: CoachState): HeartLine | null {
  const { now, samples, connected } = inp;
  const once = (l: HeartLine) => st.said[l] === undefined;
  const gapOk = now - st.lastAt >= MIN_GAP;

  if (!connected) return st.said.connected !== undefined && once('lost') ? 'lost' : null;
  if (once('connected') && samples.length) return 'connected';

  const cur = recent(samples, now);
  if (cur === null) return null;
  // Safety comes first and ignores the gap, but never repeats within a minute.
  if (cur >= REST_BPM && now - (st.said.rest ?? -1e9) >= 60) return 'rest';
  if (inp.guided || !gapOk) return null;

  const base = baseline(samples);
  if (base === null) return null;
  if (inp.rapid) return cur >= base + 12 && once('rapid') ? 'rapid' : null;
  if (cur >= base + 15 && now - (st.said.high ?? -1e9) >= 120) return 'high';
  if (cur <= base - 10 && once('calm')) return 'calm';
  if (cur <= base - 5 && once('settling') && once('calm')) return 'settling';
  return null;
}

export function markSaid(st: CoachState, line: HeartLine, now: number): void {
  st.said[line] = now;
  st.lastAt = now;
}

export interface HeartSummary {
  start: number;
  end: number;
  min: number;
  avg: number;
}

export function summarize(samples: HeartSample[]): HeartSummary | null {
  if (samples.length < 5) return null;
  const t0 = samples[0].t;
  const t1 = samples[samples.length - 1].t;
  const start = avg(samples.filter((s) => s.t <= t0 + 15).map((s) => s.bpm));
  const end = avg(samples.filter((s) => s.t >= t1 - 15).map((s) => s.bpm));
  return { start: Math.round(start), end: Math.round(end), min: Math.min(...samples.map((s) => s.bpm)), avg: Math.round(avg(samples.map((s) => s.bpm))) };
}
