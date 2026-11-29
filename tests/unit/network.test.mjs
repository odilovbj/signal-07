import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave, validateSave } from '../../src/core/save.js';
import {
  LOCATIONS,
  isLocationUnlocked,
  levelFor,
  addResearch,
  syncAchievements,
} from '../../src/data/network.js';
import { contractOffers, SURVEY_POINTS } from '../../src/data/investigations.js';

test('network starts with the station unlocked and remote sites sealed', () => {
  const save = newSave(1000);
  assert.equal(isLocationUnlocked(save, 'ops'), true);
  assert.equal(isLocationUnlocked(save, 'biosphere'), false);
  assert.equal(isLocationUnlocked(save, 'observatory'), false);
  save.flags.pulse_restored = true;
  assert.equal(isLocationUnlocked(save, 'biosphere'), true);
  assert.equal(isLocationUnlocked(save, 'observatory'), false);
  save.flags.compare_restored = true;
  assert.equal(isLocationUnlocked(save, 'observatory'), true);
  assert.equal(isLocationUnlocked(save, 'reactor'), false);
});

test('research levels advance every 80 XP', () => {
  assert.equal(levelFor(0), 1);
  assert.equal(levelFor(79), 1);
  assert.equal(levelFor(80), 2);
  assert.equal(levelFor(160), 3);
  const save = newSave(1000);
  addResearch(save, 95, 4);
  assert.equal(save.research.xp, 95);
  assert.equal(save.research.credits, 4);
});

test('contract offers are deterministic and only target unlocked rooms', () => {
  const save = newSave(1000);
  save.flags.pulse_restored = true;
  save.flags.compare_restored = true;
  const a = contractOffers(save, 3);
  const b = contractOffers(save, 3);
  assert.deepEqual(a, b);
  assert.equal(a.length, 3);
  assert.equal(new Set(a.map((o) => o.id)).size, 3);
  for (const offer of a) {
    assert.ok(LOCATIONS.some((l) => l.id === offer.room));
    assert.equal(isLocationUnlocked(save, offer.room), true);
    assert.ok(offer.period >= 36 && offer.period <= 48);
    assert.ok(SURVEY_POINTS[offer.room]);
    assert.ok(offer.xp > 0 && offer.credits > 0);
  }
});

test('accepted contracts survive save validation', () => {
  const save = newSave(1000);
  save.flags.pulse_restored = true;
  save.flags.compare_restored = true;
  save.mission = 'm3';
  const offer = contractOffers(save, 1)[0];
  save.contracts.active = offer;
  const result = validateSave(save);
  assert.equal(result.ok, true);
  assert.equal(result.save.contracts.active.id, offer.id);
  assert.equal(result.save.contracts.active.period, offer.period);
  assert.equal(result.save.contracts.active.room, offer.room);
});

test('invalid contract data is dropped without rejecting the save', () => {
  const save = newSave(1000);
  save.flags.pulse_restored = true;
  save.mission = 'm2';
  save.contracts.active = { id: 'bad', room: 'nowhere', xp: 9999 };
  const result = validateSave(save);
  assert.equal(result.ok, true);
  assert.equal(result.save.contracts.active, null);
});

test('completing work produces a fresh deterministic offer set', () => {
  const save = newSave(1000);
  save.flags.pulse_restored = true;
  save.flags.compare_restored = true;
  const first = contractOffers(save, 3);
  save.contracts.done.push(first[0].id);
  const next = contractOffers(save, 3);
  assert.equal(next.length, 3);
  assert.notEqual(next[0].id, first[0].id);
  assert.deepEqual(next, contractOffers(save, 3));
});

test('achievements unlock once and persist', () => {
  const save = newSave(1000);
  save.flags.pulse_restored = true;
  let unlocked = syncAchievements(save);
  assert.deepEqual(unlocked.map((a) => a.id), ['first_contact']);
  assert.deepEqual(save.achievements, ['first_contact']);
  unlocked = syncAchievements(save);
  assert.deepEqual(unlocked, []);
  save.contracts.done = ['a', 'b', 'c'];
  unlocked = syncAchievements(save);
  assert.deepEqual(unlocked.map((a) => a.id), ['signal_hunter']);
  assert.equal(save.achievements.length, 2);
});
