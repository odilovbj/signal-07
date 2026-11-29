// Signal memory. The three restored traces are not separate collectibles: they
// are three views of one phrase. This module derives the record from save flags
// so the journal can show recognition without changing the save schema.

export const SIGNAL_MEMORY = [
  {
    id: 'L-07',
    code: '01',
    flag: 'pulse_restored',
    title: 'THE FIRST PULSE',
    source: 'SIGNAL ANALYSIS',
    kind: 'pulse',
    body: 'Four bursts, evenly spaced. A produced pattern.',
    memory: 'A pattern wants to be answered.',


  },
  {
    id: 'B-04',
    code: '02',
    flag: 'compare_restored',
    title: 'THE SHARED CARRIER',
    source: 'BIOLOGICAL RESEARCH',
    kind: 'compare',
    body: 'An attenuated copy of L-07, carried by living cells.',
    memory: 'The station has been listening to itself.',


  },
  {
    id: '44-C',
    code: '03',
    flag: 'rhythm_restored',
    title: 'THE MISSING RHYTHM',
    source: 'ARCHIVE VAULT',
    kind: 'rhythm',
    body: 'Three intervals survive: 2 · 3 · 3. The loop closes.',
    memory: 'The Silence was a held breath. Then the phrase returned.',


  },
];

export function signalStates(save) {
  const flags = save?.flags || {};
  return SIGNAL_MEMORY.map((signal) => ({ ...signal, restored: !!flags[signal.flag] }));
}

export function memoryLink(states) {
  const restored = states.filter((signal) => signal.restored).length;
  if (restored >= 3) {
    return { label: 'ONE PHRASE · THREE CARRIERS · ONE CONVERSATION', tone: 'complete' };
  }
  if (restored === 2) {
    return { label: 'THE SAME PHRASE IS RETURNING', tone: 'close' };
  }
  if (restored === 1) {
    return { label: 'ONE TRACE HELD · LISTEN FOR THE ECHO', tone: 'open' };
  }
  return { label: 'RESTORE A SIGNAL TO BEGIN THE MEMORY', tone: 'empty' };
}
