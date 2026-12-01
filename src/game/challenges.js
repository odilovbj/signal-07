// Challenge System — 30 challenges, each with 5+ puzzle missions.
// Completing missions awards SUDO points and occasionally gems.
// Challenge progress is persisted in save.challengeProgress.

import { C } from '../art/palette.js';

const PUZZLE_KINDS = ['pulse', 'compare', 'rhythm'];

const challengeDescriptors = [
  { id: 'c1',  title: 'FIRST CONTACT',         act: 'PROTOCOL', kind: 'pulse',   difficulty: 1, baseSudo: 25,  gemChance: 0.05 },
  { id: 'c2',  title: 'SIGNAL DRIFT',          act: 'PROTOCOL', kind: 'pulse',   difficulty: 1, baseSudo: 30,  gemChance: 0.05 },
  { id: 'c3',  title: 'ECHO RECOVERY',         act: 'PROTOCOL', kind: 'pulse',   difficulty: 1, baseSudo: 35,  gemChance: 0.08 },
  { id: 'c4',  title: 'CARRIER LOCK',          act: 'PROTOCOL', kind: 'compare', difficulty: 1, baseSudo: 30,  gemChance: 0.05 },
  { id: 'c5',  title: 'PHASE ALIGNMENT',       act: 'PROTOCOL', kind: 'compare', difficulty: 1, baseSudo: 35,  gemChance: 0.08 },
  { id: 'c6',  title: 'RHYTHM FRAGMENT',       act: 'PROTOCOL', kind: 'rhythm',  difficulty: 1, baseSudo: 35,  gemChance: 0.08 },
  { id: 'c7',  title: 'SILENCE BREAKER',       act: 'DECK ONE', kind: 'rhythm',  difficulty: 2, baseSudo: 45,  gemChance: 0.10 },
  { id: 'c8',  title: 'DOUBLE PULSE',          act: 'DECK ONE', kind: 'pulse',   difficulty: 2, baseSudo: 50,  gemChance: 0.10 },
  { id: 'c9',  title: 'CARRIER GHOST',         act: 'DECK ONE', kind: 'compare', difficulty: 2, baseSudo: 50,  gemChance: 0.10 },
  { id: 'c10', title: 'BURST SEQUENCE',         act: 'DECK ONE', kind: 'pulse',   difficulty: 2, baseSudo: 55,  gemChance: 0.12 },
  { id: 'c11', title: 'DEEP ARCHIVE',          act: 'DECK ONE', kind: 'rhythm',  difficulty: 2, baseSudo: 55,  gemChance: 0.12 },
  { id: 'c12', title: 'CULTURE ECHO',          act: 'DECK ONE', kind: 'compare', difficulty: 2, baseSudo: 60,  gemChance: 0.12 },
  { id: 'c13', title: 'QUANTUM DRIFT',         act: 'DECK TWO', kind: 'pulse',   difficulty: 3, baseSudo: 75,  gemChance: 0.15 },
  { id: 'c14', title: 'VOID SIGNAL',           act: 'DECK TWO', kind: 'rhythm',  difficulty: 3, baseSudo: 80,  gemChance: 0.15 },
  { id: 'c15', title: 'NEXUS PULSE',           act: 'DECK TWO', kind: 'compare', difficulty: 3, baseSudo: 80,  gemChance: 0.15 },
  { id: 'c16', title: 'PRISM REFRACT',         act: 'DECK TWO', kind: 'pulse',   difficulty: 3, baseSudo: 85,  gemChance: 0.18 },
  { id: 'c17', title: 'TEMPORAL ANCHOR',       act: 'DECK TWO', kind: 'rhythm',  difficulty: 3, baseSudo: 85,  gemChance: 0.18 },
  { id: 'c18', title: 'ECHO CHAMBER',          act: 'DECK TWO', kind: 'compare', difficulty: 3, baseSudo: 90,  gemChance: 0.18 },
  { id: 'c19', title: 'SIGNAL GRAVEYARD',      act: 'DECK TWO', kind: 'pulse',   difficulty: 3, baseSudo: 90,  gemChance: 0.18 },
  { id: 'c20', title: 'LUMEN HEART',           act: 'DECK TWO', kind: 'rhythm',  difficulty: 3, baseSudo: 100, gemChance: 0.20 },
  { id: 'c21', title: 'BLACK BURST',           act: 'FINAL FRONTIER', kind: 'pulse',   difficulty: 4, baseSudo: 120, gemChance: 0.25 },
  { id: 'c22', title: 'CRYSTAL CARRIER',        act: 'FINAL FRONTIER', kind: 'compare', difficulty: 4, baseSudo: 125, gemChance: 0.25 },
  { id: 'c23', title: 'NODE COLLAPSE',          act: 'FINAL FRONTIER', kind: 'rhythm',  difficulty: 4, baseSudo: 125, gemChance: 0.25 },
  { id: 'c24', title: 'FREQUENCY LOCK',         act: 'FINAL FRONTIER', kind: 'pulse',   difficulty: 4, baseSudo: 130, gemChance: 0.28 },
  { id: 'c25', title: 'PHASE SHIFT',            act: 'FINAL FRONTIER', kind: 'compare', difficulty: 4, baseSudo: 130, gemChance: 0.28 },
  { id: 'c26', title: 'HEARTBEAT LOOP',         act: 'FINAL FRONTIER', kind: 'rhythm',  difficulty: 4, baseSudo: 135, gemChance: 0.28 },
  { id: 'c27', title: 'SINGULARITY PULSE',      act: 'FINAL FRONTIER', kind: 'pulse',   difficulty: 4, baseSudo: 140, gemChance: 0.30 },
  { id: 'c28', title: 'RESONANCE CASCADE',      act: 'FINAL FRONTIER', kind: 'compare', difficulty: 4, baseSudo: 145, gemChance: 0.30 },
  { id: 'c29', title: 'LUMEN SYNTHESIS',        act: 'FINAL FRONTIER', kind: 'rhythm',  difficulty: 4, baseSudo: 150, gemChance: 0.30 },
  { id: 'c30', title: 'OMEGA TRANSMISSION',     act: 'FINAL FRONTIER', kind: 'rhythm',  difficulty: 4, baseSudo: 200, gemChance: 0.40 },
];
function buildChallengeMissions(desc) {
  const missions = [];
  const missionCount = desc.difficulty >= 4 ? 6 : 5;
  for (let i = 1; i <= missionCount; i++) {
    missions.push({
      id: `${desc.id}_m${i}`,
      challengeId: desc.id,
      missionNum: i,
      title: `${desc.title} · M${i}`,
      kind: desc.kind,
      difficulty: desc.difficulty,
      baseSudo: desc.baseSudo + (i - 1) * 10,
      gemChance: desc.gemChance + (i - 1) * 0.02,
      period: 36 + (desc.difficulty - 1) * 4 + (i - 1) * 2,
      bursts: 3 + Math.min(desc.difficulty - 1, 2),
      targetLocks: 3,
      first: 24 + (desc.difficulty - 1) * 3,
      help: '[←→] SWEEP   [SPACE] FILTER   [E] LOCK   [R] CLEAR',
    });
  }
  return missions;
}

