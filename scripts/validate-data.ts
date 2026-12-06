// Validates the exercise database. Run: npm run validate-data
import { PRANAYAMA } from '../src/data/pranayama.ts';
import { NIDRA } from '../src/data/nidra.ts';

const all = [...PRANAYAMA, ...NIDRA];
const errors: string[] = [];
const ids = new Set<string>();
for (const e of all) {
  if (ids.has(e.id)) errors.push(`duplicate id ${e.id}`);
  ids.add(e.id);
  for (const f of ['name', 'sanskrit', 'summary', 'description', 'posture'] as const) if (!e[f]) errors.push(`${e.id}: missing ${f}`);
  if (!e.benefits.length) errors.push(`${e.id}: no benefits`);
  if (!e.cautions.length) errors.push(`${e.id}: no cautions`);
  if (!e.technique.length) errors.push(`${e.id}: no technique`);
  if (e.type === 'pranayama') {
    if (!e.variants.length) errors.push(`${e.id}: no variants`);
    for (const v of e.variants) {
      if (!v.cycle.length) errors.push(`${e.id}/${v.id}: empty cycle`);
      if (v.defaultRounds < v.minRounds || v.defaultRounds > v.maxRounds) errors.push(`${e.id}/${v.id}: default rounds out of range`);
      for (const p of v.cycle) {
        if (!(p.seconds > 0)) errors.push(`${e.id}/${v.id}: phase with non-positive seconds`);
        if (p.kind === 'rapid' && !(p.beats && p.beatSeconds)) errors.push(`${e.id}/${v.id}: rapid phase needs beats and beatSeconds`);
      }
    }
  } else if (!e.segments.length) errors.push(`${e.id}: no segments`);
}
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`OK: ${PRANAYAMA.length} pranayama, ${NIDRA.length} yoga nidra sessions`);
