import { GURUS, type Guru } from './gurus';
import { HEART_LINES } from './heartLines';
import { MANTRAS } from './mantras';
import { MUDRAS } from './mudras';
import { WALKS } from './walking';
import { lessonClipKeys, POSTURES } from './postures';

// The full spoken script for every guru: each line has a stable key, and the
// app plays assets/voices/<guru>/<key>.mp3 for it (recorded with ElevenLabs).
// Keys: '<field>_<index>' for the guru's own lines (welcome_0, inhale_2 ...),
// 'mod_<name>' for the small add-ons to a breath cue, and 'count_<n>' for counts.

export type LineField = keyof Guru['lines'];
export const LINE_FIELDS: LineField[] = ['welcome', 'begin', 'inhale', 'exhale', 'hold', 'holdEmpty', 'rapid', 'encouragement', 'lastRound', 'complete', 'demoSlow', 'demoNormal', 'demoJoin'];

/** Short add-ons spoken right after a breath cue ("Breathe in" + "left nostril"). */
export const MODIFIERS = {
  left: 'Left nostril.',
  right: 'Right nostril.',
  hum: 'Humming.',
  om: 'Chant Om.',
  mouth: 'Through the mouth.',
} as const;
export type ModifierKey = keyof typeof MODIFIERS;

const WORDS: Record<number, string> = {
  2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten',
  11: 'Eleven', 12: 'Twelve', 13: 'Thirteen', 14: 'Fourteen', 15: 'Fifteen', 16: 'Sixteen',
  20: 'Twenty', 30: 'Thirty', 40: 'Forty', 50: 'Fifty', 60: 'Sixty',
};
export const COUNT_NUMBERS = Object.keys(WORDS).map(Number);
export const hasCountClip = (n: number) => n in WORDS;

export interface ScriptLine {
  key: string;
  text: string;
}

/** Every line one guru speaks, in recording order. */
export function scriptFor(guru: Guru): ScriptLine[] {
  const out: ScriptLine[] = [];
  for (const f of LINE_FIELDS) guru.lines[f].forEach((text, i) => out.push({ key: `${f}_${i}`, text }));
  for (const [k, text] of Object.entries(MODIFIERS)) out.push({ key: `mod_${k}`, text });
  for (const n of COUNT_NUMBERS) out.push({ key: `count_${n}`, text: `${WORDS[n]}.` });
  // Posture lessons: the same words for every guru, in each guru's voice.
  for (const lesson of [...POSTURES, ...MUDRAS, ...MANTRAS, ...WALKS]) {
    const keys = lessonClipKeys(lesson).flat();
    const seen = new Set<string>();
    lesson.segments.flatMap((s) => s.lines).forEach((text, i) => {
      if (seen.has(keys[i])) return;
      seen.add(keys[i]);
      out.push({ key: keys[i], text });
    });
  }
  // One-word phase cues.
  out.push({ key: 'cue_in', text: 'In...' }, { key: 'cue_out', text: 'Out...' }, { key: 'cue_hold', text: 'Hold...' }, { key: 'cue_last', text: 'Last breath.' });
  // Heart monitor remarks: also shared words.
  for (const [k, text] of Object.entries(HEART_LINES)) out.push({ key: `hr_${k}`, text });
  return out;
}

export const VOICE_SCRIPT: Record<string, ScriptLine[]> = Object.fromEntries(GURUS.map((g) => [g.id, scriptFor(g)]));
