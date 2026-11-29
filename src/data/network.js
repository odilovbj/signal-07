// The Lumen Network: locations, unlocks, research progression and achievements.
// Everything here derives from the existing save flags, with new optional save
// fields for contracts, credits, upgrades and recovered transmissions.

export const XP_PER_LEVEL = 80;

export const LOCATIONS = [
  {
    id: 'airlock',
    code: 'AIR',
    name: 'AIRLOCK 07',
    sub: 'ENTRY · DECONTAMINATION',
    node: { x: 102, y: 132, w: 54, h: 16 },
    spawn: { x: 192, y: 176, facing: 'up' },
    hint: '',
  },
  {
    id: 'ops',
    code: 'OPS',
    name: 'CENTRAL OPERATIONS',
    sub: 'DECK 2 · LIAISON HUB',
    node: { x: 102, y: 92, w: 54, h: 16 },
    spawn: { x: 240, y: 160, facing: 'down' },
    hint: '',
  },
  {
    id: 'signal_lab',
    code: 'SIG',
    name: 'SIGNAL LAB',
    sub: 'DECK 3 · TRACE ANALYSIS',
    node: { x: 18, y: 92, w: 54, h: 16 },
    spawn: { x: 360, y: 168, facing: 'left' },
    hint: '',
  },
  {
    id: 'bio_lab',
    code: 'BIO',
    name: 'BIOLOGICAL RESEARCH',
    sub: 'DECK 4 · CULTURE BAY',
    node: { x: 186, y: 92, w: 54, h: 16 },
    spawn: { x: 196, y: 136, facing: 'left' },
    unlockFlag: 'pulse_restored',
    hint: 'RESTORE TRACE L-07',
  },
  {
    id: 'archive',
    code: 'ARCH',
    name: 'THE ARCHIVE',
    sub: 'DECK 1 · RECORD VAULT',
    node: { x: 102, y: 56, w: 54, h: 16 },
    spawn: { x: 192, y: 176, facing: 'down' },
    unlockFlag: 'compare_restored',
    hint: 'COMPARE THE CULTURE SIGNAL',
  },
  {
    id: 'reactor',
    code: 'CORE',
    name: 'LUMEN CORE',
    sub: 'SUBSURFACE · RELAY',
    node: { x: 186, y: 132, w: 54, h: 16 },
    spawn: { x: 208, y: 96, facing: 'down' },
    unlockFlag: 'rhythm_restored',
    hint: 'REBUILD FRAGMENT 44-C',
  },
  {
    id: 'biosphere',
    code: 'BIO-2',
    name: 'THE BIOSPHERE',
    sub: 'REMOTE · GREENHOUSE ARRAY',
    node: { x: 270, y: 132, w: 54, h: 16 },
    spawn: { x: 200, y: 176, facing: 'up' },
    unlockFlag: 'pulse_restored',
    hint: 'RESTORE TRACE L-07 TO REOPEN THE LIFT',
  },
  {
    id: 'observatory',
    code: 'OBS',
    name: 'THE OBSERVATORY',
    sub: 'REMOTE · ORBITAL ARRAY',
    node: { x: 270, y: 56, w: 54, h: 16 },
    spawn: { x: 180, y: 176, facing: 'up' },
    unlockFlag: 'compare_restored',
    hint: 'RESOLVE THE SHARED CARRIER',
  },
];

export const LOCATION_BY_ID = Object.fromEntries(LOCATIONS.map((l) => [l.id, l]));

export function isLocationUnlocked(save, id) {
  const loc = LOCATION_BY_ID[id];
  if (!loc) return false;
  return !loc.unlockFlag || !!save?.flags?.[loc.unlockFlag];
}

export function unlockHint(id) {
  return LOCATION_BY_ID[id]?.hint || 'ACCESS SEALED';
}

export function visitedLocation(save, id) {
  return !!save?.flags?.['visited_' + id];
}

export function levelFor(xp = 0) {
  return 1 + Math.floor(Math.max(0, xp) / XP_PER_LEVEL);
}

export function levelProgress(xp = 0) {
  const safe = Math.max(0, xp);
  return {
    level: levelFor(safe),
    into: safe % XP_PER_LEVEL,
    next: XP_PER_LEVEL,
    ratio: (safe % XP_PER_LEVEL) / XP_PER_LEVEL,
  };
}

export const ACHIEVEMENTS = [
  { id: 'first_contact', name: 'FIRST CONTACT', desc: 'Restore the first signal.', check: (s) => !!s.flags.pulse_restored },
  {
    id: 'beyond_station',
    name: 'BEYOND STATION 07',
    desc: 'Travel to a remote facility.',
    check: (s) => !!(s.flags.visited_biosphere || s.flags.visited_observatory),
  },
  {
    id: 'signal_hunter',
    name: 'SIGNAL HUNTER',
    desc: 'Complete three field investigations.',
    check: (s) => (s.contracts?.done?.length || 0) >= 3,
  },
  {
    id: 'perfect_restoration',
    name: 'PERFECT RESTORATION',
    desc: 'Restore all three campaign signals.',
    check: (s) => !!(s.flags.pulse_restored && s.flags.compare_restored && s.flags.rhythm_restored),
  },
  {
    id: 'cartographer',
    name: 'NETWORK CARTOGRAPHER',
    desc: 'Visit every facility in the Lumen Network.',
    check: (s) => LOCATIONS.every((loc) => s.flags?.['visited_' + loc.id]),
  },
];

export function syncAchievements(save) {
  if (!Array.isArray(save.achievements)) save.achievements = [];
  const now = ACHIEVEMENTS.filter((a) => a.check(save)).map((a) => a.id);
  const newly = now.filter((id) => !save.achievements.includes(id));
  save.achievements = [...new Set([...save.achievements, ...now])];
  return newly.map((id) => ACHIEVEMENTS.find((a) => a.id === id)).filter(Boolean);
}

export function addResearch(save, xp = 0, credits = 0) {
  if (!save.research) save.research = { xp: 0, credits: 0 };
  save.research.xp = Math.max(0, (save.research.xp || 0) + xp);
  save.research.credits = Math.max(0, (save.research.credits || 0) + credits);
  return {
    xp,
    credits,
    level: levelFor(save.research.xp),
    totalXp: save.research.xp,
    totalCredits: save.research.credits,
  };
}
