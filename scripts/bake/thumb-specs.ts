// Prints what each exercise's animated thumbnail shows, as JSON, for scripts/bake/bake-thumbs.mjs.
import { EXERCISES } from '../../src/data';

const specs = EXERCISES.map((e) => ({ category: e.category, ...spec(e) }));
function spec(e: (typeof EXERCISES)[number]) {
  if (e.type === 'posture') {
    const last = [...e.segments].reverse().find((s) => s.stage === 'Breathe') ?? e.segments[e.segments.length - 1];
    if (e.category === 'mudra') return { id: e.id, kind: 'mudra', mudra: e.mudra };
    if (e.category === 'walking') return { id: e.id, kind: 'pose', pose: 'walking', prop: null };
    if (e.category === 'mantra') return { id: e.id, kind: 'mantra', pose: 'lotus' };
    return { id: e.id, kind: 'pose', pose: last.pose, prop: last.prop ?? null };
  }
  if (e.type === 'nidra') return { id: e.id, kind: 'pose', pose: 'savasana', prop: 'mat' };
  const rapid = e.variants.some((v) => v.cycle.some((p) => p.kind === 'rapid'));
  return { id: e.id, kind: 'breath', demo: e.demo ?? null, rapid };
}
console.log(JSON.stringify(specs));
