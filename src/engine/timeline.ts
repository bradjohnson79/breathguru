// Pure breath-session engine: turns an exercise into a timeline of steps and
// answers "where are we at time t?". No React or native imports, so it is
// unit-tested in plain Node (see tests/engine.test.ts).

import type { BreathSound, Exercise, Nostril, PhaseKind, MudraName, PostureName, PostureProp } from '../data/types';

export interface Step {
  index: number;
  kind: PhaseKind;
  /** Seconds from session start. */
  start: number;
  seconds: number;
  /** 1-based round, 0 for intro/outro/nidra. */
  round: number;
  totalRounds: number;
  /** True for the first phase of a round. */
  roundStart: boolean;
  nostril?: Nostril;
  mouth?: boolean;
  sound?: BreathSound;
  beats?: number;
  beatSeconds?: number;
  instruction?: string;
  /** Guided steps: stage title and lines to speak. `role` marks the generated intro and outro. */
  stage?: string;
  lines?: string[];
  role?: 'intro' | 'outro' | 'demoSlow' | 'demoNormal' | 'demoJoin';
  /** Posture lessons: the guru's posture and prop, and the recorded clip for each line. */
  pose?: PostureName;
  prop?: PostureProp;
  clipKeys?: string[];
  /** Mudra lessons: the mudra shown in the hands close-up. */
  mudra?: MudraName;
  /** Walking meditation: seconds per counted step (default one count a second). */
  countSeconds?: number;
  /** Strike the singing bowl as this step begins. */
  bell?: boolean;
  /** Demonstration cycles before the rounds: the gurus show it, you watch. */
  demo?: 'slow' | 'normal';
  /** The guru adds a word of encouragement here (the first breath after 1/4, 1/2 and 3/4 of the session). */
  encourage?: boolean;
  /** "Last breath," and a word of encouragement, at the end of this step: the final round starts next. */
  announceLast?: boolean;
}

export interface Timeline {
  exerciseId: string;
  variantId?: string;
  rounds: number;
  steps: Step[];
  totalSeconds: number;
  /** A soft music bed under the whole session (mantras). */
  ambience?: 'mantra';
}

export interface TimelineOptions {
  variantId?: string;
  rounds?: number;
  /** Seconds of settling guidance before the first round. */
  introSeconds?: number;
  outroSeconds?: number;
  /** Include the demonstration for exercises that have one (default true). */
  demo?: boolean;
}

export function buildTimeline(exercise: Exercise, opts: TimelineOptions = {}): Timeline {
  const steps: Step[] = [];
  let t = 0;
  const push = (s: Omit<Step, 'index' | 'start'>) => {
    steps.push({ ...s, index: steps.length, start: t });
    t += s.seconds;
  };

  if (exercise.type === 'posture') {
    // Clip keys '<lesson id with _>_<n>' ('posture_chair_0', 'mudra_chin_2'), n counting distinct
    // lines across the lesson; a repeated line (a chant) reuses its clip. Same as lessonClipKeys.
    const prefix = exercise.id.replace(/-/g, '_');
    const seen = new Map<string, string>();
    for (const seg of exercise.segments) {
      const clipKeys = seg.lines.map((l) => {
        if (!seen.has(l)) seen.set(l, `${prefix}_${seen.size}`);
        return seen.get(l)!;
      });
      push({ kind: 'guided', seconds: seg.seconds, round: 0, totalRounds: 0, roundStart: false, stage: seg.stage, lines: seg.lines, pose: seg.pose, prop: seg.prop, clipKeys, mudra: seg.mudra, bell: seg.bell });
      // Walking meditation: breaths counted in steps ("In... two, three"), one count per step.
      const w = seg.walk;
      if (w) {
        for (let r = 1; r <= w.rounds; r++) {
          for (const [kind, n] of [['inhale', w.inhale], ['exhale', w.exhale]] as const) {
            push({ kind, seconds: n * w.stepSeconds, round: r, totalRounds: w.rounds, roundStart: kind === 'inhale', stage: seg.stage, pose: seg.pose, countSeconds: w.stepSeconds });
          }
        }
      }
    }
    return { exerciseId: exercise.id, rounds: 0, steps, totalSeconds: round1(t), ambience: exercise.category === 'mantra' ? 'mantra' : undefined };
  }

  if (exercise.type === 'nidra') {
    for (const seg of exercise.segments) {
      push({ kind: 'guided', seconds: seg.seconds, round: 0, totalRounds: 0, roundStart: false, stage: seg.stage, lines: seg.lines });
    }
    return { exerciseId: exercise.id, rounds: 0, steps, totalSeconds: round1(t) };
  }

  const variant = exercise.variants.find((v) => v.id === opts.variantId) ?? exercise.variants[0];
  const rounds = clamp(Math.round(opts.rounds ?? variant.defaultRounds), variant.minRounds, variant.maxRounds);

  push({ kind: 'guided', seconds: opts.introSeconds ?? 8, round: 0, totalRounds: rounds, roundStart: false, stage: 'Settle', role: 'intro' });

  if (exercise.demo && opts.demo !== false) {
    // Watch slowly, watch at normal pace, then join in. Demo cycles are kept short:
    // at most 8 pumps and 4 s holds, so the lesson moves along.
    const demoCycle = (speed: 'slow' | 'normal') => {
      const k = speed === 'slow' ? 2 : 1;
      variant.cycle.forEach((phase, i) => {
        const beats = phase.beats ? Math.min(phase.beats, 8) : undefined;
        const base = phase.beats && phase.beatSeconds ? beats! * phase.beatSeconds : phase.kind === 'hold' || phase.kind === 'holdEmpty' ? Math.min(phase.seconds, 4) : phase.seconds;
        push({
          kind: phase.kind, seconds: round1(base * k), round: 0, totalRounds: rounds, roundStart: i === 0,
          nostril: phase.nostril, mouth: phase.mouth, sound: phase.sound,
          beats, beatSeconds: phase.beatSeconds ? phase.beatSeconds * k : undefined,
          instruction: phase.instruction, demo: speed,
        });
      });
    };
    push({ kind: 'guided', seconds: 4, round: 0, totalRounds: rounds, roundStart: false, stage: 'Watch, slowly', role: 'demoSlow' });
    demoCycle('slow');
    push({ kind: 'guided', seconds: 3.5, round: 0, totalRounds: rounds, roundStart: false, stage: 'Normal pace', role: 'demoNormal' });
    demoCycle('normal');
    push({ kind: 'guided', seconds: 4, round: 0, totalRounds: rounds, roundStart: false, stage: 'Your turn', role: 'demoJoin' });
  }
  for (let r = 1; r <= rounds; r++) {
    variant.cycle.forEach((phase, i) => {
      push({
        kind: phase.kind,
        seconds: phase.seconds,
        round: r,
        totalRounds: rounds,
        roundStart: i === 0,
        nostril: phase.nostril,
        mouth: phase.mouth,
        sound: phase.sound,
        beats: phase.beats,
        beatSeconds: phase.beatSeconds,
        instruction: phase.instruction,
      });
    });
  }
  push({ kind: 'guided', seconds: opts.outroSeconds ?? 10, round: 0, totalRounds: rounds, roundStart: false, stage: 'Rest', role: 'outro' });

  markEncouragement(steps, t);
  return { exerciseId: exercise.id, variantId: variant.id, rounds, steps, totalSeconds: round1(t) };
}

