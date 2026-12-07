import type * as THREE from 'three';

export interface CharacterPreset { [key: string]: unknown }
export interface Character {
  o: CharacterPreset;
  root: THREE.Group;
  j: Record<string, THREE.Object3D>;
  chakras: { group: THREE.Group; list: THREE.Mesh[]; set(on: boolean): void };
  aura: THREE.Mesh;
  breath?: number;
  /** Bellows arms: 0 fists at shoulders .. 1 arms up. */
  pump?: number;
  /** Alternate nostril: -1 left, +1 right, 0 none. */
  nadiSide?: number;
  /** Walking pose: stride phase in radians (a step per half turn) and leg swing in radians. */
  walkPhase?: number;
  walkStride?: number;
}
export const ANADRIYA: CharacterPreset;
export const ANADRIYA_YOGINI: CharacterPreset;
export const YOGI: CharacterPreset;
export const MONK: CharacterPreset;
export const MOUTH_EXPRS: string[];
export const MOUTH_LEVELS: number[];
export const TEX: { mode: 'canvas' | 'baked'; baked: Record<string, unknown>; load: ((src: unknown) => THREE.Texture) | null; record: Record<string, string> | null };
export type Expression = 'neutral' | 'smile' | 'serene' | 'wonder' | 'concern';
export type PoseName = 'idle' | 'apose' | 'present' | 'open' | 'meditate' | 'qigong' | 'lotus' | 'nadi' | 'bellows' | 'standing' | 'chair' | 'seiza' | 'sukhasana' | 'savasana' | 'anjali' | 'dhyana' | 'walking';
export function makeChar(preset: CharacterPreset): Character;
export function pose(c: Character, name: PoseName, w?: number): void;
export function breathe(c: Character, t: number, opts?: { rate?: number; depth?: number; b?: number }): number;
export function setFace(c: Character, expr: Expression, mouth?: number, blink?: number, look?: [number, number]): void;
export function setAura(c: Character, k: number, t?: number): void;
export function glowTex(): THREE.Texture;
