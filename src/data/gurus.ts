import type { BreathPhase, Nostril } from './types';

// Each guru is a persona: a voice (pitch/rate for on-device speech today,
// pre-recorded clips later), a colour theme for the 3D scene, and their own
// phrasing for every cue, count and word of encouragement. All guidance is
// built in and works offline.

export interface GuruTheme {
  accent: string; // primary glow
  secondary: string; // petals / particles
  sky: string; // scene background
  fog: string;
}

export interface Guru {
  id: string;
  name: string;
  title: string;
  tradition: string;
  bio: string;
  emblem: string; // single glyph used as avatar until illustrated portraits exist
  voice: { pitch: number; rate: number };
  theme: GuruTheme;
  lines: {
    welcome: string[];
    begin: string[];
    inhale: string[];
    exhale: string[];
    hold: string[];
    holdEmpty: string[];
    rapid: string[];
    encouragement: string[];
    lastRound: string[];
    complete: string[];
    /** Guided demos (Bellows, alternate nostril): watch slowly, watch at normal pace, then join in. */
    demoSlow: string[];
    demoNormal: string[];
    demoJoin: string[];
  };
}

export const GURUS: Guru[] = [
  {
    id: 'anadriya',
    name: 'Anadriya',
    title: 'Breath Guide',
    tradition: 'Hatha yoga and pranayama',
    bio: 'Warm and encouraging, Anadriya guides with clarity and care, meeting you exactly where you are today.',
    emblem: '❀', // floral heart
    voice: { pitch: 1.05, rate: 0.88 },
    theme: { accent: '#FFB86B', secondary: '#FF7AA8', sky: '#120B24', fog: '#24123A' },
    lines: {
      welcome: ['Welcome. I am so glad you are here.', 'Welcome back. Let us breathe together.'],
      begin: ['Sit comfortably and let your shoulders soften. We begin now.', 'Find a tall, easy posture. Let us begin.'],
      inhale: ['Breathe in', 'Inhale', 'Breathe in gently'],
      exhale: ['Breathe out', 'Exhale', 'And release'],
      hold: ['Hold', 'Hold softly', 'Pause at the top'],
      holdEmpty: ['Rest empty', 'Pause', 'Rest here'],
      rapid: ['Begin the pumps. Strong and steady.', 'Here we go. Steady rhythm.'],
      encouragement: ['Beautiful.', 'You are doing wonderfully.', 'Lovely and steady.', 'Feel that calm building.', 'Wonderful. Keep going.', 'Soft shoulders. Soft face.', 'Just like that.', 'Let each breath be a gift.', 'You are right where you need to be.', 'So peaceful. Stay with me.', 'Your body knows the way.', 'Gentle and easy.'],
      lastRound: ['Last round.', 'One more round. Make it your best.'],
      complete: ['Beautifully done. Rest here and notice how you feel.', 'Well done. Carry this calm with you.'],
      demoSlow: ['Watch me first. Slow and easy.'],
      demoNormal: ['Now at the normal pace.'],
      demoJoin: ['Now you join me. Together.'],
    },
  },
  {
    id: 'rishi',
    name: 'Rishi',
    title: 'The Yogi',
    tradition: 'Classical Himalayan yoga',
    bio: 'A seasoned yogi of the mountain ashrams. Rishi teaches with the precision of the classical texts and the patience of the Himalaya.',
    emblem: 'ॐ', // Om
    voice: { pitch: 0.85, rate: 0.82 },
    theme: { accent: '#FFD27A', secondary: '#E8743B', sky: '#0E0A14', fog: '#2A1608' },
    lines: {
      welcome: ['Namaste. Sit, and let us begin the practice.', 'Namaste. The breath is waiting for you.'],
      begin: ['Straighten the spine. Relax the face. We begin.', 'Close the eyes. Turn inward. We begin.'],
      inhale: ['Inhale', 'Draw the prana in', 'Breathe in'],
      exhale: ['Exhale', 'Release', 'Breathe out slowly'],
      hold: ['Kumbhaka. Hold.', 'Hold', 'Retain'],
      holdEmpty: ['Hold empty', 'Rest outside', 'Pause'],
      rapid: ['Begin. Let the belly work like bellows.', 'Begin. Strong, rhythmic, steady.'],
      encouragement: ['Good.', 'Steady mind, steady breath.', 'Very good. The prana is flowing.', 'Stay with the breath.', 'Good. Remain a witness.', 'Excellent. Keep the spine tall.', 'Let the breath lead the mind.', 'Very good. Steady rhythm.', 'Prana rises. Stay focused.', 'The breath is your teacher.', 'Strong and calm.', 'Good. Nothing else to do.'],
      lastRound: ['Final round.', 'The last round. Full attention.'],
      complete: ['The practice is complete. Sit in silence and observe.', 'Hari Om. Rest now in the stillness you have made.'],
      demoSlow: ['First, observe. Slowly.'],
      demoNormal: ['Now, the proper pace.'],
      demoJoin: ['Now you. Practise with me.'],
    },
  },
  {
    id: 'anand',
    name: 'Anand',
    title: 'The Monk',
    tradition: 'Buddhist mindfulness',
    bio: 'A Buddhist monk who teaches the breath as a doorway to present-moment awareness: gentle, unhurried and kind.',
    emblem: '☸', // dharma wheel
    voice: { pitch: 0.75, rate: 0.78 },
    theme: { accent: '#9EE6C8', secondary: '#E0A84A', sky: '#08121A', fog: '#0F2A2A' },
    lines: {
      welcome: ['Welcome, friend. Let us arrive here together.', 'Welcome. There is nowhere else to be.'],
      begin: ['Arrive in this moment. Let the body be at ease. We begin.', 'Let us begin with a kind and open heart.'],
      inhale: ['Breathing in', 'In', 'Breathing in, I know I am breathing in'],
      exhale: ['Breathing out', 'Out', 'Breathing out, I let go'],
      hold: ['Rest in stillness', 'Hold gently', 'Stillness'],
      holdEmpty: ['Rest in the space', 'Pause in emptiness', 'Simply rest'],
      rapid: ['Begin. Stay aware of each breath.', 'Begin, with steady awareness.'],
      encouragement: ['Peaceful.', 'Gently. Just this breath.', 'If the mind wanders, smile and return.', 'Very good, friend.', 'Calm and present.', 'Breathing in, I am calm.', 'Let go a little more.', 'Each breath is new.', 'You are doing well, friend.', 'Rest in this moment.', 'No hurry. Only breathing.', 'Kind to yourself, always.'],
      lastRound: ['The final round.', 'One last round, fully present.'],
      complete: ['May you be peaceful. May you be happy. The practice is complete.', 'Rest here a moment. Notice the peace that is already within you.'],
      demoSlow: ['First, just watch. Slow and gentle.'],
      demoNormal: ['Now at the usual pace.'],
      demoJoin: ['Now, breathe with me, friend.'],
    },
  },
];

