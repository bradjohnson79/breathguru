import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildTimeline, stateAt } from '../src/engine/timeline.ts';
import { PRANAYAMA } from '../src/data/pranayama.ts';
import { NIDRA } from '../src/data/nidra.ts';

const byId = (id: string) => PRANAYAMA.find((e) => e.id === id)!;

test('timeline duration = intro + rounds * cycle + outro', () => {
  const ex = byId('sama-vritti');
  const tl = buildTimeline(ex, { variantId: 'box-4', rounds: 3, introSeconds: 5, outroSeconds: 5 });
  assert.equal(tl.rounds, 3);
  assert.equal(tl.totalSeconds, 5 + 3 * 16 + 5);
  assert.equal(tl.steps.filter((s) => s.roundStart).length, 3);
});

test('rounds are clamped to the variant range', () => {
  const ex = byId('vishama-vritti');
  assert.equal(buildTimeline(ex, { variantId: '4-7-8', rounds: 99 }).rounds, 8);
  assert.equal(buildTimeline(ex, { variantId: '4-7-8', rounds: 0 }).rounds, 1);
});

test('stateAt finds the right phase and breath level', () => {
  const ex = byId('sama-vritti');
  const tl = buildTimeline(ex, { variantId: 'box-4', rounds: 1, introSeconds: 0 });
  assert.equal(stateAt(tl, 0.01).step.kind, 'inhale');
  assert.ok(stateAt(tl, 0.01).breathLevel < 0.05);
  assert.equal(stateAt(tl, 5).step.kind, 'hold');
  assert.equal(stateAt(tl, 5).breathLevel, 1);
  assert.equal(stateAt(tl, 9).step.kind, 'exhale');
  assert.equal(stateAt(tl, 13).step.kind, 'holdEmpty');
  assert.equal(stateAt(tl, 13).breathLevel, 0);
  assert.equal(stateAt(tl, 1).stepRemaining, 3);
  assert.equal(stateAt(tl, 1000).done, true);
});

test('nadi shodhana alternates nostrils', () => {
  const tl = buildTimeline(byId('nadi-shodhana'), { variantId: '4-4', rounds: 1 });
  const nostrils = tl.steps.filter((s) => s.round === 1).map((s) => `${s.kind}:${s.nostril}`);
  assert.deepEqual(nostrils, ['inhale:left', 'exhale:right', 'inhale:right', 'exhale:left']);
});

test('rapid steps count beats', () => {
  const tl = buildTimeline(byId('kapalabhati'), { variantId: '20-slow', rounds: 1, introSeconds: 0 });
  const s = stateAt(tl, 1.3);
  assert.equal(s.step.kind, 'rapid');
  assert.equal(s.beat, 1);
});

test('nidra builds guided steps from segments', () => {
  for (const n of NIDRA) {
    const tl = buildTimeline(n);
    assert.equal(tl.steps.length, n.segments.length);
    assert.ok(tl.totalSeconds > 300, `${n.id} should be over 5 minutes`);
    assert.ok(tl.steps.every((s) => s.kind === 'guided'));
  }
});
