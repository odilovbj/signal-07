import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CHALLENGES,
  CHALLENGE_ORDER,
  challengeMissions,
  challengeProgressFor,
  computeSudoBreakdown,
  computeSudoReward,
  computeStars,
  challengeCompletionBonus,
  isChallengeUnlocked,
  isMissionUnlocked,
  totalMissionCount,
} from '../../src/game/challenges.js';
import { newSave, validateSave } from '../../src/core/save.js';

test('there are thirty challenges in order', () => {
  assert.equal(CHALLENGE_ORDER.length, 30);
  assert.equal(Object.keys(CHALLENGES).length, 30);
  CHALLENGE_ORDER.forEach((id, i) => assert.equal(id, `c${i + 1}`));
});

test('every challenge has at least five missions with unique ids', () => {
  const seen = new Set();
  for (const id of CHALLENGE_ORDER) {
    const missions = challengeMissions(id);
    assert.ok(missions.length >= 5, `${id} has only ${missions.length} missions`);
    missions.forEach((mission, i) => {
      assert.equal(mission.missionNum, i + 1);
      assert.equal(mission.challengeId, id);
      assert.ok(!seen.has(mission.id), `duplicate mission id ${mission.id}`);
      seen.add(mission.id);
    });
  }
  assert.equal(totalMissionCount(), seen.size);
  assert.ok(totalMissionCount() >= 30 * 5);
});

test('challenges unlock in sequence and missions unlock one by one', () => {
  const save = newSave();
  assert.equal(isChallengeUnlocked(save, 'c1'), true);
  assert.equal(isChallengeUnlocked(save, 'c2'), false);
  assert.equal(isMissionUnlocked(save, 'c1', 1), true);
  assert.equal(isMissionUnlocked(save, 'c1', 2), false);

  save.challengeProgress.c1 = {
    unlocked: true,
    currentMission: 1,
    completedMissions: ['c1_m1'],
    stars: 3,
  };
  assert.equal(isMissionUnlocked(save, 'c1', 2), true);
  assert.equal(isMissionUnlocked(save, 'c1', 3), false);

  save.challengeProgress.c1.completedMissions = challengeMissions('c1').map((m) => m.id);
  assert.equal(isChallengeUnlocked(save, 'c2'), true);
  assert.equal(isChallengeUnlocked(save, 'c3'), false);
});

test('progress helper returns safe defaults for unknown decks', () => {
  const save = newSave();
  const progress = challengeProgressFor(save, 'c12');
  assert.deepEqual(progress.completedMissions, []);
  assert.equal(progress.currentMission, 0);
  assert.equal(progress.unlocked, false);
});

test('reward grows with speed, accuracy, stars and first clear', () => {
  const mission = challengeMissions('c1')[0];
  const fast = computeSudoReward(mission, 8, false);
  const slow = computeSudoReward(mission, 60, false);
  assert.ok(fast > slow, `fast ${fast} should beat slow ${slow}`);

  const perfect = computeSudoReward(mission, 8, true);
  assert.ok(perfect > fast);

  const starred = computeSudoReward(mission, 8, false, { stars: 3 });
  assert.ok(starred > fast);

  const first = computeSudoReward(mission, 8, false, { firstClear: true });
  assert.ok(first > fast);
});

test('breakdown components sum to the total', () => {
  const mission = challengeMissions('c7')[2];
  const b = computeSudoBreakdown(mission, 21, true, { stars: 3, firstClear: true, progressBonus: 40 });
  assert.equal(
    b.total,
    b.base + b.timeBonus + b.accuracyBonus + b.starBonus + b.firstClear + b.progressBonus
  );
});

test('harder missions pay more than early ones', () => {
  const easy = computeSudoReward(challengeMissions('c1')[0], 20, false);
  const hard = computeSudoReward(challengeMissions('c30')[0], 20, false);
  assert.ok(hard > easy);
});

test('stars reward fast clean runs and punish slow ones', () => {
  assert.equal(computeStars(5, false, 1), 3);
  assert.equal(computeStars(30, false, 1), 2);
  assert.equal(computeStars(55, false, 1), 1);
  assert.equal(computeStars(300, false, 1), 0);
  assert.equal(computeStars(500, true, 1), 3);
});

test('deck completion bonus scales with the deck', () => {
  const early = challengeCompletionBonus(CHALLENGES.c1, 5);
  const late = challengeCompletionBonus(CHALLENGES.c30, 6);
  assert.ok(early > 0);
  assert.ok(late > early);
});

test('save validation preserves challenge progress and mission stars', () => {
  const save = newSave();
  save.challengeProgress.c3 = {
    unlocked: true,
    currentMission: 2,
    completedMissions: ['c3_m1', 'c3_m2'],
    stars: 3,
  };
  save.missionStats.c3_m1 = {
    completions: 2,
    bestTime: 18,
    perfectRuns: 1,
    sudoEarned: 120,
    gemsFound: 1,
    stars: 3,
  };
  save.sudoPoints = 640;
  save.gems = 12;
  const result = validateSave(save);
  assert.equal(result.ok, true);
  assert.equal(result.save.sudoPoints, 640);
  assert.equal(result.save.gems, 12);
  assert.deepEqual(result.save.challengeProgress.c3.completedMissions, ['c3_m1', 'c3_m2']);
  assert.equal(result.save.missionStats.c3_m1.stars, 3);
});
