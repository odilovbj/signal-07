// Mission graph. Story truth is derived from puzzle flags, never from UI state.
import { EVIDENCE } from '../data/script.js';

export const MISSIONS = {
  m1: {
    id: 'm1',
    code: 'M1',
    title: 'THE FIRST PULSE',
    act: 'ACT I · ARRIVAL',
    objective: 'Restore trace L-07',
    short: 'Restore trace L-07',
    flag: 'pulse_restored',
    evidence: 'E01',
    room: 'signal_lab',
    doorHint: 'west',
  },
  m2: {
    id: 'm2',
    code: 'M2',
    title: 'BENEATH THE NOISE',
    act: 'ACT II · INVESTIGATION',
    objective: 'Compare the culture signal',
    short: 'Compare the culture signal',
    flag: 'compare_restored',
    evidence: 'E02',
    room: 'bio_lab',
    doorHint: 'east',
  },
  m3: {
    id: 'm3',
    code: 'M3',
    title: 'THE MISSING RHYTHM',
    act: 'ACT III · CONNECTION',
    objective: 'Rebuild fragment 44-C',
    short: 'Rebuild fragment 44-C',
    flag: 'rhythm_restored',
    evidence: 'E03',
    room: 'archive',
    doorHint: 'north',
  },
  m4: {
    id: 'm4',
    code: 'M4',
    title: 'THE SILENCE',
    act: 'ACT IV · TRUTH',
    objective: 'Answer the Lumen Core',
    short: 'Answer the Lumen Core',
    flag: 'ending',
    evidence: 'E07',
    room: 'reactor',
    doorHint: 'south',
  },
};

export const MISSION_ORDER = ['m1', 'm2', 'm3', 'm4'];

export function completedMissions(save) {
  return MISSION_ORDER.filter((id) => !!save.flags[MISSIONS[id].flag]);
}

export function currentMission(save) {
  for (const id of MISSION_ORDER) {
    if (!save.flags[MISSIONS[id].flag]) return MISSIONS[id];
  }
  return null;
}

export function missionProgress(save) {
  const done = completedMissions(save).length;
  return { done, total: MISSION_ORDER.length, ratio: done / MISSION_ORDER.length };
}

export function objectiveFor(save, roomId) {
  const mission = currentMission(save);
  if (!mission) return 'Investigation complete';
  if (mission.id === 'm1') {
    if (roomId === 'signal_lab') return 'Use the signal console';
    if (roomId === 'ops') return 'West to the Signal Lab';
    return mission.objective;
  }
  if (mission.id === 'm2') {
    if (roomId === 'bio_lab') return 'Use the culture comparator';
    if (roomId === 'ops') return 'East to Biological Research';
    return mission.objective;
  }
  if (mission.id === 'm3') {
    if (roomId === 'archive') return 'Use the record reader';
    if (roomId === 'ops') return 'North to the Archive';
    return mission.objective;
  }
  if (roomId === 'reactor') return 'Answer the Lumen Core';
  if (roomId === 'ops') return 'South hatch to the Core';
  return mission.objective;
}

export function evidenceFor(flag) {
  const mission = MISSION_ORDER.map((id) => MISSIONS[id]).find((m) => m.flag === flag);
  return mission ? EVIDENCE[mission.evidence] : null;
}

export function nextDoorFor(save) {
  const mission = currentMission(save);
  if (!mission) return null;
  return mission.room;
}

export function isDoorOpen(save, doorId) {
  const flags = save.flags;
  if (doorId === 'ops_bio') return !!flags.pulse_restored;
  if (doorId === 'ops_archive') return !!flags.compare_restored;
  if (doorId === 'ops_reactor') return !!flags.rhythm_restored;
  return true;
}

export function doorLockLine(doorId) {
  if (doorId === 'ops_bio') {
    return [
      { text: 'The east bulkhead is sealed. The lab still has power, but not to this door.', mood: 'think' },
      { text: 'Finish with trace L-07 first. One signal at a time, Kade.', mood: 'talk' },
    ];
  }
  if (doorId === 'ops_archive') {
    return [
      { text: 'Archive access is cold-locked. Whatever is in there was sealed on purpose.', mood: 'worry' },
      { text: 'The culture comparison should give us the clearance phrase. Come back when it is done.', mood: 'talk' },
    ];
  }
  if (doorId === 'ops_reactor') {
    return [
      { text: 'The core hatch refuses me. It wants all three fragments restored first.', mood: 'worry' },
      { text: 'Two down. One to go.', mood: 'talk' },
    ];
  }
  return [{ text: 'The door will not open.', mood: 'worry' }];
}

export function missionCard(id) {
  const m = MISSIONS[id];
  if (!m) return null;
  const ev = EVIDENCE[m.evidence];
  return {
    title: m.title,
    act: m.act,
    objective: m.objective,
    evidence: ev,
  };
}
