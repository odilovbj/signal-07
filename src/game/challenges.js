// Challenge System — 30 challenges, each with 5+ puzzle missions.
// Completing missions awards SUDO points (scaled by time, accuracy and
// progress) and occasionally gems. Progress persists in save.challengeProgress.

const PUZZLE_KINDS = ['pulse', 'compare', 'rhythm'];

const challengeDescriptors = [
  { id: 'c1',  title: 'FIRST CONTACT',         act: 'PROTOCOL', kind: 'pulse',   difficulty: 1, baseSudo: 25,  gemChance: 0.08 },
  { id: 'c2',  title: 'SIGNAL DRIFT',          act: 'PROTOCOL', kind: 'pulse',   difficulty: 1, baseSudo: 30,  gemChance: 0.08 },
  { id: 'c3',  title: 'ECHO RECOVERY',         act: 'PROTOCOL', kind: 'pulse',   difficulty: 1, baseSudo: 35,  gemChance: 0.10 },
  { id: 'c4',  title: 'CARRIER LOCK',          act: 'PROTOCOL', kind: 'compare', difficulty: 1, baseSudo: 30,  gemChance: 0.08 },
  { id: 'c5',  title: 'PHASE ALIGNMENT',       act: 'PROTOCOL', kind: 'compare', difficulty: 1, baseSudo: 35,  gemChance: 0.10 },
  { id: 'c6',  title: 'RHYTHM FRAGMENT',       act: 'PROTOCOL', kind: 'rhythm',  difficulty: 1, baseSudo: 35,  gemChance: 0.10 },
  { id: 'c7',  title: 'SILENCE BREAKER',       act: 'DECK ONE', kind: 'rhythm',  difficulty: 2, baseSudo: 45,  gemChance: 0.12 },
  { id: 'c8',  title: 'DOUBLE PULSE',          act: 'DECK ONE', kind: 'pulse',   difficulty: 2, baseSudo: 50,  gemChance: 0.12 },
  { id: 'c9',  title: 'CARRIER GHOST',         act: 'DECK ONE', kind: 'compare', difficulty: 2, baseSudo: 50,  gemChance: 0.12 },
  { id: 'c10', title: 'BURST SEQUENCE',        act: 'DECK ONE', kind: 'pulse',   difficulty: 2, baseSudo: 55,  gemChance: 0.14 },
  { id: 'c11', title: 'DEEP ARCHIVE',          act: 'DECK ONE', kind: 'rhythm',  difficulty: 2, baseSudo: 55,  gemChance: 0.14 },
  { id: 'c12', title: 'CULTURE ECHO',          act: 'DECK ONE', kind: 'compare', difficulty: 2, baseSudo: 60,  gemChance: 0.14 },
  { id: 'c13', title: 'QUANTUM DRIFT',         act: 'DECK TWO', kind: 'pulse',   difficulty: 3, baseSudo: 75,  gemChance: 0.16 },
  { id: 'c14', title: 'VOID SIGNAL',           act: 'DECK TWO', kind: 'rhythm',  difficulty: 3, baseSudo: 80,  gemChance: 0.16 },
  { id: 'c15', title: 'NEXUS PULSE',           act: 'DECK TWO', kind: 'compare', difficulty: 3, baseSudo: 80,  gemChance: 0.16 },
  { id: 'c16', title: 'PRISM REFRACT',         act: 'DECK TWO', kind: 'pulse',   difficulty: 3, baseSudo: 85,  gemChance: 0.18 },
  { id: 'c17', title: 'TEMPORAL ANCHOR',       act: 'DECK TWO', kind: 'rhythm',  difficulty: 3, baseSudo: 85,  gemChance: 0.18 },
  { id: 'c18', title: 'ECHO CHAMBER',          act: 'DECK TWO', kind: 'compare', difficulty: 3, baseSudo: 90,  gemChance: 0.18 },
  { id: 'c19', title: 'SIGNAL GRAVEYARD',      act: 'DECK TWO', kind: 'pulse',   difficulty: 3, baseSudo: 90,  gemChance: 0.18 },
  { id: 'c20', title: 'LUMEN HEART',           act: 'DECK TWO', kind: 'rhythm',  difficulty: 3, baseSudo: 100, gemChance: 0.20 },
  { id: 'c21', title: 'BLACK BURST',           act: 'FINAL FRONTIER', kind: 'pulse',   difficulty: 4, baseSudo: 120, gemChance: 0.25 },
  { id: 'c22', title: 'CRYSTAL CARRIER',       act: 'FINAL FRONTIER', kind: 'compare', difficulty: 4, baseSudo: 125, gemChance: 0.25 },
  { id: 'c23', title: 'NODE COLLAPSE',         act: 'FINAL FRONTIER', kind: 'rhythm',  difficulty: 4, baseSudo: 125, gemChance: 0.25 },
  { id: 'c24', title: 'FREQUENCY LOCK',        act: 'FINAL FRONTIER', kind: 'pulse',   difficulty: 4, baseSudo: 130, gemChance: 0.28 },
  { id: 'c25', title: 'PHASE SHIFT',           act: 'FINAL FRONTIER', kind: 'compare', difficulty: 4, baseSudo: 130, gemChance: 0.28 },
  { id: 'c26', title: 'HEARTBEAT LOOP',        act: 'FINAL FRONTIER', kind: 'rhythm',  difficulty: 4, baseSudo: 135, gemChance: 0.28 },
  { id: 'c27', title: 'SINGULARITY PULSE',     act: 'FINAL FRONTIER', kind: 'pulse',   difficulty: 4, baseSudo: 140, gemChance: 0.30 },
  { id: 'c28', title: 'RESONANCE CASCADE',     act: 'FINAL FRONTIER', kind: 'compare', difficulty: 4, baseSudo: 145, gemChance: 0.30 },
  { id: 'c29', title: 'LUMEN SYNTHESIS',       act: 'FINAL FRONTIER', kind: 'rhythm',  difficulty: 4, baseSudo: 150, gemChance: 0.30 },
  { id: 'c30', title: 'OMEGA TRANSMISSION',    act: 'FINAL FRONTIER', kind: 'rhythm',  difficulty: 4, baseSudo: 200, gemChance: 0.40 },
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
  return {
    currentMission: cp.currentMission || 0,
    completedMissions: Array.isArray(cp.completedMissions) ? cp.completedMissions : [],
    unlocked: !!cp.unlocked || challengeId === 'c1',
    stars: cp.stars || 0,
  };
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

export function isChallengeComplete(save, challengeId) {
  const cp = challengeProgressFor(save, challengeId);
  return cp.completedMissions.length >= challengeMissions(challengeId).length;
}

export function nextLockedChallenge(save) {
  for (const id of CHALLENGE_ORDER) {
    if (!isChallengeUnlocked(save, id)) return id;
  }
  return null;
}

export function isMissionUnlocked(save, challengeId, missionNum) {
  if (missionNum <= 1) return true;
  const missions = challengeMissions(challengeId);
  const prev = missions.find((m) => m.missionNum === missionNum - 1);
  if (!prev) return false;
  const cp = challengeProgressFor(save, challengeId);
  return cp.completedMissions.includes(prev.id);
}

export function totalChallengeMissions(save) {
  let total = 0;
  for (const id of CHALLENGE_ORDER) {
    const progress = challengeProgressFor(save, id);
    total += progress.completedMissions.length;
  }
  return total;
}

export function missionStarsFor(save, missionId) {
  const stat = save.missionStats && save.missionStats[missionId];
  return stat && Number.isFinite(stat.stars) ? stat.stars : 0;
}

export function challengeStarTotal(save, challengeId) {
  let stars = 0;
  for (const mission of challengeMissions(challengeId)) {
    stars += missionStarsFor(save, mission.id);
  }
  return stars;
}

export function totalChallengeStars(save) {
  let stars = 0;
  for (const id of CHALLENGE_ORDER) stars += challengeStarTotal(save, id);
  return stars;
}

export function totalMissionCount() {
  return CHALLENGE_ORDER.reduce((n, id) => n + CHALLENGE_MISSIONS[id].length, 0);
}

// A run's SUDO payout: base value, a speed bonus that decays with time spent,
// an accuracy bonus for a flawless run, a star bonus and a first-clear bonus.
export function computeSudoBreakdown(mission, timeSpent, perfect = false, opts = {}) {
  const base = mission.baseSudo || 25;
  const difficulty = mission.difficulty || 1;
  const timeLimit = 45 + difficulty * 8;
  const seconds = Number.isFinite(timeSpent) ? Math.max(0, timeSpent) : timeLimit;
  const speedRatio = Math.max(0, Math.min(1, 1 - seconds / timeLimit));
  const timeBonus = Math.round(base * 0.65 * speedRatio);
  const accuracyBonus = perfect ? Math.round(base * 0.5) : 0;
  const stars = Number.isFinite(opts.stars) ? opts.stars : 0;
  const starBonus = Math.round(base * 0.1 * stars);
  const firstClear = opts.firstClear ? Math.round(base * 0.35) : 0;
  const progressBonus = Number.isFinite(opts.progressBonus) ? opts.progressBonus : 0;
  return {
    base,
    timeBonus,
    accuracyBonus,
    starBonus,
    firstClear,
    progressBonus,
    total: base + timeBonus + accuracyBonus + starBonus + firstClear + progressBonus,
  };
}

export function computeSudoReward(mission, timeSpent, perfect = false, opts = {}) {
  return computeSudoBreakdown(mission, timeSpent, perfect, opts).total;
}

export function challengeCompletionBonus(challenge, missionCount = 5) {
  return Math.round((challenge?.baseSudo || 50) * 1.5) + missionCount * 10;
}

export function computeStars(timeSpent, perfect, difficulty = 1) {
  const seconds = Number.isFinite(timeSpent) ? Math.max(0, timeSpent) : 999;
  if (perfect || seconds <= 20 + difficulty * 4) return 3;
  if (seconds <= 34 + difficulty * 7) return 2;
  if (seconds <= 60 + difficulty * 12) return 1;
  return 0;
}

export function prettyChallengeProgress(save) {
  const done = totalChallengeMissions(save);
  const total = totalMissionCount();
  return { done, total, ratio: total ? done / total : 0 };
}

export { PUZZLE_KINDS };
