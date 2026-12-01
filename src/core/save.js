// Save data for SIGNAL 07. Story truth lives in flags/puzzles/evidence, all
// validated on load. If localStorage is unavailable or the record is damaged,
// the game still runs from a clean state (and says so).

export const SAVE_KEY = 'signal07.save.v1';
export const SAVE_VERSION = 2;

const ROOM_IDS = new Set([
  'airlock',
  'ops',
  'signal_lab',
  'bio_lab',
  'archive',
  'reactor',
  'biosphere',
  'observatory',
  // New challenge rooms
  'challenge_hub',
  'deep_archive',
  'quantum_lab',
  'void_sector',
  'nexus_core',
  'echo_chamber',
  'prism_garden',
  'temporal_anchor',
  'signal_graveyard',
  'lumen_heart',
]);

export function newSave(now = Date.now()) {
  return {
    version: SAVE_VERSION,
    createdAt: now,
    updatedAt: now,
    playtime: 0,
    player: { room: 'airlock', x: 96, y: 154, facing: 'up' },
    mission: 'm1',
    flags: {},
    puzzles: {},
    evidence: [],
    discovered: [],
    notes: [],
    ending: null,
    counter: { hints: 0, scans: 0, reads: 0 },
    research: { xp: 0, credits: 0 },
    contracts: { seed: ((now >>> 0) % 900000) + 7, active: null, done: [] },
    upgrades: [],
    achievements: [],
    transmissions: [],
    // NEW: SUDO Points & Gems Economy
    sudoPoints: 0,
    totalSudoEarned: 0,
    gems: 0,
    totalGemsFound: 0,
    // NEW: Shop & Customization
    shopInventory: [],
    selectedSkin: 'default',
    selectedPipSkin: 'default',
    ownedSkins: ['default'],
    ownedPipSkins: ['default'],
    ownedCharacters: ['ryn_kade'],
    selectedCharacter: 'ryn_kade',
    // NEW: Challenge System (30 challenges, 5+ missions each)
    challengeProgress: {}, // challengeId -> { currentMission, completedMissions[], unlocked, stars }
    missionStats: {}, // missionId -> { completions, bestTime, perfectRuns, sudoEarned, gemsFound }
    challengeStars: 0,
    // NEW: Gem spawning tracking
    gemSpawnTimers: {}, // roomId -> nextSpawnTime
    lastGemSpawnCheck: 0,
    // NEW: Playtime tracking per mission
    missionPlaytime: {}, // missionId -> seconds
    // NEW: Streak tracking
    dailyStreak: 0,
    lastPlayDate: null,
    // NEW: Statistics
    statistics: {
      totalMissionsCompleted: 0,
      totalPuzzlesSolved: 0,
      totalRoomsVisited: 0,
      totalDistanceTraveled: 0,
      totalInteractions: 0,
      perfectPuzzles: 0,
      hintsUsed: 0,
      timesDied: 0,
    },
  };
}

function isPlainObject(v) {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function sanitizeFlags(flags) {
  const out = {};
  if (!isPlainObject(flags)) return out;
  for (const [key, value] of Object.entries(flags)) {
    if (!/^[a-z0-9_]{1,48}$/i.test(key)) continue;
    if (typeof value === 'boolean' || typeof value === 'number' || typeof value === 'string') {
      out[key] = value;
    }
  }
  return out;
}

function sanitizePuzzles(puzzles) {
  const out = {};
  if (!isPlainObject(puzzles)) return out;
  for (const [key, value] of Object.entries(puzzles)) {
    if (!/^[a-z0-9_]{1,48}$/i.test(key)) continue;
    if (typeof value === 'boolean') out[key] = value;
    else if (isPlainObject(value)) out[key] = JSON.parse(JSON.stringify(value));
  }
  return out;
}

function sanitizeStringArray(arr, max = 200) {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.filter((v) => typeof v === 'string' && v.length < 80))].slice(0, max);
}

function sanitizeContract(raw) {
  if (!isPlainObject(raw)) return null;
  const text = (v, max = 120) => (typeof v === 'string' && v.length <= max ? v : '');
  const id = text(raw.id, 48);
  const room = text(raw.room, 32);
  if (!id || !ROOM_IDS.has(room)) return null;
  return {
    id,
    template: text(raw.template, 24),
    category: text(raw.category, 32),
    title: text(raw.title, 48),
    room,
    description: text(raw.description, 220),
    objective: text(raw.objective, 220),
    difficulty: Number.isFinite(raw.difficulty) ? Math.max(1, Math.min(4, Math.round(raw.difficulty))) : 1,
    xp: Number.isFinite(raw.xp) ? Math.max(0, Math.min(500, Math.round(raw.xp))) : 30,
    credits: Number.isFinite(raw.credits) ? Math.max(0, Math.min(99, Math.round(raw.credits))) : 1,
    seed: Number.isFinite(raw.seed) ? raw.seed >>> 0 : 0x5eed07,
    period: Number.isFinite(raw.period) ? Math.max(28, Math.min(60, Math.round(raw.period))) : 44,
    message: text(raw.message, 160),
  };
}

