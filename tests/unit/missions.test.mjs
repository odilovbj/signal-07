import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../../src/core/save.js';
import {
  currentMission,
  objectiveFor,
  isDoorOpen,
  completedMissions,
  missionProgress,
  MISSIONS,
} from '../../src/game/missions.js';

test('mission 1 is current on a fresh save', () => {
  const save = newSave();
  assert.equal(currentMission(save).id, 'm1');
  assert.equal(completedMissions(save).length, 0);
});

test('progression follows restored signals', () => {
  const save = newSave();
  save.flags.pulse_restored = true;
  assert.equal(currentMission(save).id, 'm2');
  save.flags.compare_restored = true;
  assert.equal(currentMission(save).id, 'm3');
  save.flags.rhythm_restored = true;
  assert.equal(currentMission(save).id, 'm4');
  save.flags.ending = true;
  assert.equal(currentMission(save), null);
  assert.equal(missionProgress(save).done, 4);
});

test('doors unlock in order', () => {
  const save = newSave();
  assert.equal(isDoorOpen(save, 'ops_archive'), false);
  assert.equal(isDoorOpen(save, 'ops_bio'), false);
  assert.equal(isDoorOpen(save, 'ops_reactor'), false);
  assert.equal(isDoorOpen(save, 'air_ops'), true);
  save.flags.pulse_restored = true;
  assert.equal(isDoorOpen(save, 'ops_bio'), true);
  save.flags.compare_restored = true;
  assert.equal(isDoorOpen(save, 'ops_archive'), true);
  save.flags.rhythm_restored = true;
  assert.equal(isDoorOpen(save, 'ops_reactor'), true);
});

test('objectives are location aware', () => {
  const save = newSave();
  assert.match(objectiveFor(save, 'ops'), /Signal Lab/);
  assert.match(objectiveFor(save, 'signal_lab'), /signal console/i);
  save.flags.pulse_restored = true;
  assert.match(objectiveFor(save, 'ops'), /Biological/);
  assert.match(objectiveFor(save, 'bio_lab'), /comparator/i);
  save.flags.compare_restored = true;
  assert.match(objectiveFor(save, 'ops'), /Archive/);
  save.flags.rhythm_restored = true;
  assert.match(objectiveFor(save, 'ops'), /Core/);
  save.flags.ending = true;
  assert.match(objectiveFor(save, 'reactor'), /complete/i);
});

test('mission metadata is complete', () => {
  for (const id of ['m1', 'm2', 'm3', 'm4']) {
    const m = MISSIONS[id];
    assert.ok(m.title.length > 3);
    assert.ok(m.objective.length > 3);
    assert.ok(m.flag);
    assert.ok(m.evidence);
  }
});
