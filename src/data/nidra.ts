import type { NidraExercise, NidraSegment } from './types';

// Yoga nidra scripts are original text written for Breath Guru.
// They follow the classical stages: settling, sankalpa (intention),
// rotation of consciousness, breath awareness, opposite sensations,
// visualisation, sankalpa again, and returning.

const RIGHT_SIDE = [
  'right hand thumb', 'second finger', 'third finger', 'fourth finger', 'little finger',
  'palm of the right hand', 'back of the hand', 'wrist', 'forearm', 'elbow', 'upper arm', 'shoulder',
  'armpit', 'right side of the waist', 'right hip', 'thigh', 'knee', 'calf', 'ankle', 'heel', 'sole of the right foot',
  'right big toe', 'second toe', 'third toe', 'fourth toe', 'little toe',
];
const LEFT_SIDE = RIGHT_SIDE.map((p) => p.replace(/right/g, 'left'));
const BACK_AND_FRONT = [
  'back of the head', 'the whole spine', 'the shoulder blades', 'the whole back',
  'top of the head', 'forehead', 'right eyebrow', 'left eyebrow', 'the space between the eyebrows',
  'right eye', 'left eye', 'right ear', 'left ear', 'right cheek', 'left cheek', 'nose', 'tip of the nose',
  'upper lip', 'lower lip', 'chin', 'throat', 'right chest', 'left chest', 'navel', 'abdomen',
];

/** Rotation of consciousness: names each part with a short pause (about 3 s each). */
function bodyRotation(parts: string[], stage: string, intro?: string): NidraSegment {
  const lines = intro ? [intro, ...parts] : parts;
  return { stage, lines, seconds: lines.length * 3.2 };
}

const settle = (extra: string[] = []): NidraSegment => ({
  stage: 'Settling',
  seconds: 70,
  lines: [
    'Lie down on your back and make yourself completely comfortable.',
    'Let the arms rest a little away from the body, palms facing up. Let the feet fall open.',
    'Gently close your eyes.',
    'Take a deep breath in... and let it go with a sigh.',
    'Once more, breathe in deeply... and let everything go.',
    'Yoga nidra is the practice of resting while remaining aware. There is nothing to do. Simply listen to my voice.',
    ...extra,
    'Say to yourself, mentally: I am going to practise yoga nidra. I will stay awake and aware.',
  ],
});

const awarenessOfBody: NidraSegment = {
  stage: 'Body awareness',
  seconds: 45,
  lines: [
    'Become aware of your body lying on the floor.',
    'Feel the points where the body meets the ground: the back of the head, the shoulders, the hips, the heels.',
    'Feel the whole body, heavy and still.',
    'Be aware of the sounds around you. Let them come and go without following them.',
  ],
};

const sankalpa = (again = false): NidraSegment => ({
  stage: 'Sankalpa',
  seconds: again ? 35 : 40,
  lines: again
    ? [
        'Now remember your sankalpa, the resolve you made at the beginning.',
        'Repeat it mentally three times, with feeling and certainty.',
        'Let it sink deep into the mind, like a seed planted in fertile soil.',
      ]
    : [
        'Now it is time to make your sankalpa, your resolve.',
        'Choose a short, positive sentence about something you wish for your life. For example: I am at peace. Or: I am healthy and strong.',
        'Repeat your sankalpa mentally three times, with full feeling.',
      ],
});

const breathAwareness = (count: number): NidraSegment => ({
  stage: 'Breath awareness',
  seconds: 30 + count * 6,
  lines: [
    'Now become aware of the natural breath. Do not change it. Simply watch.',
    'Feel the breath moving in and out at the nostrils.',
    `Begin counting the breaths backwards from ${count}. Breathing in, ${count}. Breathing out, ${count}. Breathing in, ${count - 1}. Breathing out, ${count - 1}.`,
    'Continue on your own. If you lose count, simply start again.',
  ],
});

const oppositeSensations: NidraSegment = {
  stage: 'Sensations',
  seconds: 70,
  lines: [
    'Now awaken the feeling of heaviness. The whole body is becoming heavy, sinking into the floor.',
    'Heavy arms. Heavy legs. Heavy head. The whole body heavy.',
    'Now awaken the feeling of lightness. The body is becoming light, as light as a feather, floating upward.',
    'Light arms. Light legs. The whole body light and floating.',
    'Now the feeling of warmth. Imagine sitting in warm summer sun. Feel the warmth all over the body.',
    'And now coolness. Imagine a cool breeze on a winter morning. Feel the coolness on the skin.',
    'Let all sensations go. Simply be aware of the body resting.',
  ],
};

