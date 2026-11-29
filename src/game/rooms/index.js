import { airlock } from './airlock.js';
import { ops } from './ops.js';
import { signalLab } from './signal-lab.js';
import { bioLab } from './bio-lab.js';
import { archive } from './archive.js';
import { reactor } from './reactor.js';
import { biosphere } from './biosphere.js';
import { observatory } from './observatory.js';

export const ROOM_DEFS = {
  airlock,
  ops,
  signal_lab: signalLab,
  bio_lab: bioLab,
  archive,
  reactor,
  biosphere,
  observatory,
};

export const ROOM_ORDER = [
  'airlock',
  'ops',
  'signal_lab',
  'bio_lab',
  'archive',
  'reactor',
  'biosphere',
  'observatory',
];
