// Signal memory: the three restored traces are three views of one phrase.
// The journal derives them from save flags; nothing extra is persisted.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SIGNAL_MEMORY, signalStates, memoryLink } from '../../src/data/signals.js';


const save = (flags = {}) => ({ flags });

test('signal memory starts locked', () => {
  const states = signalStates(save());
  assert.equal(states.length, 3);
  assert.equal(states.every((s) => !s.restored), true);
  assert.match(memoryLink(states).label, /RESTORE A SIGNAL/);
});

test('each restoration unlocks its own trace', () => {
  const states = signalStates(save({ pulse_restored: true, compare_restored: true }));
  assert.deepEqual(
    states.map((s) => s.restored),
    [true, true, false]
  );
  assert.match(memoryLink(states).label, /SAME PHRASE/);
});

test('three restorations complete the memory chain', () => {
  const states = signalStates(save({ pulse_restored: true, compare_restored: true, rhythm_restored: true }));
  assert.equal(states.filter((s) => s.restored).length, 3);
  assert.match(memoryLink(states).label, /ONE CONVERSATION/);
});

test('memory ids are unique and every trace maps to a progress flag', () => {
  assert.equal(new Set(SIGNAL_MEMORY.map((s) => s.id)).size, SIGNAL_MEMORY.length);
  assert.equal(SIGNAL_MEMORY.every((s) => s.flag && s.flag.endsWith('_restored')), true);
});
