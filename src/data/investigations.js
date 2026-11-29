// Deterministic repeatable field investigations. Offers are regenerated from a
// saved seed and completion count; an accepted mission is stored whole in the
// save so refreshing cannot reroll its objective or target.
import { mulberry32 } from '../core/rng.js';
import { LOCATION_BY_ID, isLocationUnlocked, levelFor } from './network.js';

export const CONTRACT_ROOMS = ['biosphere', 'observatory', 'signal_lab', 'bio_lab', 'archive', 'ops'];

export const SURVEY_POINTS = {
  biosphere: { x: 216, y: 150 },
  observatory: { x: 192, y: 146 },
  signal_lab: { x: 121, y: 138 },
  bio_lab: { x: 216, y: 136 },
  archive: { x: 175, y: 158 },
  ops: { x: 196, y: 208 },
};

const TEMPLATES = [
  {
    id: 'signal',
    category: 'SIGNAL ANALYSIS',
    titles: ['ECHO DRIFT', 'THE REPEATING BURST', 'CARRIER GHOST'],
    objective: 'Isolate the repeating burst and lock three evenly spaced peaks.',
    desc: 'A carrier echo persists in {room}. Deploy the survey terminal and quantify its period.',
    messages: ['THE PERIOD IS NOT NATURAL.', 'IT REPEATS WHEN NO ONE IS LISTENING.', 'THREE PEAKS. ONE INTENTION.'],
  },
  {
    id: 'repair',
    category: 'FACILITY REPAIR',
    titles: ['COLD RELAY', 'REFERENCE LOST', 'DRIFTING CIRCUIT'],
    objective: 'Restore the relay reference pulse by locking its stable peaks.',
    desc: 'A monitoring relay in {room} has lost its reference. Recover the pulse before the record drifts.',
    messages: ['THE RELAY REMEMBERS ITS OLD OPERATOR.', 'POWER RESTORED. SOMETHING ELSE WOKE WITH IT.', 'A REFERENCE IS A PROMISE.'],
  },
  {
    id: 'bio',
    category: 'BIO INVESTIGATION',
    titles: ['GREEN PULSE', 'ROOT SIGNAL', 'CULTURE ECHO'],
    objective: 'Verify the biological carrier and lock its repeating peaks.',
    desc: 'Living telemetry in {room} is answering an old rhythm. Determine whether the pattern is biological.',
    messages: ['THE CULTURE IS HUMMING BACK.', 'GROWTH FOLLOWS THE PAUSE, NOT THE BEAT.', 'IT LEARNED THE RHYTHM FROM US.'],
  },
  {
    id: 'archive',
    category: 'ARCHIVE RECOVERY',
    titles: ['TORN RECORD', 'THE MISSING PAGE', 'INDEX FRACTURE'],
    objective: 'Recover the damaged record carrier and lock its surviving peaks.',
    desc: 'A fragmented record in {room} points to a live anomaly. Reconstruct the carrier before it fades.',
    messages: ['THE PAGE WAS REMOVED, NOT LOST.', 'THE INDEX KNOWS WHO DELETED IT.', 'SOME RECORDS ARE KEPT BY BEING HIDDEN.'],
  },
];

function shuffled(list, rand) {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function contractOffers(save, count = 3) {
  const done = save?.contracts?.done?.length || 0;
  const seed = (save?.contracts?.seed ?? 0x5eed07) >>> 0;
  const rand = mulberry32((seed + done * 0x9e3779b1) >>> 0);
  const unlocked = CONTRACT_ROOMS.filter((id) => isLocationUnlocked(save, id));
  const rooms = shuffled(unlocked.length ? unlocked : ['ops'], rand);
  const level = levelFor(save?.research?.xp || 0);
  const offers = [];
  for (let i = 0; i < count; i++) {
    const template = TEMPLATES[(done + i) % TEMPLATES.length];
    const room = rooms[i % rooms.length];
    const loc = LOCATION_BY_ID[room];
    if (!loc) continue;
    const n = (seed + done * 71 + i * 131) >>> 0;
    const local = mulberry32(n);
    const difficulty = Math.max(1, Math.min(4, 1 + (level - 1) + (i === 2 ? 1 : 0)));
    const period = 36 + Math.floor(local() * 13);
    const title = template.titles[Math.floor(local() * template.titles.length)];
    const message = template.messages[Math.floor(local() * template.messages.length)];
    offers.push({
      id: `inv-${seed.toString(36).toUpperCase()}-${done}-${i}`,
      template: template.id,
      category: template.category,
      title,
      room,
      roomName: loc.name,
      description: template.desc.replace('{room}', loc.name),
      objective: template.objective,
      difficulty,
      xp: 26 + difficulty * 6,
      credits: 1 + Math.floor(difficulty / 2),
      seed: n,
      period,
      message,
    });
  }
  return offers;
}

export function findOffer(save, id) {
  if (save?.contracts?.active?.id === id) return save.contracts.active;
  return contractOffers(save, 4).find((o) => o.id === id) || null;
}

export function transmissionFor(offer) {
  const loc = LOCATION_BY_ID[offer.room];
  const tag = (offer.seed ^ (offer.period * 2654435761)) >>> 0;
  return {
    id: `TX-${tag.toString(16).toUpperCase().padStart(4, '0').slice(-4)}`,
    source: loc?.code || 'UNKNOWN',
    room: offer.room,
    message: offer.message,
  };
}
