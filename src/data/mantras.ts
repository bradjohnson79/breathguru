import { CHANTS } from './chants';
import type { PostureLesson, PostureSegment } from './types';

// Simple mantras, taught slowly: the meaning, each sound on its own, the whole mantra,
// then chanting together. Phonetic spellings double as the on-screen pronunciation guide.

const seg = (stage: string, lines: string[], seconds: number): PostureSegment => ({ stage, pose: 'sukhasana', lines, seconds });

/** Room for every line at the slowest guru's pace (about 11 characters a second), plus a pause. */
const fit = (lines: string[], pause = 2) => Math.ceil(lines.reduce((t, l) => t + l.length / 11 + pause, 1));

const base = {
  type: 'posture' as const,
  category: 'mantra' as const,
  level: 'beginner' as const,
  cautions: ['Chant softly. There is no need to be loud; let the sound be easy.'],
  posture: 'Any comfortable seat with a tall spine.',
  tags: ['mantra', 'sound'],
};

interface MantraSpec {
  id: string;
  name: string;
  sanskrit: string;
  meaning: string;
  summary: string;
  intro: string;
  sounds: string[];
  whole: string;
  /** Times to chant together. */
  chants: number;
  /** How it is chanted, why it is useful, what is noticed over time, and when to reach for it. */
  how: string;
  why: string;
  overTime: string;
  feeling: string;
  close: string;
}

const SPECS: MantraSpec[] = [
  {
    id: 'om', name: 'Om', sanskrit: 'ॐ Om (Aum)', meaning: 'The primordial sound',
    summary: 'The first sound: Aah, Ooh, Mmm. Calms and centres.',
    intro: 'Om is the sound of the universe, the first vibration. It has three sounds. Listen.',
    sounds: ['Aaah.', 'Ooooh.', 'Mmmmm.'],
    whole: 'Ommmmm.',
    chants: 3,
    how: 'Sit tall and breathe in fully. As you breathe out, let the sound flow slowly, from the belly, to the chest, to the lips.',
    why: 'The long out-breath of the chant slows your breathing, and the vibration gives the mind a single, steady focus.',
    overTime: 'With daily practice, many people notice they settle into calm more quickly, and their breath grows longer and smoother.',
    feeling: 'Use it when you are feeling scattered or anxious, or before you meditate.',
    close: 'Feel the vibration fade into silence.',
  },
  {
    id: 'so-hum', name: 'So Hum', sanskrit: 'So Ham', meaning: 'I am that',
    summary: 'A breathing mantra: "So" on the inhale, "Hum" on the exhale.',
    intro: 'So Hum means, I am that. It rides on the breath. Listen.',
    sounds: ['Sooo, as you breathe in.', 'Hummm, as you breathe out.'],
    whole: 'Sooo. Hummm.',
    chants: 3,
    how: 'There is no need to chant aloud. Simply hear the sound So as you breathe in, and Hum as you breathe out.',
    why: 'Pairing the words with the breath keeps your attention gently on the breath, so thoughts have less room to wander.',
    overTime: 'Over time, it becomes easier to return to the breath whenever the mind drifts, in practice and during the day.',
    feeling: 'Use it when you are feeling restless, or when you cannot fall asleep.',
    close: 'Now continue silently. So on the inhale. Hum on the exhale.',
  },
  {
    id: 'om-shanti', name: 'Om Shanti', sanskrit: 'Om Śānti', meaning: 'Om, peace',
    summary: 'Peace three times: in body, in mind and in spirit.',
    intro: 'Shanti means peace. We say it three times: peace in body, in mind, and in spirit. Listen.',
    sounds: ['Shaaan.', 'Teee.', 'Shaaan-tee.'],
    whole: 'Om. Shaanti. Shaanti. Shaanti.',
    chants: 2,
    how: 'Breathe in and chant Om. Then say Shanti three times, slowly and softly, each one a little quieter than the last.',
    why: 'Wishing peace three times, for the body, the mind and the spirit, brings your practice to a gentle, complete close.',
    overTime: 'Practised often, it becomes a familiar way to let go, and many people carry that peace into the rest of their day.',
    feeling: 'Use it when you are feeling unsettled, or at the end of any practice.',
    close: 'Rest in the peace you have made.',
  },
  {
    id: 'om-namah-shivaya', name: 'Om Namah Shivaya', sanskrit: 'Om Namaḥ Śivāya', meaning: 'I bow to the inner self',
    summary: 'Five sounds, Na-mah-shi-vaa-ya, bowing to your own true self.',
    intro: 'Om Namah Shivaya means, I bow to the inner self. Listen to each sound.',
    sounds: ['Naa.', 'Mah.', 'Shee.', 'Vaa.', 'Yaa.'],
    whole: 'Om. Naa-mah. Shee-vaa-yaa.',
    chants: 3,
    how: 'Breathe in, then chant slowly on the out-breath, giving each sound the same gentle weight.',
    why: 'Its steady rhythm is easy to repeat, and bowing to the inner self turns the attention inward, with respect.',
    overTime: 'With regular repetition, many people find it brings a quiet confidence, and a sense of inner strength.',
    feeling: 'Use it when you are feeling doubtful, low, or far from yourself.',
    close: 'Let the words settle in your heart.',
  },
  {
    id: 'om-mani-padme-hum', name: 'Om Mani Padme Hum', sanskrit: 'Oṃ Maṇi Padme Hūṃ', meaning: 'The jewel in the lotus',
    summary: 'The mantra of compassion: Ma-ni Pad-may Hum.',
    intro: 'Om Mani Padme Hum is the mantra of compassion: the jewel in the lotus. Listen to each sound.',
    sounds: ['Mah.', 'Nee.', 'Pahd.', 'May.', 'Hoom.'],
    whole: 'Om. Mah-nee. Pahd-may. Hoom.',
    chants: 3,
    how: 'Breathe in, then chant slowly on the out-breath, letting the sounds flow together like a gentle wave.',
    why: 'It turns the attention toward kindness, for yourself and for others, while the long exhale calms the body.',
    overTime: 'Over time, many people find they meet themselves and others with more patience and compassion.',
    feeling: 'Use it when you are feeling irritated, hurt, or hard on yourself.',
    close: 'May your heart be open and kind.',
  },
  {
    id: 'lokah-samastah', name: 'Lokah Samastah', sanskrit: 'Lokāḥ Samastāḥ Sukhino Bhavantu', meaning: 'May all beings everywhere be happy and free',
    summary: 'A wish for every being: Lo-kah Sa-mas-tah Su-khi-no Bha-van-tu.',
    intro: 'Lokah Samastah Sukhino Bhavantu means, may all beings everywhere be happy and free. Listen to each word.',
    sounds: ['Loh-kah.', 'Sah-mahs-tah.', 'Soo-khee-noh.', 'Bah-vahn-too.'],
    whole: 'Loh-kah. Sah-mahs-tah. Soo-khee-noh. Bah-vahn-too.',
    chants: 2,
    how: 'Breathe in, then chant slowly on the out-breath, one word at a time, with a soft smile.',
    why: 'Wishing well for all beings lifts the attention beyond your own worries, and that can ease the mind.',
    overTime: 'With practice, this wish often grows into a lasting feeling of warmth and connection.',
    feeling: 'Use it when you are feeling alone, worried, or disconnected from others.',
    close: 'Send this wish out to everyone you know, and everyone you do not.',
  },
];

