// Shared types for the Prana Guru exercise database.
// The dataset is plain data (no React Native imports) so it can be validated,
// tested and later exported to other formats (JSON, SQL seed, CMS) unchanged.

export type Nostril = 'left' | 'right' | 'both';

export type PhaseKind =
  | 'inhale' // breath in
  | 'hold' // retention with full lungs (antara kumbhaka)
  | 'exhale' // breath out
  | 'holdEmpty' // retention with empty lungs (bahya kumbhaka)
  | 'rapid' // rapid rhythmic breathing (kapalabhati / bhastrika pumps)
  | 'guided'; // spoken guidance with free natural breathing (yoga nidra)

export type BreathSound = 'ocean' | 'hum' | 'om' | 'hiss' | 'cooling';

export interface BreathPhase {
  kind: Exclude<PhaseKind, 'guided'>;
  /** Duration in seconds. For `rapid`, total duration = beats * beatSeconds. */
  seconds: number;
  /** Which nostril is open. Omitted means "through the nose, both nostrils". */
  nostril?: Nostril;
  /** Breathe through the mouth (e.g. Sheetali inhale). */
  mouth?: boolean;
  sound?: BreathSound;
  /** For `rapid`: number of pumps and seconds per pump. */
  beats?: number;
  beatSeconds?: number;
  /** Short on-screen instruction shown during the phase. */
  instruction?: string;
}

export interface ExerciseVariant {
  id: string;
  label: string; // e.g. "Beginner 4 : 4"
  level: Level;
  /** One cycle; repeated once per round. */
  cycle: BreathPhase[];
  defaultRounds: number;
  minRounds: number;
  maxRounds: number;
}

export type Level = 'beginner' | 'intermediate' | 'advanced';

export type Category = 'calming' | 'energizing' | 'balancing' | 'cooling' | 'focus' | 'nidra' | 'posture' | 'mudra' | 'mantra' | 'walking';

export interface NidraSegment {
  /** Stage name, shown on screen (e.g. "Sankalpa"). */
  stage: string;
  /** Lines spoken in order, spread evenly over the segment. */
  lines: string[];
  /** Total segment length in seconds (includes silence after the lines). */
  seconds: number;
}

interface ExerciseBase {
  id: string;
  name: string;
  sanskrit: string;
  /** Pronunciation-friendly or literal meaning of the Sanskrit name. */
  meaning: string;
  category: Category;
  level: Level;
  summary: string;
  description: string;
  benefits: string[];
  /** Who should avoid or modify the practice. Always shown before starting. */
  cautions: string[];
  /** Step-by-step technique, shown on the detail screen. */
  technique: string[];
  posture: string;
  tags: string[];
  /** Shown as a disclaimer the user must accept before starting (advanced-only practices). */
  advancedNotice?: string;
}

export interface PranayamaExercise extends ExerciseBase {
  type: 'pranayama';
  variants: ExerciseVariant[];
  /**
   * Taught by all three gurus together: they first demonstrate one cycle slowly,
   * then one at normal speed, and then you join them for the rounds.
   */
  demo?: 'bellows' | 'nadi';
}

export interface NidraExercise extends ExerciseBase {
  type: 'nidra';
  segments: NidraSegment[];
}

export type PostureName = 'standing' | 'chair' | 'sukhasana' | 'seiza' | 'lotus' | 'savasana' | 'anjali' | 'dhyana' | 'nadi' | 'walking';
export type MudraName = 'chin' | 'jnana' | 'dhyana' | 'anjali' | 'vishnu' | 'prana' | 'adi';
export type PostureProp = 'chair' | 'cushion' | 'bench' | 'mat';

export interface PostureSegment {
  stage: string;
  /** The guru's posture during this segment; they move into it smoothly. */
  pose: PostureName;
  prop?: PostureProp;
  /** Lines spoken in order. Each has a recorded clip '<lesson id with _>_<n>' (see lessonClipKeys). */
  lines: string[];
  /** Explicit clip keys for `lines`, when a lesson was reordered after its lines were recorded. */
  clipKeys?: string[];
  seconds: number;
  /** Mudra lessons: the hands shown forming this mudra in the close-up circle. */
  mudra?: MudraName;
  /** Walking meditation: after the lines, breathe in for `inhale` steps and out for `exhale` steps, `rounds` times. */
  walk?: { inhale: number; exhale: number; stepSeconds: number; rounds: number };
  /** Mantras: a chant recording (src/data/chants.ts key) played instead of the guru's recorded line, when one exists. */
  chant?: string;
}

/**
 * A guided lesson: how to sit, kneel, lie or stand (category 'posture'), a hand
 * mudra ('mudra') or a mantra ('mantra'). The guru speaks each line in turn.
 */
export interface PostureLesson extends ExerciseBase {
  type: 'posture';
  segments: PostureSegment[];
  /** Mudra lessons: the mudra this lesson teaches. */
  mudra?: MudraName;
}

export type Exercise = PranayamaExercise | NidraExercise | PostureLesson;