export const CHALLENGES = {};
export const CHALLENGE_MISSIONS = {};
export const CHALLENGE_ORDER = [];

for (const desc of challengeDescriptors) {
  CHALLENGES[desc.id] = desc;
  CHALLENGE_MISSIONS[desc.id] = buildChallengeMissions(desc);
  CHALLENGE_ORDER.push(desc.id);
}

export function challengeForId(id) {
  return CHALLENGES[id] || null;
}

export function challengeMissions(challengeId) {
  return CHALLENGE_MISSIONS[challengeId] || [];
}

export function allChallenges() {
  return CHALLENGE_ORDER.map((id) => CHALLENGES[id]);
}

export function challengeProgressFor(save, challengeId) {
  const cp = save.challengeProgress && save.challengeProgress[challengeId];
  if (!cp) {
    return { currentMission: 0, completedMissions: [], unlocked: challengeId === 'c1', stars: 0 };
  }
  return cp;
}

export function isChallengeUnlocked(save, challengeId) {
  const progress = challengeProgressFor(save, challengeId);
  if (progress.unlocked) return true;
  const idx = CHALLENGE_ORDER.indexOf(challengeId);
  if (idx <= 0) return true;
  const prev = CHALLENGE_ORDER[idx - 1];
  const prevProgress = challengeProgressFor(save, prev);
  return prevProgress.completedMissions.length >= CHALLENGE_MISSIONS[prev].length;
}

export function nextLockedChallenge(save) {
  for (const id of CHALLENGE_ORDER) {
    if (!isChallengeUnlocked(save, id)) return id;
  }
  return null;
}

export function totalChallengeMissions(save) {
  let total = 0;
  for (const id of CHALLENGE_ORDER) {
    const progress = challengeProgressFor(save, id);
    total += progress.completedMissions.length;
  }
  return total;
}

export function totalChallengeStars(save) {
  let stars = 0;
  for (const id of CHALLENGE_ORDER) {
    const progress = challengeProgressFor(save, id);
    stars += progress.stars || 0;
  }
  return stars;
}

export function computeSudoReward(mission, timeSpent, perfect) {
  const base = mission.baseSudo;
  const timeBonus = Math.max(0, Math.floor(30 - timeSpent));
  const perfectBonus = perfect ? Math.floor(base * 0.5) : 0;
  return base + timeBonus + perfectBonus;
}

export function computeStars(timeSpent, perfect, difficulty) {
  let stars = 0;
  if (perfect) stars = 3;
  else if (timeSpent < 20) stars = 2;
  else if (timeSpent < 40) stars = 1;
  return Math.min(3, stars);
}