const TOGETHER = 'Now chant with me.';

/** Room for a chant recording (when one has been added) plus a breath before the next. */
const fitChant = (key: string, seconds: number) => (CHANTS[key] ? Math.max(seconds, Math.ceil(CHANTS[key].seconds + 2)) : seconds);

export const MANTRAS: PostureLesson[] = SPECS.map((m) => {
  const chant = Math.max(5, Math.round(m.whole.length / 4));
  // The lines were recorded in the original, longer lesson order; keep each line's clip key from it.
  const prefix = `mantra_${m.id.replace(/-/g, '_')}`;
  const keyOf = new Map<string, string>();
  for (const l of [m.intro, m.how, ...m.sounds, m.whole, m.why, m.overTime, m.feeling, TOGETHER, m.close])
    if (!keyOf.has(l)) keyOf.set(l, `${prefix}_${keyOf.size}`);
  const say = (stage: string, line: string, seconds: number) => ({ ...seg(stage, [line], seconds), clipKeys: [keyOf.get(line)!] });
  // The intro without its closing "Listen." (a trimmed recording, '<prefix>_intro').
  const intro = m.intro.replace(/\s*(It has three sounds\. )?Listen[^.]*\.$/, '');
  return {
    ...base,
    id: `mantra-${m.id}`,
    name: m.name,
    sanskrit: m.sanskrit,
    meaning: m.meaning,
    summary: m.summary,
    description: `${m.meaning}. ${m.summary}`,
    benefits: ['Steadies attention', 'Lengthens and slows the exhale'],
    technique: [m.how, m.whole, m.why, m.feeling],
    // Short and simple: what it means, how, why and when, then the chant itself at the end.
    segments: [
      { ...seg('Meaning', [intro], Math.max(7, fit([intro]))), clipKeys: [`${prefix}_intro`] },
      say('How', m.how, fit([m.how])),
      say('Why', m.why, fit([m.why])),
      say('When', m.feeling, fit([m.feeling])),
      say('Together', TOGETHER, 3),
      ...Array.from({ length: 2 }, () => ({ ...say('Chant', m.whole, fitChant(m.id, chant + 3)), chant: m.id })),
      say('Silence', m.close, 12),
    ],
  };
});
