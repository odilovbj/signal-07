// Challenge System — 30 decks, each with 5 or 6 puzzle missions.
// Every deck mixes the three terminal puzzles and every mission carries its own
// parameters, so difficulty climbs from deck 01 to deck 30 instead of repeating
// one setup. Progress persists in save.challengeProgress.
import { mulberry32 } from '../core/rng.js';

const KINDS = ['pulse', 'compare', 'rhythm'];

const TITLES = [
  'FIRST CONTACT', 'SIGNAL DRIFT', 'ECHO RECOVERY', 'CARRIER LOCK', 'PHASE ALIGNMENT',
  'RHYTHM FRAGMENT', 'SILENCE BREAKER', 'DOUBLE PULSE', 'CARRIER GHOST', 'BURST SEQUENCE',
  'DEEP ARCHIVE', 'CULTURE ECHO', 'QUANTUM DRIFT', 'VOID SIGNAL', 'NEXUS PULSE',
  'PRISM REFRACT', 'TEMPORAL ANCHOR', 'ECHO CHAMBER', 'SIGNAL GRAVEYARD', 'LUMEN HEART',
  'BLACK BURST', 'CRYSTAL CARRIER', 'NODE COLLAPSE', 'FREQUENCY LOCK', 'PHASE SHIFT',
  'HEARTBEAT LOOP', 'SINGULARITY PULSE', 'RESONANCE CASCADE', 'LUMEN SYNTHESIS', 'OMEGA TRANSMISSION',
];

const MISSION_NAMES = {
  pulse: ['FIRST PULSE', 'ECHO BURST', 'CARRIER SPIKE', 'DEEP PULSE', 'SIGNAL BLOOM', 'PHASE LOCK'],
  compare: ['MIRROR TRACE', 'GHOST COPY', 'PHASE MATCH', 'TWIN CARRIER', 'COINCIDENCE', 'SIGNAL TWIN'],
  rhythm: ['BROKEN LOOP', 'MISSING BEAT', 'REPAIR CYCLE', 'TEMPO LOCK', 'RHYTHM GHOST', 'CLOSED LOOP'],
};

const KIND_HELP = {
  pulse: '[←→] SWEEP   [SPACE] FILTER   [E] LOCK   [R] CLEAR',
  compare: '[←→] SHIFT B   [SPACE] BAND   [E] COMMIT',
  rhythm: '[←→] STEP   [SPACE] TOGGLE   [P] PLAY   [E] COMMIT',
};

const ACTS = [
  [0, 'PROTOCOL'],
  [6, 'DECK ONE'],
  [12, 'DECK TWO'],
  [18, 'DEEP ARCHIVE'],
  [24, 'CORE'],
  [27, 'FINAL FRONTIER'],
];

function actFor(index) {
  let act = 'PROTOCOL';
  for (const [from, name] of ACTS) if (index >= from) act = name;
  return act;
}

function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildPulseParams(deckIndex, missionNum, key) {
  const rand = mulberry32(hashString(key));
  const targetLocks = 3 + Math.min(2, Math.floor(deckIndex / 10));
  const bursts = targetLocks + 2;
  const first = 18 + Math.floor(rand() * 9);
  const room = Math.floor((200 - first - 18) / (bursts - 1));
  const period = Math.max(24, Math.min(46 - Math.floor(deckIndex * 0.55), room));
  return {
    seed: hashString(key),
    targetLocks,
    bursts,
    first,
    period,
    tolerance: Math.max(2, 6 - Math.floor(deckIndex / 7)),
  };
}

function buildCompareParams(deckIndex, missionNum, key) {
  const rand = mulberry32(hashString(key));
  const bandNames = deckIndex < 6 ? ['NOISY', 'CLEAN'] : ['LOW', 'MID', 'HIGH'];
  const clarity = deckIndex < 6 ? [0.35, 1] : [0.32, 0.64, 1];
  // Shuffle which physical band carries the clean copy once the third band is
  // in play, so the correct filter is different every mission.
  if (bandNames.length === 3) {
    for (let i = clarity.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [clarity[i], clarity[j]] = [clarity[j], clarity[i]];
    }
  }
  const bands = bandNames.map((name, i) => ({ name, clarity: clarity[i] }));
  return {
    seed: hashString(key),
    bands,
    cleanBand: bands.findIndex((b) => b.clarity >= 1),
    noise: 0.55 + Math.min(0.7, deckIndex * 0.023),
    threshold: 0.86 + Math.min(0.09, deckIndex * 0.0032),
    startOffset: 30 + Math.floor(rand() * 95),
    sweep: 30 - Math.min(8, deckIndex * 0.3),
  };
}

