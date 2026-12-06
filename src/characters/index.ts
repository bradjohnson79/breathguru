import { Platform } from 'react-native';
import * as THREE from 'three';

import { BAKED_TEXTURES } from './bakedTextures';
import { ANADRIYA_YOGINI, MONK, TEX, YOGI, makeChar, pose, type Character, type CharacterPreset } from './pm-kit';

// On iOS/Android there is no DOM canvas, so the kit's painted textures come from PNGs baked by
// scripts/bake/bake-textures.mjs. @react-three/fiber/native patches TextureLoader to load bundled assets.
if (Platform.OS !== 'web') {
  TEX.mode = 'baked';
  TEX.baked = BAKED_TEXTURES;
  TEX.load = (src) => new THREE.TextureLoader().load(src as string);
}

/** Which Prime Mentor character each guru is played by. */
export const GURU_PRESETS: Record<string, CharacterPreset> = {
  anadriya: ANADRIYA_YOGINI,
  rishi: YOGI,
  anand: MONK,
};

export function buildGuruCharacter(guruId: string): Character {
  const c = makeChar(GURU_PRESETS[guruId] ?? ANADRIYA_YOGINI);
  c.chakras.set(false);
  pose(c, 'lotus');
  return c;
}

export * from './pm-kit';
