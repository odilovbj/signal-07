// Save data for SIGNAL 07. Story truth lives in flags/puzzles/evidence, all
// validated on load. If localStorage is unavailable or the record is damaged,
// the game still runs from a clean state (and says so).

export const SAVE_KEY = 'signal07.save.v1';
export const SAVE_VERSION = 1;

const ROOM_IDS = new Set([
  'airlock',
  'ops',
  'signal_lab',
  'bio_lab',
  'archive',
  'reactor',
  'biosphere',
  'observatory',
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

export function validateSave(raw) {
  if (!isPlainObject(raw)) return { ok: false, reason: 'empty' };
  if (raw.version !== SAVE_VERSION) return { ok: false, reason: 'version' };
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
