import { C } from '../../art/palette.js';
import { shell } from './shell.js';

// Remote observatory. The huge windows and instrument ring are assembled from
// existing props so it stays visually native to Station 07.
export const observatory = {
  id: 'observatory',
  name: 'THE OBSERVATORY',
  sub: 'REMOTE ARRAY · ORBITAL WATCH',
  ambience: 'observatory',
  theme: C.violet,
  seed: 97,
  fill: { x: 190, y: 130, r: 250, color: C.violet, alpha: 0.08 },
  cols: 24,
  rows: 14,
  wallRows: 3,
  network: true,
  map: shell(24, 14, {
    southGap: [10, 12],
    patches: [
      { ch: ':', x: 3, y: 8, w: 5, h: 1 },
      { ch: ',', x: 16, y: 10, w: 4, h: 2 },
      { ch: '~', x: 8, y: 12, w: 6, h: 1 },
    ],
  }),
  doors: [
    { id: 'obs_ops', side: 'south', x: 160, w: 32, to: 'ops', spawn: { x: 240, y: 190, facing: 'down' }, label: 'OPS LIFT' },
  ],
  props: [
    { type: 'window', x: 32, y: 48, solid: false, id: 'obs_glass1', opts: { bays: 3, beam: false } },
    { type: 'window', x: 142, y: 48, solid: false, id: 'obs_glass2', opts: { bays: 3, beam: false } },
    { type: 'window', x: 252, y: 48, solid: false, id: 'obs_glass3', opts: { bays: 2, beam: false } },
    { type: 'arch', x: 180, y: 126, solid: true, id: 'obs_ring', opts: { lit: true } },
    { type: 'console', x: 84, y: 92, solid: true, id: 'obs_console1' },
    { type: 'console', x: 116, y: 92, solid: true, id: 'obs_console2' },
    { type: 'reader', x: 286, y: 104, solid: true, id: 'obs_reader' },
    { type: 'terminal', x: 36, y: 102, solid: false, id: 'obs_uplink' },
    { type: 'server', x: 330, y: 104, solid: true, id: 'obs_server1' },
    { type: 'server', x: 352, y: 104, solid: true, id: 'obs_server2' },
    { type: 'table', x: 88, y: 158, solid: true, id: 'obs_table' },
    { type: 'chair', x: 100, y: 174, solid: true, id: 'obs_chair' },
    { type: 'locker', x: 54, y: 154, solid: true, id: 'obs_locker' },
    { type: 'plant', x: 270, y: 182, solid: true, id: 'obs_plant', opts: { dry: true } },
    { type: 'lamp', x: 220, y: 52, solid: false },
    { type: 'lamp', x: 108, y: 52, solid: false, opts: { flicker: true } },
  ],
  interactables: [
    { id: 'net_uplink', x: 47, y: 102, label: 'NETWORK UPLINK', radius: 26 },
    { id: 'obs_lens', x: 302, y: 88, label: 'OBSERVATION LENS', radius: 27 },
    { id: 'obs_scope', x: 206, y: 118, label: 'INSTRUMENT RING', radius: 30 },
    { id: 'obs_chart', x: 84, y: 166, label: 'STAR CHART', radius: 24 },
    { id: 'obs_shelf', x: 338, y: 90, label: 'TELEMETRY RACK', radius: 24 },
    { id: 'obs_window', x: 180, y: 56, label: 'ORBITAL GLASS', radius: 30 },
  ],
  decals: [
    { kind: 'stencil', text: 'OBS', x: 196, y: 188, scale: 3, alpha: 0.055, color: C.violet },
    { kind: 'circle', x: 196, y: 146, rx: 70, ry: 12, alpha: 0.1 },
    { kind: 'line', x: 36, y: 132, w: 72, alpha: 0.2 },
  ],
  labels: [{ text: 'OBS', x: 324, y: 30, color: C.violetDark, scale: 3, frame: false }],
  lights: [
    { x: 110, y: 78, r: 90, color: C.violet, alpha: 0.08, fixture: true },
    { x: 250, y: 80, r: 100, color: C.cyan, alpha: 0.07 },
    { x: 196, y: 126, r: 100, color: C.violetLite, alpha: 0.08, pulse: true, pulseSpeed: 0.35 },
    { x: 80, y: 156, r: 60, color: C.amber, alpha: 0.04 },
  ],
  wallDetails: [
    { kind: 'vent', x: 210, y: 13 },
    { kind: 'pipe', x: 20, y: 18 },
    { kind: 'box', x: 360, y: 15 },
    { kind: 'stripe', x: 144, y: 44, w: 44 },
  ],
  overhead: [{ x: 76, len: 8 }, { x: 312, len: 6 }],
  motes: 28,
};
