import { test } from 'node:test';
import assert from 'node:assert/strict';
import { base64ToBytes, parseHeartRate } from '../src/engine/hr/parse.ts';
import { markSaid, newCoachState, nextHeartLine, summarize, type HeartSample } from '../src/engine/hr/coach.ts';

test('parses 8-bit and 16-bit heart rate with RR intervals', () => {
  assert.deepEqual(parseHeartRate(new Uint8Array([0x00, 72])), { bpm: 72, rr: [], contact: true });
  assert.equal(parseHeartRate(new Uint8Array([0x01, 0x2c, 0x01]))!.bpm, 300);
  const r = parseHeartRate(new Uint8Array([0x16, 60, 0x00, 0x04]))!; // contact ok + RR 1024/1024 s
  assert.equal(r.bpm, 60);
  assert.deepEqual(r.rr, [1000]);
  assert.equal(parseHeartRate(new Uint8Array([0x04, 60]))!.contact, false);
});

test('decodes base64 from the BLE library', () => {
  assert.deepEqual([...base64ToBytes('AEg=')], [0x00, 0x48]);
  assert.deepEqual([...base64ToBytes('FjwABA==')], [0x16, 60, 0, 4]);
});

const run = (bpmAt: (t: number) => number, until: number, opts: { rapid?: boolean; guided?: boolean } = {}) => {
  const samples: HeartSample[] = [];
  const st = newCoachState();
  const said: [number, string][] = [];
  for (let t = 0; t <= until; t++) {
    samples.push({ t, bpm: bpmAt(t) });
    const line = nextHeartLine({ now: t, samples, connected: true, rapid: !!opts.rapid, guided: !!opts.guided }, st);
    if (line) {
      markSaid(st, line, t);
      said.push([t, line]);
    }
  }
  return said;
};

test('greets once, then notices the heart settling and calming', () => {
  const said = run((t) => (t < 60 ? 80 : t < 150 ? 74 : 68), 300);
  assert.deepEqual(said.map((s) => s[1]), ['connected', 'settling', 'calm']);
  for (let i = 2; i < said.length; i++) assert.ok(said[i][0] - said[i - 1][0] >= 45);
});

test('a rising heart during rapid breathing is called natural, not a warning', () => {
  const said = run((t) => (t < 40 ? 70 : 88), 200, { rapid: true });
  assert.deepEqual(said.map((s) => s[1]), ['connected', 'rapid']);
});

test('a very high heart rate asks the user to pause, even in a guided step', () => {
  const said = run(() => 155, 30, { guided: true });
  assert.ok(said.some((s) => s[1] === 'rest'));
});

test('summary reports start, end and lowest', () => {
  const s = summarize(Array.from({ length: 120 }, (_, t) => ({ t, bpm: t <= 15 ? 80 : t >= 104 ? 64 : 70 })))!;
  assert.equal(s.start, 80);
  assert.equal(s.end, 64);
  assert.equal(s.min, 64);
});