function sanitizeTransmissions(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(isPlainObject)
    .map((tx) => ({
      id: typeof tx.id === 'string' ? tx.id.slice(0, 32) : '',
      source: typeof tx.source === 'string' ? tx.source.slice(0, 24) : '',
      room: ROOM_IDS.has(tx.room) ? tx.room : 'ops',
      message: typeof tx.message === 'string' ? tx.message.slice(0, 180) : '',
    }))
    .filter((tx) => tx.id && tx.message)
    .slice(-40);
}

function sanitizeChallengeProgress(raw) {
  if (!isPlainObject(raw)) return {};
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!/^c\d+$/.test(key)) continue;
    if (!isPlainObject(value)) continue;
    out[key] = {
      currentMission: Number.isFinite(value.currentMission) ? Math.max(0, Math.min(10, Math.floor(value.currentMission))) : 0,
      completedMissions: sanitizeStringArray(value.completedMissions, 10),
      unlocked: !!value.unlocked,
      stars: Number.isFinite(value.stars) ? Math.max(0, Math.min(3, Math.floor(value.stars))) : 0,
    };
  }
  return out;
}

function sanitizeMissionStats(raw) {
  if (!isPlainObject(raw)) return {};
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!/^m\d+_\d+$/.test(key) && !/^c\d+_m\d+$/.test(key)) continue;
    if (!isPlainObject(value)) continue;
    out[key] = {
      completions: Number.isFinite(value.completions) ? Math.max(0, Math.floor(value.completions)) : 0,
      bestTime: Number.isFinite(value.bestTime) ? Math.max(0, Math.floor(value.bestTime)) : 0,
      perfectRuns: Number.isFinite(value.perfectRuns) ? Math.max(0, Math.floor(value.perfectRuns)) : 0,
      sudoEarned: Number.isFinite(value.sudoEarned) ? Math.max(0, Math.floor(value.sudoEarned)) : 0,
      gemsFound: Number.isFinite(value.gemsFound) ? Math.max(0, Math.floor(value.gemsFound)) : 0,
      stars: Number.isFinite(value.stars) ? Math.max(0, Math.min(3, Math.floor(value.stars))) : 0,
    };
  }
  return out;
}

function sanitizeGemSpawnTimers(raw) {
  if (!isPlainObject(raw)) return {};
  const out = {};
  for (const [key, value] of Object.entries(raw)) {
    if (!ROOM_IDS.has(key)) continue;
    if (Number.isFinite(value)) out[key] = Math.max(0, Math.floor(value));
  }
  return out;
}

function sanitizeStatistics(raw) {
  if (!isPlainObject(raw)) return {};
  const defaults = {
    totalMissionsCompleted: 0,
    totalPuzzlesSolved: 0,
    totalRoomsVisited: 0,
    totalDistanceTraveled: 0,
    totalInteractions: 0,
    perfectPuzzles: 0,
    hintsUsed: 0,
    timesDied: 0,
  };
  const out = { ...defaults };
  for (const [key, value] of Object.entries(raw)) {
    if (key in defaults && Number.isFinite(value)) {
      out[key] = Math.max(0, Math.floor(value));
    }
  }
  return out;
}

