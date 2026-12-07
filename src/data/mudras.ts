import type { MudraName, PostureLesson, PostureName, PostureSegment } from './types';

// Mudras for breathwork. The guru sits and shows the mudra; a close-up circle below the
// navel shows the hands forming it in 3D. Lines are shared and recorded in each guru's voice.

const seg = (stage: string, pose: PostureName, lines: string[], seconds: number, mudra?: MudraName): PostureSegment => ({ stage, pose, lines, seconds, mudra });

/** Room for every line at the slowest guru's pace (about 11 characters a second), plus a pause. */
const fit = (lines: string[], pause = 2) => Math.ceil(lines.reduce((t, l) => t + l.length / 11 + pause, 1));

const base = {
  type: 'posture' as const,
  category: 'mudra' as const,
  level: 'beginner' as const,
  cautions: ['Hold the hands lightly. A mudra is a gentle gesture, never a strain.'],
  posture: 'Any comfortable seat: a chair, cross-legged or kneeling.',
  tags: ['mudra', 'hands'],
};

interface MudraSpec {
  id: MudraName;
  name: string;
  sanskrit: string;
  meaning: string;
  summary: string;
  benefits: string[];
  pose: PostureName;
  intro: string;
  form: string[];
  when: string;
  /** Why it is useful, what is noticed over time, and when to reach for it. */
  why: string;
  overTime: string;
  feeling: string;
  hold: string;
}

