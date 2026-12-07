import type { MudraName, PostureLesson, PostureName, PostureSegment } from './types';

// Mudras for breathwork. The guru sits and shows the mudra; a close-up circle below the
// navel shows the hands forming it in 3D. Lines are shared and recorded in each guru's voice.

const seg = (stage: string, pose: PostureName, lines: string[], seconds: number, mudra?: MudraName): PostureSegment => ({ stage, pose, lines, seconds, mudra });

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
    hold: 'Hold Chin mudra and breathe slowly with me.',
  },
  {
    id: 'jnana', name: 'Jnana Mudra', sanskrit: 'Jñāna Mudra', meaning: 'Gesture of wisdom', pose: 'sukhasana',
    summary: 'Index finger and thumb touch, palms up on the knees. Open and receptive.',
    benefits: ['Open and receptive', 'Supports meditation'],
    intro: 'This is Jnana mudra, the gesture of wisdom.',
    form: ['Join the tips of the index finger and the thumb, just as in Chin mudra.', 'Now turn the palms to face up, resting the backs of the hands on your knees.'],
    when: 'Palms up feels open and receptive. Use it for meditation and quiet breathing.',
    hold: 'Hold Jnana mudra and breathe slowly with me.',
  },
  {
    id: 'dhyana', name: 'Dhyana Mudra', sanskrit: 'Dhyāna Mudra', meaning: 'Gesture of meditation', pose: 'dhyana',
    summary: 'Hands in the lap, right on left, palms up, thumb tips touching.',
    benefits: ['Settles the mind', 'Good for long, quiet practice'],
    intro: 'This is Dhyana mudra, the gesture of meditation.',
    form: ['Rest both hands in your lap, palms facing up.', 'Place the right hand on top of the left, and let the tips of the thumbs touch, forming an oval.'],
    when: 'It settles the mind. Use it for long, quiet practices and meditation.',
    hold: 'Rest your hands in Dhyana mudra and breathe with me.',
  },
  {
    id: 'anjali', name: 'Anjali Mudra', sanskrit: 'Añjali Mudra', meaning: 'Gesture of greeting and gratitude', pose: 'anjali',
    summary: 'Palms together in front of the heart. To begin and close your practice.',
    benefits: ['Centres attention at the heart', 'A moment of gratitude'],
    intro: 'This is Anjali mudra, the gesture of greeting and gratitude.',
    form: ['Bring the palms together in front of your heart, fingers pointing up.', 'Press the palms gently and evenly, and let the elbows soften out to the sides.'],
    when: 'Use it to begin and to close your practice, with a moment of gratitude.',
    hold: 'Hold Anjali mudra and breathe into your heart.',
  },
  {
    id: 'vishnu', name: 'Vishnu Mudra', sanskrit: 'Viṣṇu Mudra', meaning: 'The hand for alternate nostril breathing', pose: 'nadi',
    summary: 'Right hand, index and middle fingers folded. Thumb and ring finger close the nostrils.',
    benefits: ['The hand position for Nadi Shodhana'],
    intro: 'This is Vishnu mudra, the hand for alternate nostril breathing.',
    form: ['Use your right hand. Fold the index and middle fingers down into the palm.', 'The thumb will close the right nostril, and the ring finger will close the left.'],
    when: 'Use it for Nadi Shodhana, alternate nostril breathing.',
    hold: 'Hold Vishnu mudra lightly, and breathe gently.',
  },
  {
    id: 'prana', name: 'Prana Mudra', sanskrit: 'Prāṇa Mudra', meaning: 'Gesture of vital energy', pose: 'sukhasana',
    summary: 'Ring and little fingers touch the thumb, palms up. Uplifting.',
    benefits: ['Uplifting and energizing'],
    intro: 'This is Prana mudra, the gesture of vital energy.',
    form: ['Touch the tips of your ring finger and little finger to the tip of your thumb.', 'Keep the index and middle fingers long. Rest the hands on your knees, palms up.'],
    when: 'It is uplifting and energizing. Use it before or after energizing breaths.',
    hold: 'Hold Prana mudra and breathe with me.',
  },
  {
    id: 'adi', name: 'Adi Mudra', sanskrit: 'Ādi Mudra', meaning: 'The first gesture', pose: 'sukhasana',
    summary: 'Thumb folded into the palm under a soft fist. Calming; deepens the breath.',
    benefits: ['Calms the nervous system', 'Helps the breath reach deeper into the chest'],
    intro: 'This is Adi mudra, the first gesture.',
    form: ['Fold your thumb into the palm, and gently close the fingers over it, making a soft fist.', 'Rest the fists on your thighs, palms facing down.'],
    when: 'It calms the nervous system and helps the breath reach deeper into the chest.',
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
  technique: [...m.form, m.when],
  mudra: m.id,
  segments: [
    seg('Arrive', 'sukhasana', [m.intro], 5),
    seg('Form', m.pose, m.form, 4 + m.form.length * 6, m.id),
    seg('When', m.pose, [m.when], 8, m.id),
    seg('Breathe', m.pose, [m.hold], 30, m.id),
  ],
}));
