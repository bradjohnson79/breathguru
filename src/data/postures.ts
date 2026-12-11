import type { PostureLesson, PostureSegment } from './types';

// Guided posture lessons: the guru stands, then moves into the posture while
// explaining it, then settles there and breathes with you. Lines are shared by
// all three gurus and recorded in each guru's voice.

const seg = (stage: string, pose: PostureSegment['pose'], lines: string[], seconds: number, prop?: PostureSegment['prop']): PostureSegment => ({
  stage, pose, lines, seconds, prop,
});

const base = {
  category: 'posture' as const,
  level: 'beginner' as const,
  benefits: ['A steady, comfortable base for breathwork and meditation', 'Protects the knees, hips and back', 'Lets the breath move freely'],
  cautions: ['Never force a posture. Use cushions and props freely, and choose a chair or lying down whenever sitting on the floor is uncomfortable.'],
  tags: ['posture', 'foundation'],
};

export const POSTURES: PostureLesson[] = [
  {
    ...base,
    type: 'posture',
    id: 'posture-chair',
    name: 'Sitting on a Chair',
    sanskrit: 'Chair Pose for Breathwork',
    meaning: 'A steady seat for every body',
    summary: 'Meditating in a chair is perfectly fine: sit tall on a sturdy chair, feet flat and uncrossed, spine straight.',
    description: 'The most accessible seat for breathwork. A sturdy chair lets you keep the spine upright and the breath free without any strain on the hips or knees.',
    technique: ['Sit tall on a sturdy chair with your feet flat on the floor and uncrossed.', 'Keep the spine straight. A small cushion behind the lower back can support you; keep it low so the chest and lungs stay free.', 'Rest your hands on your thighs and soften the shoulders.'],
    posture: 'A sturdy, armless chair.',
    segments: [
      seg('Arrive', 'standing', ["Let's learn to sit on a chair for breathwork.", 'Meditating in a chair is perfectly fine, as long as your spine stays straight.'], 11),
      seg('Sit tall', 'chair', ['Sit on a sturdy chair, toward the front edge.', 'Place your feet flat on the floor, hip-width apart and uncrossed.'], 11, 'chair'),
      seg('Lengthen', 'chair', [
        'Lift tall through the spine, so it stays straight and easy.',
        'For support, you can place a small cushion behind your lower back. Keep it low, so your chest and lungs stay free to breathe fully.',
        'Rest your hands on your thighs. Soften your shoulders and jaw.',
      ], 24, 'chair'),
      seg('Breathe', 'chair', ['Stay here and breathe naturally. This is your seat for practice.'], 30, 'chair'),
    ],
  },
  {
    ...base,
    type: 'posture',
    id: 'posture-sukhasana',
    name: 'Easy Cross-Legged',
    sanskrit: 'Sukhasana',
    meaning: 'Easy, joyful seat',
    summary: 'Sit on a cushion so your hips are higher than your knees, shins crossed loosely in front.',
    description: 'The classic seat for pranayama. Raising the hips on a cushion tilts the pelvis forward so the spine can rise without effort.',
    technique: ['Sit on a folded blanket or cushion so your hips sit slightly higher than your knees.', 'Cross your shins loosely in front of you.', 'Place cushions under your knees if they feel strained.'],
    posture: 'A firm cushion or folded blanket.',
    segments: [
      seg('Arrive', 'standing', ["Let's learn the easy cross-legged seat, Sukhasana."], 5),
      seg('Sit', 'sukhasana', ['Sit on a folded blanket or cushion, so your hips are a little higher than your knees.', 'Cross your shins loosely in front of you, each foot under the opposite knee.'], 13, 'cushion'),
      seg('Support', 'sukhasana', ['If your knees feel strained, slip a cushion under each knee.', 'Rest your hands on your knees and lengthen the spine.'], 11, 'cushion'),
      seg('Hands', 'sukhasana', [
        'Now the hands. Rest them on your knees or thighs, wherever your arms hang without strain.',
        'Palms down feels grounding and calming. Palms up feels open and receptive.',
        'You can also join the thumb and index finger, in Chin or Jnana mudra. You will find them in Mudras.',
      ], 17, 'cushion'),
      seg('Breathe', 'sukhasana', ['Stay here and breathe naturally. This is your seat for practice.'], 30, 'cushion'),
    ],
  },
  {
    ...base,
    type: 'posture',
    id: 'posture-seiza',
    name: 'Kneeling',
    sanskrit: 'Vajrasana / Seiza',
    meaning: 'Thunderbolt seat',
    summary: 'Kneel with shins and feet on the floor, hips resting on a cushion or bench between the heels.',
    description: 'A kneeling seat that keeps the spine naturally upright. A cushion or meditation bench between the heels takes the pressure off the knees and ankles.',
    technique: ['Kneel with your shins and the tops of your feet on the floor.', 'Rest your hips on a cushion or meditation bench between your heels.', 'Rest your hands on your thighs and sit tall.'],
    posture: 'A meditation bench or a firm cushion.',
    segments: [
      seg('Arrive', 'standing', ["Let's learn the kneeling seat, Vajrasana, also called Seiza."], 6),
      seg('Kneel', 'seiza', ['Kneel with your shins and the tops of your feet on the floor.', 'Rest your hips on a cushion or meditation bench between your heels, to take pressure off your knees and ankles.'], 14, 'bench'),
      seg('Settle', 'seiza', ['Rest your hands on your thighs and sit tall.'], 6, 'bench'),
      seg('Hands', 'seiza', [
        'Now the hands. Rest them on your knees or thighs, wherever your arms hang without strain.',
        'Palms down feels grounding and calming. Palms up feels open and receptive.',
        'You can also join the thumb and index finger, in Chin or Jnana mudra. You will find them in Mudras.',
      ], 17, 'bench'),
      seg('Breathe', 'seiza', ['Stay here and breathe naturally. This is your seat for practice.'], 30, 'bench'),
    ],
  },
  {
    ...base,
    type: 'posture',
    id: 'posture-lotus',
    name: 'Half and Full Lotus',
    sanskrit: 'Ardha Padmasana / Padmasana',
    meaning: 'Lotus seat',
    level: 'advanced',
    summary: 'Tuck one or both feet onto the opposite thighs. Skip it if the hips or knees feel tight.',
    description: 'The traditional seat of the yogis. It is very stable once the hips are open, but it is not required for good meditation, and it should never be forced.',
    technique: ['Begin cross-legged on a cushion.', 'For half lotus, tuck one foot onto the opposite thigh or calf.', 'For full lotus, tuck both feet onto the opposite thighs.', 'Skip this if your hips or knees feel tight or forced.'],
    posture: 'A firm cushion.',
    cautions: ['Skip lotus if your hips or knees feel tight or forced. It is not required for good meditation. Never pull a foot into place.'],
    segments: [
      seg('Arrive', 'standing', ["Let's learn half and full lotus."], 4),
      seg('Half lotus', 'sukhasana', ['Begin cross-legged. For half lotus, tuck one foot onto the opposite thigh or calf.'], 9, 'cushion'),
      seg('Full lotus', 'lotus', ['For full lotus, tuck both feet onto the opposite thighs.', "Skip this if your hips or knees feel tight or forced. Lotus isn't required for good meditation."], 13, 'cushion'),
      seg('Hands', 'lotus', [
        'Now the hands. Rest them on your knees or thighs, wherever your arms hang without strain.',
        'Palms down feels grounding and calming. Palms up feels open and receptive.',
        'You can also join the thumb and index finger, in Chin or Jnana mudra. You will find them in Mudras.',
      ], 17, 'cushion'),
      seg('Breathe', 'lotus', ['Stay here and breathe naturally. This is your seat for practice.'], 30, 'cushion'),
    ],
  },
  {
    ...base,
    type: 'posture',
    id: 'posture-savasana',
    name: 'Lying Down',
    sanskrit: 'Savasana',
    meaning: 'Resting pose',
    summary: 'Lie on your back, legs long, arms away from the body, palms up.',
    description: 'The posture for yoga nidra and gentle breathing before sleep. The whole body is supported, so the breath can become slow and soft.',
    technique: ['Lie on your back on a mat, legs long and a little apart.', 'Let your feet fall open and rest your arms away from the body, palms up.', 'Place a cushion under your knees if your lower back feels tight.'],
    posture: 'A mat or blanket on the floor, or your bed.',
    segments: [
      seg('Arrive', 'standing', ["Let's learn to lie down for practice, Savasana."], 5),
      seg('Lie down', 'savasana', ['Lie on your back on a mat, legs long and a little apart.', 'Let your feet fall open. Rest your arms a little away from your body, palms facing up.'], 14, 'mat'),
      seg('Support', 'savasana', ['If your lower back feels tight, place a cushion under your knees.'], 6, 'mat'),
      seg('Breathe', 'savasana', ['Let the whole body be heavy and still. Breathe naturally.'], 30, 'mat'),
    ],
  },
  {
    ...base,
    type: 'posture',
    id: 'posture-standing',
    name: 'Standing',
    sanskrit: 'Tadasana',
    meaning: 'Mountain pose',
    summary: 'Stand tall, feet hip-width apart, arms long, for energizing breathwork.',
    description: 'A standing posture for breathwork that wakes the body up: the lungs have the most room, and it suits energizing breaths and breathing outdoors.',
    technique: ['Stand with your feet hip-width apart, weight even through both feet.', 'Soften the knees, lengthen the spine and let the arms hang long.', 'Relax the shoulders and keep the chin level.'],
    posture: 'Standing on a stable surface.',
    segments: [
      seg('Arrive', 'standing', ["Let's learn the standing posture for breathwork, Tadasana, mountain pose."], 6),
      seg('Ground', 'standing', ['Stand with your feet hip-width apart, weight even through both feet.', 'Soften the knees, lengthen the spine, and let your arms hang long by your sides.'], 13),
      seg('Align', 'standing', ['Relax the shoulders away from the ears. Keep the chin level.'], 6),
      seg('Breathe', 'standing', ['Stand here and breathe naturally, steady as a mountain.'], 30),
    ],
  },
];

/** Clip keys for a lesson's lines, in order: '<id with _>_<n>', a repeated line reusing its clip. */
export function lessonClipKeys(lesson: PostureLesson): string[][] {
  const prefix = lesson.id.replace(/-/g, '_');
  const seen = new Map<string, string>();
  return lesson.segments.map((s) =>
    s.clipKeys ?? s.lines.map((l) => {
      if (!seen.has(l)) seen.set(l, `${prefix}_${seen.size}`);
      return seen.get(l)!;
    }),
  );
}
/** @deprecated use lessonClipKeys */
export const postureClipKeys = lessonClipKeys;
