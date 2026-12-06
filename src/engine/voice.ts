import * as Speech from 'expo-speech';

import type { Guru } from '../data/gurus';

/** Shared speaking state, read every frame by the 3D guru to move their mouth. */
export const voiceState = { speaking: false, queued: 0 };

export function speakAs(guru: Guru, text: string, interrupt = false) {
  if (interrupt) stopSpeaking();
  voiceState.queued++;
  const done = () => {
    voiceState.queued = Math.max(0, voiceState.queued - 1);
    if (voiceState.queued === 0) voiceState.speaking = false;
  };
  Speech.speak(text, {
    pitch: guru.voice.pitch,
    rate: guru.voice.rate,
    language: 'en-US',
    onStart: () => {
      voiceState.speaking = true;
    },
    onDone: done,
    onStopped: done,
    onError: done,
  });
}

export function stopSpeaking() {
  Speech.stop();
  voiceState.queued = 0;
  voiceState.speaking = false;
}
