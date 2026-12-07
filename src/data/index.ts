import { MANTRAS } from './mantras';
import { MUDRAS } from './mudras';
import { NIDRA } from './nidra';
import { POSTURES } from './postures';
import { PRANAYAMA } from './pranayama';
import type { Category, Exercise } from './types';
import { WALKS } from './walking';

export * from './types';
export { GURUS, getGuru, DEFAULT_GURU_ID } from './gurus';

export const EXERCISES: Exercise[] = [...PRANAYAMA, ...NIDRA, ...POSTURES, ...MUDRAS, ...MANTRAS, ...WALKS];

export function getExercise(id: string | undefined): Exercise | undefined {
  return EXERCISES.find((e) => e.id === id);
}

export const CATEGORIES: { id: Category | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'calming', label: 'Calming' },
  { id: 'energizing', label: 'Energizing' },
  { id: 'balancing', label: 'Balancing' },
  { id: 'cooling', label: 'Cooling' },
  { id: 'focus', label: 'Focus' },
  { id: 'nidra', label: 'Yoga Nidra' },
  { id: 'walking', label: 'Walking' },
  { id: 'posture', label: 'How to Sit' },
  { id: 'mudra', label: 'Mudras' },
  { id: 'mantra', label: 'Mantras' },
];

export const CATEGORY_LABEL: Record<Category, string> = {
  calming: 'Calming',
  energizing: 'Energizing',
  balancing: 'Balancing',
  cooling: 'Cooling',
  walking: 'Walking',
  focus: 'Focus',
  nidra: 'Yoga Nidra',
  posture: 'How to Sit',
  mudra: 'Mudras',
  mantra: 'Mantras',
};