export interface SessionState {
  step: Step;
  /** Seconds into the current step. */
  stepElapsed: number;
  /** 0..1 progress through the current step. */
  stepProgress: number;
  /** Whole seconds remaining in the step, for the on-screen countdown. */
  stepRemaining: number;
  /** 0 = empty lungs, 1 = full lungs. Drives the 3D scene. */
  breathLevel: number;
  /** For rapid steps: which pump we are on (0-based). */
  beat: number;
  elapsed: number;
  done: boolean;
}

export function stateAt(timeline: Timeline, elapsed: number): SessionState {
  const { steps, totalSeconds } = timeline;
  const t = clamp(elapsed, 0, totalSeconds);
  const done = elapsed >= totalSeconds;
  const step = findStep(steps, t);
  const stepElapsed = Math.min(t - step.start, step.seconds);
  const stepProgress = step.seconds > 0 ? stepElapsed / step.seconds : 1;
  const beat = step.kind === 'rapid' && step.beatSeconds ? Math.min(Math.floor(stepElapsed / step.beatSeconds), (step.beats ?? 1) - 1) : 0;
  return {
    step,
    stepElapsed,
    stepProgress,
    stepRemaining: Math.max(0, Math.ceil(step.seconds - stepElapsed - 1e-6)),
    breathLevel: breathLevel(step, stepElapsed, t),
    beat,
    elapsed: t,
    done,
  };
}

function findStep(steps: Step[], t: number): Step {
  // Binary search: last step whose start <= t.
  let lo = 0;
  let hi = steps.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (steps[mid].start <= t) lo = mid;
    else hi = mid - 1;
  }
  return steps[lo];
}

/** Smooth sine ease so the breath accelerates and settles naturally. */
const ease = (p: number) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(p, 0, 1));

export function breathLevel(step: Step, stepElapsed: number, globalT: number): number {
  const p = step.seconds > 0 ? stepElapsed / step.seconds : 1;
  switch (step.kind) {
    case 'inhale':
      return ease(p);
    case 'exhale':
      return 1 - ease(p);
    case 'hold':
      return 1;
    case 'holdEmpty':
      return 0;
    case 'rapid': {
      const beatLen = step.beatSeconds ?? 1;
      const phase = (stepElapsed % beatLen) / beatLen;
      // Sharp exhale (fast drop) then passive inhale (slower rise).
      const pump = phase < 0.3 ? 1 - phase / 0.3 : (phase - 0.3) / 0.7;
      return 0.35 + 0.3 * pump;
    }
    case 'guided':
    default:
      // Slow natural breath, about six breaths a minute.
      return 0.5 - 0.5 * Math.cos((2 * Math.PI * globalT) / 10);
  }
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.round(totalSeconds);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}:${String(r).padStart(2, '0')}` : `0:${String(r).padStart(2, '0')}`;
}

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, n));
}
function round1(n: number) {
  return Math.round(n * 10) / 10;
}

const ENCOURAGE_KINDS: PhaseKind[] = ['inhale', 'exhale', 'hold', 'holdEmpty'];

/** Encouragement only at the quarter, half and three-quarter marks; the rest is just the count. */
export function markEncouragement(steps: Step[], _total: number): void {
  const last = steps.findIndex((st) => st.roundStart && st.round === st.totalRounds && !st.demo);
  if (last > 0) steps[last - 1].announceLast = true;
  // Quarters of the practice itself: from the first round to the end of the last (not the intro or demos).
  const practice = steps.filter((st) => st.round >= 1 && !st.demo);
  if (!practice.length) return;
  const from = practice[0].start;
  const to = practice[practice.length - 1].start + practice[practice.length - 1].seconds;
  for (const q of [0.25, 0.5, 0.75]) {
    const s = practice.find((st) => st.start >= from + q * (to - from) && ENCOURAGE_KINDS.includes(st.kind));
    // Not right next to the "last breath" announcement.
    const lastAt = last > 0 ? steps[last - 1].start : Infinity;
    if (s && !s.announceLast && s.start < lastAt - 12 && !(last >= 0 && s.index >= last - 1)) s.encourage = true;
  }
}
