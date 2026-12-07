import { joinSay, phaseCue, sayCount, sayLine, type Guru, type Utterance } from '../data/gurus';
import { CHANTS } from '../data/chants';
import type { Step } from './timeline';

export interface SessionOptions {
  voice: boolean;
  counting: boolean;
  haptics: boolean;
}

export interface Cue {
  at: number; // seconds into the step
  say?: Utterance;
  haptic?: 'inhale' | 'exhale' | 'hold' | 'beat' | 'done';
  /** Stop any queued speech first (keeps phase cues on time). */
  interrupt?: boolean;
  /** Drop it if the guru is still talking (counts), so a count is never late. */
  skipIfBusy?: boolean;
}

/** Encouragement cycles through all of a guru's lines, so none repeats until every one has been said. */
const encourageCursor: Record<string, number> = {};
function nextEncouragement(guru: Guru): Utterance {
  const i = encourageCursor[guru.id] ?? 0;
  encourageCursor[guru.id] = i + 1;
  return sayLine(guru, 'encouragement', i);
}

const COUNTED: Step['kind'][] = ['inhale', 'exhale', 'hold', 'holdEmpty'];

/** Every spoken word and haptic tap for one step, in the guru's voice. */
export function cuesForStep(step: Step, guru: Guru, opts: SessionOptions): Cue[] {
  const cues: Cue[] = [];
  const seed = step.index * 7 + step.round;

  if (step.kind === 'guided') {
    let lines: Utterance[] = (step.lines ?? []).map((text, i) => ({ text, clips: step.clipKeys?.[i] ? [step.clipKeys[i]] : [] }));
    // A mantra chant recording, when one has been added, is played instead of the guru's line.
    if (step.chant && CHANTS[step.chant]) lines = lines.map((u) => ({ ...u, clips: [`chant:${step.chant}`] }));
    if (step.role === 'intro') lines = [sayLine(guru, 'welcome', seed), sayLine(guru, 'begin', seed)];
    if (step.role === 'outro') lines = [sayLine(guru, 'complete', seed)];
    if (step.role === 'demoSlow' || step.role === 'demoNormal' || step.role === 'demoJoin') lines = [sayLine(guru, step.role, 0)];
    const spacing = lines.length ? (step.seconds * 0.85) / lines.length : 0;
    lines.forEach((say, i) => cues.push({ at: i * spacing, say }));
    if (step.role === 'outro') cues.push({ at: 0, haptic: 'done' });
    return cues;
  }

  // Just the cue word, then the count: "In... two, three, four". Nostril, hum and Om
  // instructions are spoken on the first round only; the screen shows them every round.
  let cue = phaseCue(guru, { ...step, kind: step.kind as Exclude<Step['kind'], 'guided'> }, step.round <= 1 || !!step.demo);
  if (step.encourage) cue = joinSay(cue, nextEncouragement(guru));
  if (step.kind === 'rapid') cue = sayLine(guru, 'rapid', seed);

  const haptic = step.kind === 'inhale' ? 'inhale' : step.kind === 'exhale' ? 'exhale' : step.kind === 'rapid' ? 'beat' : 'hold';
  cues.push({ at: 0, say: cue, haptic, interrupt: true });

  if (step.announceLast) {
    // Ends just before the final round's first "In".
    const say = joinSay({ text: 'Last breath', clips: ['cue_last'] }, nextEncouragement(guru));
    cues.push({ at: Math.max(0.5, step.seconds - 3.2), say, interrupt: true });
  }

  if (step.kind === 'rapid' && step.beats && step.beatSeconds) {
    for (let b = 1; b < step.beats; b++) {
      const say = opts.counting && b % 10 === 0 ? sayCount(b) : undefined;
      cues.push({ at: b * step.beatSeconds, haptic: 'beat', say, skipIfBusy: true });
    }
  } else if (opts.counting && COUNTED.includes(step.kind) && step.seconds >= 2 * (step.countSeconds ?? 1.5) && step.sound !== 'hum' && step.sound !== 'om') {
    // "In ... two ... three ... four"
    // Long holds (over 16 s) count only the tens, so the guru isn't talking through the whole hold.
    const cs = step.countSeconds ?? 1;
    const n = Math.round(step.seconds / cs);
    for (let s = 1; s < n; s++) if (n <= 16 || (s + 1) % 10 === 0) cues.push({ at: s * cs, say: sayCount(s + 1), skipIfBusy: true });
  }
  return cues;
}

