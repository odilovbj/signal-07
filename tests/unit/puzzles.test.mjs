import test from 'node:test';
import assert from 'node:assert/strict';
import { PulsePuzzle } from '../../src/game/puzzles/pulse.js';
import { ComparePuzzle } from '../../src/game/puzzles/compare.js';
import { RhythmPuzzle } from '../../src/game/puzzles/rhythm.js';

const fakeApp = {
  settings: { textSpeed: 'instant', reducedMotion: false },
  audio: { sfx() {} },
};

test('pulse puzzle peaks are detectable at the burst centres', () => {
  const p = new PulsePuzzle(fakeApp);
  p.filter = true;
  p.gate = 30;
  const atPeak = p.coherence();
  p.gate = 6;
  const offPeak = p.coherence();
  assert.ok(atPeak > 0.46, `peak coherence ${atPeak}`);
  assert.ok(offPeak < atPeak, `off-peak ${offPeak} should be lower`);
});

test('pulse locks solve only when spacing matches', () => {
  const p = new PulsePuzzle(fakeApp);
  p.filter = true;
  p.gate = 30;
  p._lock();
  p.gate = 74;
  p._lock();
  p.gate = 118;
  p._lock();
  assert.equal(p.solved, true);
  assert.equal(p.locks.length, 3);
});

test('uneven pulse locks are rejected', () => {
  const p = new PulsePuzzle(fakeApp);
  p.filter = true;
  p.gate = 30;
  p._lock();
  p.gate = 74;
  p._lock();
  p.gate = 96;
  p._lock();
  assert.equal(p.solved, false);
  assert.equal(p.locks.length, 2);
});

test('comparison correlation peaks at zero phase offset', () => {
  const p = new ComparePuzzle(fakeApp);
  p.band = 2; // HIGH clarity
  p.offset = 0;
  const aligned = p.correlation();
  p.offset = 34;
  const shifted = p.correlation();
  assert.ok(aligned > 0.95, `aligned ${aligned}`);
  assert.ok(shifted < aligned, `shifted ${shifted}`);
});

test('comparison requires the high band to commit', () => {
  const p = new ComparePuzzle(fakeApp);
  p.offset = 0;
  p.band = 2;
  const high = p.correlation();
  p.band = 0;
  const low = p.correlation();
  assert.ok(high > 0.9);
  assert.ok(low < high);
  assert.ok(low < 0.9);
});

test('rhythm reconstruction matches the archived intervals', () => {
  const p = new RhythmPuzzle(fakeApp);
  assert.deepEqual(p.intervals(), [2, 6]);
  p.beats.add(5);
  assert.deepEqual(p.pattern(), [0, 2, 5]);
  assert.deepEqual(p.intervals(), [2, 3, 3]);
  assert.equal(p.matches(), true);
  p.beats.add(4);
  assert.equal(p.matches(), false);
});