const returnToWaking: NidraSegment = {
  stage: 'Returning',
  seconds: 50,
  lines: [
    'Now slowly bring your attention back to the natural breath.',
    'Become aware of your body lying on the floor, and of the room around you.',
    'Begin to move the fingers and the toes. Take a deep breath and stretch in any way that feels good.',
    'When you are ready, roll onto your side and slowly sit up.',
    'Yoga nidra is now complete. Hari Om Tat Sat.',
  ],
};

export const NIDRA: NidraExercise[] = [
  {
    type: 'nidra',
    id: 'nidra-rest',
    name: 'Yoga Nidra: Rest and Reset',
    sanskrit: 'Yoga Nidra',
    meaning: 'Yogic sleep',
    category: 'nidra',
    level: 'beginner',
    summary: 'A complete guided yoga nidra of about 13 minutes for deep rest during the day.',
    description:
      'Yoga nidra guides you into a state between waking and sleeping, where the body rests deeply while awareness remains. This session takes you through all the classical stages and returns you refreshed.',
    benefits: ['Deep physical and mental rest', 'Reduces stress and fatigue', 'Plants a positive intention (sankalpa)'],
    cautions: ['Do not listen while driving or operating machinery.', 'If difficult emotions arise, open your eyes and breathe normally. You can stop at any time.'],
    technique: [
      'Lie on your back in Savasana with a pillow under the knees if you like.',
      'Cover yourself with a blanket, as the body cools during deep rest.',
      'Keep the body still and follow the guidance. Try to stay awake.',
    ],
    posture: 'Lying on the back (Savasana).',
    tags: ['rest', 'stress', 'guided'],
    segments: [
      settle(),
      awarenessOfBody,
      sankalpa(),
      bodyRotation(RIGHT_SIDE, 'Rotation: right side', 'Now we rotate awareness through the body. Mentally repeat each part and feel it. Right side.'),
      bodyRotation(LEFT_SIDE, 'Rotation: left side', 'Left side.'),
      bodyRotation(BACK_AND_FRONT, 'Rotation: back and front', 'Now the back and the front of the body.'),
      { stage: 'Whole body', seconds: 25, lines: ['The whole right side. The whole left side. The whole body together.', 'The whole body. The whole body.'] },
      breathAwareness(27),
      oppositeSensations,
      {
        stage: 'Visualisation',
        seconds: 80,
        lines: [
          'Now see the space in front of your closed eyes. I will name some images. See each one as clearly as you can.',
          'A calm lake at dawn.', 'Mist rising over the water.', 'A lotus flower, opening.', 'A temple bell.',
          'A candle flame, perfectly still.', 'A starry night sky.', 'The ocean, wave after wave.',
          'A golden egg, glowing in the space between the eyebrows.',
          'Let the images fade. Rest in the stillness.',
        ],
      },
      sankalpa(true),
      returnToWaking,
    ],
  },
  {
    type: 'nidra',
    id: 'nidra-sleep',
    name: 'Yoga Nidra for Sleep',
    sanskrit: 'Yoga Nidra',
    meaning: 'Yogic sleep',
    category: 'nidra',
    level: 'beginner',
    summary: 'A slower nidra that lets you drift into natural sleep at the end.',
    description:
      'Designed for bedtime. The guidance is slower and softer, the breath counting is longer, and instead of waking you at the end the session leaves you resting in silence so you can fall asleep.',
    benefits: ['Helps you fall asleep', 'Releases the tension of the day', 'Quiets a busy mind'],
    cautions: ['Do not listen while driving or operating machinery.'],
    technique: ['Practise in bed with the lights low.', 'It is fine to fall asleep. That is the intention of this session.'],
    posture: 'Lying in bed on the back.',
    tags: ['sleep', 'night', 'guided'],
    segments: [
      settle(['Let the day be over. There is nothing left to do tonight.']),
      sankalpa(),
      bodyRotation(RIGHT_SIDE, 'Rotation: right side', 'Bring your awareness to each part as I name it. Right side.'),
      bodyRotation(LEFT_SIDE, 'Rotation: left side', 'Left side.'),
      bodyRotation(BACK_AND_FRONT, 'Rotation: back and front', 'The back and the front of the body.'),
      breathAwareness(54),
      {
        stage: 'Letting go',
        seconds: 60,
        lines: [
          'Feel the body becoming heavier with every breath out.',
          'The bed is holding you completely. You can let go.',
          'Imagine you are floating on a calm, warm sea under a sky full of stars.',
          'Each wave carries you deeper into rest.',
        ],
      },
      sankalpa(true),
      { stage: 'Sleep', seconds: 45, lines: ['Now let go of the practice. You do not need to stay aware any more.', 'Drift into a deep and peaceful sleep. Good night.'] },
    ],
  },
];
