import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';

import type { Guru, Utterance } from '../data/gurus';
import { CHANTS } from '../data/chants';
import { VOICE_CLIPS, type VoiceClip } from '../data/voiceClips';

// Guru speech. Lines with a recorded clip for every part play the guru's own
// ElevenLabs voice; anything else (e.g. the yoga nidra scripts) falls back to
// on-device speech. `voiceState.mouth()` gives the 3D guru how open the mouth
// should be right now: from the clip's loudness envelope when a recording is
// playing (real lip sync), or a gentle flap during on-device speech.

const ENV_FPS = 30;

export const voiceState = {
  speaking: false,
  queued: 0,
  /** 0..1 mouth opening for this instant. */
  mouth(t: number) {
    if (current && player) {
      const i = Math.floor(player.currentTime * ENV_FPS);
      const ch = current.env.charCodeAt(Math.min(i, current.env.length - 1)) - 48;
      return ch > 0 ? Math.min(1, ch / 7) : 0;
    }
    if (voiceState.speaking) return 0.2 + 0.8 * Math.abs(Math.sin(t * 13)) * Math.abs(Math.sin(t * 5.3 + 1));
    return 0;
  },
};

let player: AudioPlayer | null = null;
let current: VoiceClip | null = null;
let queue: VoiceClip[] = [];
let audioReady = false;

function ensurePlayer() {
  if (player) return player;
  if (!audioReady) {
    audioReady = true;
    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: false, interruptionMode: 'duckOthers' }).catch(() => {});
  }
  player = createAudioPlayer(null);
  player.addListener('playbackStatusUpdate', (s) => {
    if (s.didJustFinish) playNext();
  });
  return player;
}

function playNext() {
  const next = queue.shift();
  if (!next) {
    current = null;
    voiceState.speaking = false;
    voiceState.queued = 0;
    return;
  }
  current = next;
  voiceState.speaking = true;
  const p = ensurePlayer();
  p.replace(next.src);
  p.play();
}

export function clipsFor(guru: Guru, say: Utterance): VoiceClip[] | null {
  const bank = VOICE_CLIPS[guru.id];
  if (!bank || !say.clips.length) return null;
  const out: VoiceClip[] = [];
  for (const k of say.clips) {
    const c = k.startsWith('chant:') ? CHANTS[k.slice(6)] : bank[k];
    if (!c) return null;
    out.push(c);
  }
  return out;
}

export function speakAs(guru: Guru, say: Utterance | string, interrupt = false) {
  const u: Utterance = typeof say === 'string' ? { text: say, clips: [] } : say;
  if (interrupt) stopSpeaking();
  const clips = clipsFor(guru, u);
  if (clips) {
    queue.push(...clips);
    voiceState.queued = queue.length;
    if (!current) playNext();
    return;
  }
  voiceState.queued++;
  const done = () => {
    voiceState.queued = Math.max(0, voiceState.queued - 1);
    if (voiceState.queued === 0) voiceState.speaking = false;
  };
  Speech.speak(u.text, {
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
  queue = [];
  current = null;
  if (player) player.pause();
  voiceState.queued = 0;
  voiceState.speaking = false;
}
