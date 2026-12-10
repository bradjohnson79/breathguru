// Checks that every line a guru can say in any exercise has a recorded clip.
// Run: node scripts/check-voice.mjs
import { build } from 'esbuild';
import fs from 'node:fs';

const entry = `
import { EXERCISES } from './src/data/index.ts';
import { GURUS } from './src/data/gurus.ts';
import { buildTimeline } from './src/engine/timeline.ts';
import { cuesForStep } from './src/engine/cues.ts';
import { HEART_LINES } from './src/data/heartLines.ts';
const need = new Set();
for (const g of GURUS) for (const ex of EXERCISES) for (const v of ex.variants ?? [undefined]) {
  const tl = buildTimeline(ex, { variantId: v?.id, rounds: v?.maxRounds ?? 1 });
  for (const st of tl.steps) for (const c of cuesForStep(st, g, { voice: true, counting: true, haptics: false }))
    for (const k of c.say?.clips ?? []) need.add(g.id + '/' + k);
}
for (const g of GURUS) for (const k of Object.keys(HEART_LINES)) need.add(g.id + '/hr_' + k);
export default [...need];
`;
const out = await build({ stdin: { contents: entry, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.mp3': 'empty' } });
const mod = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));
const missing = mod.default.filter((k) => {
  const [g, clip] = k.split('/');
  return clip.startsWith('chant:') ? !fs.existsSync(`assets/chants/${clip.slice(6)}.mp3`) : !fs.existsSync(`assets/voices/${g}/${clip}.mp3`);
});
console.log(`${mod.default.length} clips used, ${missing.length} missing`);
if (missing.length) { console.log(missing.join('\n')); process.exit(1); }