export const DEFAULT_GURU_ID = 'anadriya';

export function getGuru(id: string | null | undefined): Guru {
  return GURUS.find((g) => g.id === id) ?? GURUS[0];
}

/** Something a guru says: the words (captions, on-device speech) and the recorded clips that say them. */
export interface Utterance {
  text: string;
  clips: string[];
}

export const pickIndex = (n: number, seed: number) => Math.abs(Math.floor(seed)) % n;

/** Deterministic pick so a given step always gets the same phrase. */
export function pickLine(lines: string[], seed: number): string {
  return lines[pickIndex(lines.length, seed)];
}

/** One of the guru's own lines, with its clip key ('<field>_<index>'). */
export function sayLine(guru: Guru, field: keyof Guru['lines'], seed: number): Utterance {
  const i = pickIndex(guru.lines[field].length, seed);
  return { text: guru.lines[field][i], clips: [`${field}_${i}`] };
}

/** Joins utterances into one ("Last round." + "Breathe in."). */
export function joinSay(...parts: Utterance[]): Utterance {
  return { text: parts.map((p) => p.text).join(' '), clips: parts.flatMap((p) => p.clips) };
}

const NOSTRIL_WORD: Record<Nostril, string> = { left: 'left', right: 'right', both: '' };

/** Builds the spoken cue for a breathing phase in a guru's voice. */
const CUE_WORD: Record<'inhale' | 'exhale' | 'hold' | 'holdEmpty' | 'rapid', Utterance> = {
  inhale: { text: 'In', clips: ['cue_in'] },
  exhale: { text: 'Out', clips: ['cue_out'] },
  hold: { text: 'Hold', clips: ['cue_hold'] },
  holdEmpty: { text: 'Hold', clips: ['cue_hold'] },
  rapid: { text: 'Begin', clips: [] },
};

/** The spoken phase cue: one word ("In", "Out", "Hold"), plus how to breathe when `detail` is set. */
export function phaseCue(_guru: Guru, phase: Pick<BreathPhase, 'kind' | 'nostril' | 'mouth' | 'sound'>, detail = true): Utterance {
  const base = CUE_WORD[phase.kind];
  if (phase.kind === 'exhale' && phase.sound === 'om') return { text: 'Chant Om', clips: ['mod_om'] };
  if (!detail || (phase.kind !== 'inhale' && phase.kind !== 'exhale')) return base;
  if (phase.nostril && phase.nostril !== 'both') return { text: `${base.text}, ${NOSTRIL_WORD[phase.nostril]} nostril`, clips: [...base.clips, `mod_${phase.nostril}`] };
  if (phase.sound === 'hum') return { text: `${base.text}, humming`, clips: [...base.clips, 'mod_hum'] };
  if (phase.mouth) return { text: `${base.text}, through the mouth`, clips: [...base.clips, 'mod_mouth'] };
  return base;
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen'];
export const countWord = (n: number) => NUMBER_WORDS[n] ?? String(n);

/** A spoken count ("three"), with its clip. */
export const sayCount = (n: number): Utterance => ({ text: countWord(n), clips: [`count_${n}`] });
