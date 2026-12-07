import { createAudioPlayer, type AudioPlayer } from 'expo-audio';

// Sound under the guru's voice: a soft music bed (drone, singing bowls, chimes)
// that loops quietly through a mantra session, and a singing bowl struck as each
// chant begins. Both were made with ElevenLabs (music and sound effects) and ship
// with the app, so they play offline.

const BED = { mantra: require('../../assets/sounds/mantra-bed.mp3') };
const BOWL = require('../../assets/sounds/bowl.mp3');

const BED_VOLUME = 0.3;
const BOWL_VOLUME = 0.55;

let bed: AudioPlayer | null = null;
let bowl: AudioPlayer | null = null;
let fade: ReturnType<typeof setInterval> | null = null;

function fadeTo(p: AudioPlayer, to: number, ms: number, then?: () => void) {
  if (fade) clearInterval(fade);
  const from = p.volume;
  const t0 = Date.now();
  fade = setInterval(() => {
    const u = Math.min(1, (Date.now() - t0) / ms);
    p.volume = from + (to - from) * u;
    if (u >= 1) {
      if (fade) clearInterval(fade);
      fade = null;
      then?.();
    }
  }, 50);
}

export function startBed(kind: keyof typeof BED) {
  if (!bed) bed = createAudioPlayer(BED[kind]);
  else bed.replace(BED[kind]);
  bed.loop = true;
  bed.volume = 0;
  bed.play();
  fadeTo(bed, BED_VOLUME, 2500);
}

export function pauseBed() {
  bed?.pause();
}

export function resumeBed() {
  bed?.play();
}

export function stopBed() {
  const p = bed;
  if (!p) return;
  fadeTo(p, 0, 1200, () => p.pause());
}

export function strikeBowl() {
  if (!bowl) bowl = createAudioPlayer(BOWL);
  bowl.volume = BOWL_VOLUME;
  bowl.seekTo(0);
  bowl.play();
}
