// What the gurus say about the user's heart rate, when a monitor is connected.
// The same words for every guru, recorded in each guru's voice (clip keys hr_<line>).
import type { HeartLine } from '../engine/hr/coach';
import type { Utterance } from './gurus';

export const HEART_LINES: Record<HeartLine, string> = {
  connected: 'I can feel your heartbeat now. We will listen to it together.',
  settling: 'Your heart is beginning to slow. Beautiful.',
  calm: 'Your heart has settled into calm. Stay with this.',
  high: 'Your heart is working a little hard. Soften, and lengthen the exhale.',
  rapid: 'Your heart rises with this practice. That is natural.',
  rest: 'Your heart rate is high. Pause, and breathe normally until it settles.',
  lost: 'I have lost your heart monitor. Keep breathing. I am still with you.',
  complete: 'See how your heart has softened since we began.',
};

export const heartSay = (line: HeartLine): Utterance => ({ text: HEART_LINES[line], clips: [`hr_${line}`] });