export function validateSave(raw) {
  if (!isPlainObject(raw)) return { ok: false, reason: 'empty' };
  if (raw.version !== SAVE_VERSION && raw.version !== 1) return { ok: false, reason: 'version' };
  const base = newSave();

  const player = isPlainObject(raw.player) ? raw.player : {};
  const room = ROOM_IDS.has(player.room) ? player.room : base.player.room;
  const x = Number.isFinite(player.x) ? Math.min(4000, Math.max(0, player.x)) : base.player.x;
  const y = Number.isFinite(player.y) ? Math.min(4000, Math.max(0, player.y)) : base.player.y;
  const facing = ['up', 'down', 'left', 'right'].includes(player.facing) ? player.facing : 'up';

  const flags = sanitizeFlags(raw.flags);
  const mission = ['m1', 'm2', 'm3', 'm4', 'm5', 'done'].includes(raw.mission) ? raw.mission : 'm1';

  // A save that claims a later mission without its prerequisite discoveries is
  // inconsistent; clamp it back so the game cannot soft-lock.
  if (mission === 'm2' && !flags.pulse_restored) return { ok: false, reason: 'inconsistent' };
  if (mission === 'm3' && !flags.compare_restored) return { ok: false, reason: 'inconsistent' };
  if ((mission === 'm4' || mission === 'm5' || mission === 'done') && !flags.rhythm_restored) {
    return { ok: false, reason: 'inconsistent' };
  }

  return {
    ok: true,
    save: {
      version: SAVE_VERSION,
      createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : base.createdAt,
      updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : Date.now(),
      playtime: Number.isFinite(raw.playtime) ? Math.max(0, raw.playtime) : 0,
      player: { room, x, y, facing },
      mission,
      flags,
      puzzles: sanitizePuzzles(raw.puzzles),
      evidence: sanitizeStringArray(raw.evidence),
      discovered: sanitizeStringArray(raw.discovered),
      notes: sanitizeStringArray(raw.notes, 40),
      ending: raw.ending === 'restore' || raw.ending === 'silence' ? raw.ending : null,
      counter: isPlainObject(raw.counter)
        ? {
            hints: Number.isFinite(raw.counter.hints) ? raw.counter.hints : 0,
            scans: Number.isFinite(raw.counter.scans) ? raw.counter.scans : 0,
            reads: Number.isFinite(raw.counter.reads) ? raw.counter.reads : 0,
          }
        : { hints: 0, scans: 0, reads: 0 },
      research: {
        xp: Number.isFinite(raw.research?.xp) ? Math.max(0, Math.min(1000000, raw.research.xp)) : 0,
        credits: Number.isFinite(raw.research?.credits) ? Math.max(0, Math.min(1000000, raw.research.credits)) : 0,
      },
      contracts: {
        seed: Number.isFinite(raw.contracts?.seed) ? raw.contracts.seed >>> 0 : base.contracts.seed,
        active: sanitizeContract(raw.contracts?.active),
        done: sanitizeStringArray(raw.contracts?.done, 300),
      },
      upgrades: sanitizeStringArray(raw.upgrades, 30),
      achievements: sanitizeStringArray(raw.achievements, 30),
      transmissions: sanitizeTransmissions(raw.transmissions),
      // NEW FIELDS
      sudoPoints: Number.isFinite(raw.sudoPoints) ? Math.max(0, Math.floor(raw.sudoPoints)) : 0,
      totalSudoEarned: Number.isFinite(raw.totalSudoEarned) ? Math.max(0, Math.floor(raw.totalSudoEarned)) : 0,
      gems: Number.isFinite(raw.gems) ? Math.max(0, Math.floor(raw.gems)) : 0,
      totalGemsFound: Number.isFinite(raw.totalGemsFound) ? Math.max(0, Math.floor(raw.totalGemsFound)) : 0,
      shopInventory: sanitizeStringArray(raw.shopInventory, 100),
      selectedSkin: typeof raw.selectedSkin === 'string' ? raw.selectedSkin : 'default',
      selectedPipSkin: typeof raw.selectedPipSkin === 'string' ? raw.selectedPipSkin : 'default',
      ownedSkins: sanitizeStringArray(raw.ownedSkins, 50),
      ownedPipSkins: sanitizeStringArray(raw.ownedPipSkins, 50),
      ownedCharacters: sanitizeStringArray(raw.ownedCharacters, 20),
      selectedCharacter: typeof raw.selectedCharacter === 'string' ? raw.selectedCharacter : 'ryn_kade',
      challengeProgress: sanitizeChallengeProgress(raw.challengeProgress),
      missionStats: sanitizeMissionStats(raw.missionStats),
      challengeStars: Number.isFinite(raw.challengeStars) ? Math.max(0, Math.floor(raw.challengeStars)) : 0,
      gemSpawnTimers: sanitizeGemSpawnTimers(raw.gemSpawnTimers),
      lastGemSpawnCheck: Number.isFinite(raw.lastGemSpawnCheck) ? Math.max(0, Math.floor(raw.lastGemSpawnCheck)) : 0,
      missionPlaytime: isPlainObject(raw.missionPlaytime) ? raw.missionPlaytime : {},
      dailyStreak: Number.isFinite(raw.dailyStreak) ? Math.max(0, Math.floor(raw.dailyStreak)) : 0,
      lastPlayDate: typeof raw.lastPlayDate === 'string' ? raw.lastPlayDate : null,
      statistics: sanitizeStatistics(raw.statistics),
    },
  };
}

export function loadSave(storage = globalThis.localStorage, key = SAVE_KEY) {
  try {
    const raw = storage?.getItem(key);
    if (!raw) return { save: null, error: null };
    const result = validateSave(JSON.parse(raw));
    if (!result.ok) return { save: null, error: result.reason };
    return { save: result.save, error: null };
  } catch {
    return { save: null, error: 'parse' };
  }
}

export function writeSave(save, storage = globalThis.localStorage, key = SAVE_KEY) {
  try {
    const result = validateSave(save);
    if (!result.ok) return false;
    storage?.setItem(key, JSON.stringify(result.save));
    return true;
  } catch {
    return false;
  }
}

export function deleteSave(storage = globalThis.localStorage, key = SAVE_KEY) {
  try {
    storage?.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export function hasSave(storage = globalThis.localStorage, key = SAVE_KEY) {
  return loadSave(storage, key).save !== null;
}
