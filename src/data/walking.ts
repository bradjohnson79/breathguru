import type { PostureLesson, PostureName, PostureSegment } from './types';

// Walking meditation: the guru walks slowly along a path through the worlds and
// teaches how to breathe with the steps, first counted in steps ("In... two"),
// then freely. Lines are shared and recorded in each guru's voice.

/** Room for every line at the slowest guru's pace (about 11 characters a second), plus a pause. */
const fit = (lines: string[], pause = 2) => Math.ceil(lines.reduce((t, l) => t + l.length / 11 + pause, 1));

const seg = (stage: string, pose: PostureName, lines: string[], walk?: PostureSegment['walk'], extra = 0): PostureSegment => ({
  stage, pose, lines, seconds: fit(lines) + extra, walk,
});

/** Seconds per step: slow and unhurried. */
const STEP = 1.5;

export const WALKS: PostureLesson[] = [
  {
    type: 'posture',
    category: 'walking',
    level: 'beginner',
    id: 'walking-meditation',
    name: 'Walking Meditation',
    sanskrit: 'Mindful Walking',
    meaning: 'Breath and steps moving together',
    summary: 'Walk slowly and breathe with your steps: in for two steps, out for two, then longer, then freely.',
    description:
      'A moving meditation for when sitting still feels hard. The guru walks beside you and counts the breath in steps, so the breath, the feet and the mind settle into one easy rhythm.',
    technique: [
      'Stand tall and feel your weight through the soles of your feet.',
      'Let your arms hang loosely, or rest your hands together in front of your belly. Rest your gaze softly on the ground a few steps ahead.',
      'Walk slowly. Feel each step: lift, move, place.',
      'Breathe through the nose. In for two steps, out for two steps. Then in for three, out for three.',
      'Let the steps follow the breath. Never force the breath to keep up with your feet.',
      'Finally let the counting go and simply walk, feeling each foot meet the ground.',
    ],
    posture: 'Any quiet place where you can take ten to twenty calm steps: a hallway, a garden or a path.',
    benefits: [
      'Calms a restless mind while the body moves',
      'Joins breath, movement and attention in one rhythm',
      'Grounds you in the body and the present moment',
      'A gentle practice when sitting feels hard or you feel sleepy',
    ],
    cautions: ['Walk somewhere safe and level, with your eyes open. If you feel dizzy, stop and breathe normally.'],
    tags: ['walking', 'mindfulness', 'grounding'],
    segments: [
      seg('Arrive', 'standing', [
        'Welcome to walking meditation. We will walk slowly, and let the breath and the steps move together.',
        'You can practise anywhere you can take ten or twenty calm steps: a hallway, a garden, or a quiet path.',
      ]),
      seg('Stand', 'standing', [
        'Stand tall, and feel the weight of your body through the soles of your feet.',
        'Let your arms hang loosely, or rest your hands lightly together in front of your belly.',
        'Rest your gaze softly on the ground, a few steps ahead of you.',
      ]),
      seg('How', 'standing', [
        'Each step has three parts: lift the foot, move it forward, and place it down. Feel each one.',
        'Breathe through the nose, slow and easy. Let the steps follow the breath. Never force the breath to keep up with your feet.',
      ]),
      seg('Begin', 'walking', [
        "Let's begin walking. Breathe in for two steps, and out for two steps.",
      ], { inhale: 2, exhale: 2, stepSeconds: STEP, rounds: 6 }),
      seg('Lengthen', 'walking', [
        'Good. Now lengthen the breath. In for three steps, and out for three steps.',
      ], { inhale: 3, exhale: 3, stepSeconds: STEP, rounds: 5 }),
      seg('Why', 'walking', [
        'Walking meditation joins the breath, the body and the mind in one gentle rhythm.',
        'Over time, it calms a restless mind, steadies the breath, and helps you feel at home in your body.',
        'It is a good choice when you feel restless, anxious or sleepy, or when sitting still feels hard.',
      ]),
      seg('Deepen', 'walking', [
        'If it feels easy, let the out breath grow a little longer. In for three steps, out for four.',
      ], { inhale: 3, exhale: 4, stepSeconds: STEP, rounds: 4 }),
      seg('Freely', 'walking', [
        'Now let the counting go. Simply walk, and breathe naturally, feeling each foot meet the ground.',
        'If your mind wanders, gently bring it back to the soles of your feet.',
      ], undefined, 20),
      seg('Close', 'standing', [
        'Slowly come to a stop. Stand still, and feel your whole body breathing.',
        'Notice how calm and steady you feel. Carry this easy rhythm with you into your day.',
      ], undefined, 4),
    ],
  },
];