function buildRhythmParams(deckIndex, missionNum, key) {
  const rand = mulberry32(hashString(key));
  const steps = 8 + Math.min(4, Math.floor(deckIndex / 6));
  const beats = 3 + Math.min(2, Math.floor(deckIndex / 12));
  const intervals = Array(beats).fill(1);
  let remaining = steps - beats;
  while (remaining > 0) {
    const i = Math.floor(rand() * beats);
    if (intervals[i] < 4) {
      intervals[i] += 1;
      remaining -= 1;
    }
  }
  const positions = [];
  let pos = 0;
  for (const iv of intervals) {
    positions.push(pos);
    pos += iv;
  }
  const locked = deckIndex < 10 ? [0, intervals[0]] : [0];
  return { steps, beats, intervals, locked, positions };
}

function buildParams(kind, deckIndex, missionNum, key) {
  if (kind === 'pulse') return buildPulseParams(deckIndex, missionNum, key);
  if (kind === 'compare') return buildCompareParams(deckIndex, missionNum, key);
  return buildRhythmParams(deckIndex, missionNum, key);
}

export function missionSummary(mission) {
  const p = mission?.params || {};
  if (mission?.kind === 'pulse') return `${p.targetLocks} LOCKS · ${p.period} PERIOD`;
  if (mission?.kind === 'compare') return `${p.bands?.length || 2} BANDS · ${Math.round((p.threshold || 0.9) * 100)}% SYNC`;
  if (mission?.kind === 'rhythm') return `${p.steps} STEPS · ${p.beats} BEATS`;
  return '';
}

export function missionTag(mission) {
  const p = mission?.params || {};
  if (mission?.kind === 'pulse') return `PULSE ${p.targetLocks}`;
  if (mission?.kind === 'compare') return `PHASE ${p.bands?.length || 2}B`;
  if (mission?.kind === 'rhythm') return `LOOP ${p.steps}S`;
  return '';
}

export const CHALLENGES = {};
export const CHALLENGE_MISSIONS = {};
export const CHALLENGE_ORDER = [];

TITLES.forEach((title, index) => {
  const id = `c${index + 1}`;
  const difficulty = Math.min(6, 1 + Math.floor(index / 5));
  CHALLENGES[id] = {
    id,
    title,
    act: actFor(index),
    index,
    tier: index + 1,
    difficulty,
    baseSudo: 25 + index * 6,
    gemChance: 0.08 + index * 0.008,
  };
  CHALLENGE_ORDER.push(id);
});

for (const id of CHALLENGE_ORDER) {
  const desc = CHALLENGES[id];
  const count = desc.index >= 20 ? 6 : 5;
  const missions = [];
  for (let missionNum = 1; missionNum <= count; missionNum++) {
    const kind = KINDS[(desc.index + missionNum - 1) % KINDS.length];
    const params = buildParams(kind, desc.index, missionNum, `${id}_m${missionNum}`);
    const names = MISSION_NAMES[kind];
    const name = names[(desc.index + missionNum * 2) % names.length];
    const mission = {
      id: `${id}_m${missionNum}`,
      challengeId: id,
      missionNum,
      title: `${desc.title} · M${missionNum}`,
      name,
      kind,
      difficulty: desc.difficulty,
      baseSudo: desc.baseSudo + (missionNum - 1) * 12,
      gemChance: desc.gemChance + (missionNum - 1) * 0.02,
      help: KIND_HELP[kind],
      params,
    };
    mission.summary = missionSummary(mission);
    missions.push(mission);
  }
  CHALLENGE_MISSIONS[id] = missions;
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

export function challengeIndex(id) {
  return CHALLENGE_ORDER.indexOf(id);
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

// The first mission the player should play next: the earliest unlocked deck
// with an uncleared mission. The hub opens on this row so one key launches it.
export function nextMissionFor(save) {
  for (const id of CHALLENGE_ORDER) {
    if (!isChallengeUnlocked(save, id)) continue;
    const cp = challengeProgressFor(save, id);
    for (const mission of CHALLENGE_MISSIONS[id]) {
      if (!cp.completedMissions.includes(mission.id)) {
        return { challengeId: id, missionNum: mission.missionNum };
      }
    }
  }
  return null;
}

// The mission that follows one in sequence, crossing into the next deck when the
// current deck is finished. Used for the automatic campaign chain.
export function nextMissionAfter(challengeId, missionNum) {
  const idx = CHALLENGE_ORDER.indexOf(challengeId);
  if (idx < 0) return null;
  const missions = CHALLENGE_MISSIONS[challengeId];
  if (missionNum < missions.length) return { challengeId, missionNum: missionNum + 1 };
  const nextId = CHALLENGE_ORDER[idx + 1];
  return nextId ? { challengeId: nextId, missionNum: 1 } : null;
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

export { KINDS as PUZZLE_KINDS };
