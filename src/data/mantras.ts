import type { PostureLesson, PostureSegment } from './types';

// Simple mantras, taught slowly: the meaning, each sound on its own, the whole mantra,
// then chanting together. Phonetic spellings double as the on-screen pronunciation guide.

const seg = (stage: string, lines: string[], seconds: number): PostureSegment => ({ stage, pose: 'sukhasana', lines, seconds });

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
    close: 'Feel the vibration fade into silence.',
  },
  {
    id: 'so-hum', name: 'So Hum', sanskrit: 'So Ham', meaning: 'I am that',
    summary: 'A breathing mantra: "So" on the inhale, "Hum" on the exhale.',
    intro: 'So Hum means, I am that. It rides on the breath. Listen.',
    sounds: ['Sooo, as you breathe in.', 'Hummm, as you breathe out.'],
    whole: 'Sooo. Hummm.',
    chants: 3,
    close: 'Now continue silently. So on the inhale. Hum on the exhale.',
  },
  {
    id: 'om-shanti', name: 'Om Shanti', sanskrit: 'Om Śānti', meaning: 'Om, peace',
    summary: 'Peace three times: in body, in mind and in spirit.',
    intro: 'Shanti means peace. We say it three times: peace in body, in mind, and in spirit. Listen.',
    sounds: ['Shaaan.', 'Teee.', 'Shaaan-tee.'],
    whole: 'Om. Shaanti. Shaanti. Shaanti.',
    chants: 2,
    close: 'Rest in the peace you have made.',
  },
  {
    id: 'om-namah-shivaya', name: 'Om Namah Shivaya', sanskrit: 'Om Namaḥ Śivāya', meaning: 'I bow to the inner self',
    summary: 'Five sounds, Na-mah-shi-vaa-ya, bowing to your own true self.',
    intro: 'Om Namah Shivaya means, I bow to the inner self. Listen to each sound.',
    sounds: ['Naa.', 'Mah.', 'Shee.', 'Vaa.', 'Yaa.'],
    whole: 'Om. Naa-mah. Shee-vaa-yaa.',
    chants: 3,
    close: 'Let the words settle in your heart.',
  },
  {
    id: 'om-mani-padme-hum', name: 'Om Mani Padme Hum', sanskrit: 'Oṃ Maṇi Padme Hūṃ', meaning: 'The jewel in the lotus',
    summary: 'The mantra of compassion: Ma-ni Pad-may Hum.',
    intro: 'Om Mani Padme Hum is the mantra of compassion: the jewel in the lotus. Listen to each sound.',
    sounds: ['Mah.', 'Nee.', 'Pahd.', 'May.', 'Hoom.'],
    whole: 'Om. Mah-nee. Pahd-may. Hoom.',
    chants: 3,
    close: 'May your heart be open and kind.',
  },
  {
    id: 'lokah-samastah', name: 'Lokah Samastah', sanskrit: 'Lokāḥ Samastāḥ Sukhino Bhavantu', meaning: 'May all beings everywhere be happy and free',
    summary: 'A wish for every being: Lo-kah Sa-mas-tah Su-khi-no Bha-van-tu.',
    intro: 'Lokah Samastah Sukhino Bhavantu means, may all beings everywhere be happy and free. Listen to each word.',
    sounds: ['Loh-kah.', 'Sah-mahs-tah.', 'Soo-khee-noh.', 'Bah-vahn-too.'],
    whole: 'Loh-kah. Sah-mahs-tah. Soo-khee-noh. Bah-vahn-too.',
    chants: 2,
    close: 'Send this wish out to everyone you know, and everyone you do not.',
  },
];

const TOGETHER = 'Now chant with me.';

export const MANTRAS: PostureLesson[] = SPECS.map((m) => {
  const chant = Math.max(5, Math.round(m.whole.length / 4));
  return {
    ...base,
    id: `mantra-${m.id}`,
    name: m.name,
    sanskrit: m.sanskrit,
    meaning: m.meaning,
    summary: m.summary,
    description: `${m.meaning}. ${m.summary}`,
    benefits: ['Steadies attention', 'Lengthens and slows the exhale'],
    technique: [...m.sounds, m.whole],
    segments: [
      seg('Meaning', [m.intro], 9),
      ...m.sounds.map((s) => seg('Listen', [s], 4.5)),
      seg('Slowly', [m.whole], chant + 1),
      seg('Together', [TOGETHER], 3),
      ...Array.from({ length: m.chants }, () => seg('Chant', [m.whole], chant + 3)),
      seg('Silence', [m.close], 14),
    ],
  };
});