const SPECS: MudraSpec[] = [
  {
    id: 'chin', name: 'Chin Mudra', sanskrit: 'Chin Mudra', meaning: 'Gesture of consciousness', pose: 'sukhasana',
    summary: 'Index finger and thumb touch, palms down on the knees. Grounding and calming.',
    benefits: ['Grounding and calming', 'Steadies slow breathing'],
    intro: 'This is Chin mudra, the gesture of consciousness.',
    form: ['Touch the tip of your index finger to the tip of your thumb, making a gentle circle.', 'Let the other three fingers stay long and relaxed.', 'Rest your hands on your knees, palms facing down.'],
    when: 'Palms down is grounding and calming. Use it for slow, steady breathing, like Ujjayi or the Three-Part Breath.',
    why: 'In yoga, the thumb stands for universal consciousness, and the index finger for the individual self. Joining them is a quiet reminder that the two are one, and it gives the mind something simple to rest on.',
    overTime: 'With regular practice, many people find their breathing slows more easily, and they feel steadier and more grounded.',
    feeling: 'Use it when you are feeling restless, scattered, or anxious.',
    hold: 'Hold Chin mudra and breathe slowly with me.',
  },
  {
    id: 'jnana', name: 'Jnana Mudra', sanskrit: 'Jñāna Mudra', meaning: 'Gesture of wisdom', pose: 'sukhasana',
    summary: 'Index finger and thumb touch, palms up on the knees. Open and receptive.',
    benefits: ['Open and receptive', 'Supports meditation'],
    intro: 'This is Jnana mudra, the gesture of wisdom.',
    form: ['Join the tips of the index finger and the thumb, just as in Chin mudra.', 'Now turn the palms to face up, resting the backs of the hands on your knees.'],
    when: 'Palms up feels open and receptive. Use it for meditation and quiet breathing.',
    why: 'It is the same joining of thumb and index finger, but with open palms, inviting calm and clear attention.',
    overTime: 'Over time, it can make it easier to settle into stillness, and to think clearly.',
    feeling: 'Use it when you are feeling closed off, dull, or in need of clarity.',
    hold: 'Hold Jnana mudra and breathe slowly with me.',
  },
  {
    id: 'dhyana', name: 'Dhyana Mudra', sanskrit: 'Dhyāna Mudra', meaning: 'Gesture of meditation', pose: 'dhyana',
    summary: 'Hands in the lap, right on left, palms up, thumb tips touching.',
    benefits: ['Settles the mind', 'Good for long, quiet practice'],
    intro: 'This is Dhyana mudra, the gesture of meditation.',
    form: ['Rest both hands in your lap, palms facing up.', 'Place the right hand on top of the left, and let the tips of the thumbs touch, forming an oval.'],
    when: 'It settles the mind. Use it for long, quiet practices and meditation.',
    why: 'Resting the hands in the lap lets the arms and shoulders relax completely, so nothing pulls you out of stillness.',
    overTime: 'Practised often, it becomes a signal to the body that it is time to be still, and meditation comes more easily.',
    feeling: 'Use it when your mind feels busy, or when you want to go deeper into quiet.',
    hold: 'Rest your hands in Dhyana mudra and breathe with me.',
  },
  {
    id: 'anjali', name: 'Anjali Mudra', sanskrit: 'Añjali Mudra', meaning: 'Gesture of greeting and gratitude', pose: 'anjali',
    summary: 'Palms together in front of the heart. To begin and close your practice.',
    benefits: ['Centres attention at the heart', 'A moment of gratitude'],
    intro: 'This is Anjali mudra, the gesture of greeting and gratitude.',
    form: ['Bring the palms together in front of your heart, fingers pointing up.', 'Press the palms gently and evenly, and let the elbows soften out to the sides.'],
    when: 'Use it to begin and to close your practice, with a moment of gratitude.',
    why: 'Pressing the palms together brings both sides of the body to the centre, and draws your attention to the heart.',
    overTime: 'Over time, beginning and ending with gratitude can make your practice feel warmer and more connected.',
    feeling: 'Use it when you are feeling disconnected, or whenever you want to begin or end with gratitude.',
    hold: 'Hold Anjali mudra and breathe into your heart.',
  },
  {
    id: 'vishnu', name: 'Vishnu Mudra', sanskrit: 'Viṣṇu Mudra', meaning: 'The hand for alternate nostril breathing', pose: 'nadi',
    summary: 'Right hand, index and middle fingers folded. Thumb and ring finger close the nostrils.',
    benefits: ['The hand position for Nadi Shodhana'],
    intro: 'This is Vishnu mudra, the hand for alternate nostril breathing.',
    form: ['Use your right hand. Fold the index and middle fingers down into the palm.', 'The thumb will close the right nostril, and the ring finger will close the left.'],
    when: 'Use it for Nadi Shodhana, alternate nostril breathing.',
    why: 'Folding the first two fingers out of the way lets the thumb and ring finger close each nostril gently, without pressing on the face.',
    overTime: 'With practice, alternate nostril breathing often feels smoother, and many people notice a calmer, more balanced mind.',
    feeling: 'Use it when you are feeling unbalanced, scattered, or unable to settle.',
    hold: 'Hold Vishnu mudra lightly, and breathe gently.',
  },
  {
    id: 'prana', name: 'Prana Mudra', sanskrit: 'Prāṇa Mudra', meaning: 'Gesture of vital energy', pose: 'sukhasana',
    summary: 'Ring and little fingers touch the thumb, palms up. Uplifting.',
    benefits: ['Uplifting and energizing'],
    intro: 'This is Prana mudra, the gesture of vital energy.',
    form: ['Touch the tips of your ring finger and little finger to the tip of your thumb.', 'Keep the index and middle fingers long. Rest the hands on your knees, palms up.'],
    when: 'It is uplifting and energizing. Use it before or after energizing breaths.',
    why: 'In yoga, the ring and little fingers are linked with the earth and water elements. Joining them with the thumb is said to awaken vital energy.',
    overTime: 'Over time, many people use it to feel more alert and refreshed, without the edge of strong stimulation.',
    feeling: 'Use it when you are feeling tired, low, or sluggish.',
    hold: 'Hold Prana mudra and breathe with me.',
  },
  {
    id: 'adi', name: 'Adi Mudra', sanskrit: 'Ādi Mudra', meaning: 'The first gesture', pose: 'sukhasana',
    summary: 'Thumb folded into the palm under a soft fist. Calming; deepens the breath.',
    benefits: ['Calms the nervous system', 'Helps the breath reach deeper into the chest'],
    intro: 'This is Adi mudra, the first gesture.',
    form: ['Fold your thumb into the palm, and gently close the fingers over it, making a soft fist.', 'Rest the fists on your thighs, palms facing down.'],
    when: 'It calms the nervous system and helps the breath reach deeper into the chest.',
    why: 'Closing the hand around the thumb draws the attention inward, and helps the breath move into the upper chest.',
    overTime: 'With regular practice, it can help the breath feel fuller, and the nervous system quieter.',
    feeling: 'Use it when you are feeling tense or overstimulated, or when your breathing feels shallow.',
    hold: 'Hold Adi mudra and breathe deeply with me.',
  },
];

export const MUDRAS: PostureLesson[] = SPECS.map((m) => ({
  ...base,
  id: `mudra-${m.id}`,
  name: m.name,
  sanskrit: m.sanskrit,
  meaning: m.meaning,
  summary: m.summary,
  description: `${m.meaning}. ${m.summary}`,
  benefits: m.benefits,
  technique: [...m.form, m.why, m.overTime, m.when, m.feeling],
  mudra: m.id,
  segments: [
    seg('Arrive', 'sukhasana', [m.intro], 5),
    // Shown slowly in the close-up while the guru describes each step.
    seg('How', m.pose, m.form, Math.max(6 + m.form.length * 7, fit(m.form, 4)), m.id),
    seg('Why', m.pose, [m.why], fit([m.why]), m.id),
    seg('Over time', m.pose, [m.overTime], fit([m.overTime]), m.id),
    seg('When', m.pose, [m.when, m.feeling], fit([m.when, m.feeling]), m.id),
    seg('Breathe', m.pose, [m.hold], 30, m.id),
  ],
}));
