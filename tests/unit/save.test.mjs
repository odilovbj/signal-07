import test from 'node:test';
import assert from 'node:assert/strict';
import {
  newSave,
  validateSave,
  loadSave,
  writeSave,
  deleteSave,
  hasSave,
  SAVE_KEY,
} from '../../src/core/save.js';

function memStorage() {
  const m = new Map();
  return {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, String(v)),
    removeItem: (k) => m.delete(k),
    _map: m,
  };
}

test('new save is valid and starts in the airlock', () => {
  const save = newSave(1000);
  const result = validateSave(save);
  assert.equal(result.ok, true);
  assert.equal(result.save.player.room, 'airlock');
  assert.equal(result.save.mission, 'm1');
  assert.deepEqual(result.save.evidence, []);
});

test('unknown room and facing are sanitized', () => {
  const raw = newSave();
  raw.player = { room: 'engine_room', x: -50, y: 99999, facing: 'sideways' };
  const result = validateSave(raw);
  assert.equal(result.ok, true);
  assert.equal(result.save.player.room, 'airlock');
  assert.equal(result.save.player.facing, 'up');
  assert.equal(result.save.player.x, 0);
  assert.equal(result.save.player.y, 4000);
});

test('later mission without prerequisite flags is rejected', () => {
  const raw = newSave();
  raw.mission = 'm3';
  raw.flags = { pulse_restored: true };
  const result = validateSave(raw);
  assert.equal(result.ok, false);
  assert.equal(result.reason, 'inconsistent');
});

test('valid progression is accepted', () => {
  const raw = newSave();
  raw.flags = { pulse_restored: true, compare_restored: true, rhythm_restored: true };
  raw.mission = 'm4';
  raw.ending = 'restore';
  const result = validateSave(raw);
  assert.equal(result.ok, true);
  assert.equal(result.save.mission, 'm4');
  assert.equal(result.save.ending, 'restore');
});

test('corrupt JSON is handled gracefully', () => {
  const storage = memStorage();
  storage.setItem(SAVE_KEY, '{not json');
  const { save, error } = loadSave(storage);
  assert.equal(save, null);
  assert.equal(error, 'parse');
});

test('wrong version is rejected', () => {
  const storage = memStorage();
  storage.setItem(SAVE_KEY, JSON.stringify({ version: 99 }));
  const { save, error } = loadSave(storage);
  assert.equal(save, null);
  assert.equal(error, 'version');
});

test('write, read, delete round-trip', () => {
  const storage = memStorage();
  const save = newSave();
  save.flags.pulse_restored = true;
  save.mission = 'm2';
  save.player = { room: 'ops', x: 100, y: 120, facing: 'left' };
  assert.equal(writeSave(save, storage), true);
  assert.equal(hasSave(storage), true);
  const loaded = loadSave(storage).save;
  assert.equal(loaded.mission, 'm2');
  assert.equal(loaded.player.room, 'ops');
  assert.equal(loaded.flags.pulse_restored, true);
  assert.equal(deleteSave(storage), true);
  assert.equal(hasSave(storage), false);
});

test('new save includes the research network defaults', () => {
  const save = newSave(1000);
  assert.deepEqual(save.research, { xp: 0, credits: 0 });
  assert.equal(save.contracts.active, null);
  assert.deepEqual(save.contracts.done, []);
  assert.deepEqual(save.upgrades, []);
  assert.deepEqual(save.achievements, []);
  assert.deepEqual(save.transmissions, []);
});

test('legacy saves without network fields receive safe defaults', () => {
  const save = newSave(1000);
  delete save.research;
  delete save.contracts;
  delete save.upgrades;
  delete save.achievements;
  delete save.transmissions;
  const result = validateSave(save);
  assert.equal(result.ok, true);
  assert.deepEqual(result.save.research, { xp: 0, credits: 0 });
  assert.equal(result.save.contracts.active, null);
  assert.deepEqual(result.save.upgrades, []);
});

test('storage failures never throw', () => {
  const broken = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
    removeItem() {
      throw new Error('blocked');
    },
  };
  assert.equal(loadSave(broken).save, null);
  assert.equal(writeSave(newSave(), broken), false);
  assert.equal(deleteSave(broken), false);
  assert.equal(hasSave(broken), false);
});
