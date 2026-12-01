// RECORD RECONSTRUCTION — a damaged loop kept a few beats. The player rebuilds
// the rhythm so its intervals match the archived pattern. Step count, beat count
// and how many beats survived all scale with the challenge deck.
import { PuzzleBase } from './base.js';
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, dashedHLine } from '../../art/pixel.js';
import { font } from '../../art/font.js';

const STEP_TIME = 0.32;

export class RhythmPuzzle extends PuzzleBase {
  constructor(app, opts = {}) {
    super(app, {
      title: 'RECORD RECONSTRUCTION · TERMINAL 3',
      subtitle: 'DAMAGED RHYTHM L-07 · REPAIR THE LOOP',
      help: '[←→] STEP   [SPACE] TOGGLE   [P] PLAY   [E] COMMIT',
      hintText:
        'The archive lists the intervals of the lost loop. Place beats so the gaps between them match, remembering the loop wraps from the last beat back to the first.',
      ...opts,
    });
    this.steps = Math.max(6, Math.min(14, opts.steps ?? 8));
    this.spec = Array.isArray(opts.intervals) && opts.intervals.length
      ? opts.intervals.slice()
      : [2, 3, 3];
    const sum = this.spec.reduce((a, b) => a + b, 0);
    if (sum !== this.steps) this.spec[this.spec.length - 1] += this.steps - sum;
    this.targetPattern = [];
    let pos = 0;
    for (const iv of this.spec) {
      this.targetPattern.push(pos);
      pos += iv;
    }
    this.target = new Set(this.targetPattern);
    const lockedPositions = Array.isArray(opts.locked) && opts.locked.length
      ? opts.locked.filter((v) => this.target.has(v))
      : [0, 2].filter((v) => this.target.has(v));
    this.locked = new Set(lockedPositions.length ? lockedPositions : [0]);
    this.beats = new Set(this.locked);
    this.cursor = 1;
    while (this.locked.has(this.cursor) && this.cursor < this.steps - 1) this.cursor += 1;
    this.playhead = -1;
    this.playing = false;
    this.playT = 0;
    this.stepIndex = 0;
    this.flashCells = new Set();
    this.hintText = `The archive lists ${this.spec.length} intervals. Place ${this.target.size} beats so every gap matches — the loop closes on itself.`;
    this.hintText2 = 'Some beats survived the damage and cannot be moved. Toggle empty steps with Space, then commit with E.';
    this.hintText3 = `Intervals ${this.spec.join(' · ')} around a ${this.steps}-step loop. Use P to hear it before committing.`;
  }

  pattern() {
    return [...this.beats].sort((a, b) => a - b);
  }

  intervals() {
    const p = this.pattern();
    if (p.length < 2) return [];
    const out = [];
    for (let i = 0; i < p.length; i++) {
      const nxt = i === p.length - 1 ? p[0] + this.steps : p[i + 1];
      out.push(nxt - p[i]);
    }
    return out;
  }

  matches() {
    const p = this.pattern();
    if (p.length !== this.target.size) return false;
    return p.every((v) => this.target.has(v));
  }

  update(dt, input, audio) {
    this.baseUpdate(dt);
    if (this.playing) {
      this.playT += dt;
      if (this.playT >= STEP_TIME) {
        this.playT -= STEP_TIME;
        this.stepIndex = (this.stepIndex + 1) % this.steps;
        this.playhead = this.stepIndex;
        if (this.beats.has(this.stepIndex)) {
          audio?.sfx('beat', { step: this.stepIndex, volume: 0.85 });
          if (this.stepIndex % 4 === 0) audio?.sfx('pulse', { volume: 0.45 });
          this.flashCells.add(this.stepIndex);
        }
      }
      if (this.playing) this.playhead = this.stepIndex;
    }
    if (this.solved) return;

    if (input.wasPressed('left')) {
      this.cursor = (this.cursor + this.steps - 1) % this.steps;
      audio?.sfx('ui_move');
    }
    if (input.wasPressed('right')) {
      this.cursor = (this.cursor + 1) % this.steps;
      audio?.sfx('ui_move');
    }
    if (input.wasPressed('advance')) {
      if (this.locked.has(this.cursor)) {
        audio?.sfx('deny');
        this.say('THIS BEAT SURVIVED THE DAMAGE — IT IS FIXED', C.mist);
      } else if (this.beats.has(this.cursor)) {
        this.beats.delete(this.cursor);
        audio?.sfx('ui_back', { volume: 0.6 });
      } else {
        this.beats.add(this.cursor);
        audio?.sfx('beat', { step: this.cursor });
      }
    }
    if (input.wasPressed('play')) {
      this.playing = !this.playing;
      if (this.playing) {
        this.stepIndex = 0;
        this.playhead = 0;
        this.playT = 0;
        audio?.sfx('transport');
        if (this.beats.has(0)) audio?.sfx('beat', { step: 0 });
      } else {
        this.say('LOOP STOPPED', C.mist);
      }
    }
    if (input.wasPressed('interact') || input.wasPressed('confirm')) {
      if (this.matches()) {
        this.playing = false;
        audio?.sfx('lock');
        this.finish();
      } else {
        audio?.sfx('deny');
        audio?.sfx('glitch', { volume: 0.3 });
        const iv = this.intervals();
        this.say(
          iv.length ? `PATTERN REJECTED · INTERVALS ${iv.join(' · ')}` : 'THE LOOP NEEDS MORE BEATS',
          C.rose,
          3.2
        );
      }
    }
  }

  draw(ctx) {
    this.drawFrame(ctx);
    const cellW = Math.floor(318 / this.steps);
    const x0 = 22;
    const y0 = 70;
    const h = 52;
    const pat = this.pattern();
    const solved = this.solved;

    font.draw(ctx, `REBUILT LOOP · ${this.steps} STEPS`, x0, 44, { color: C.steelLite });

    const bracketY = 62;
    for (let i = 0; i < pat.length; i++) {
      const a = pat[i];
      const b = i === pat.length - 1 ? pat[0] : pat[i + 1];
      const xa = x0 + a * cellW + (cellW - 4) / 2;
      const xb = i === pat.length - 1 ? x0 + this.steps * cellW - 8 : x0 + b * cellW + (cellW - 4) / 2;
      hline(ctx, Math.round(xa), bracketY, Math.round(xb - xa), withAlpha(C.cyan, 0.5));
      px(ctx, Math.round(xa), bracketY - 2, 1, 4, withAlpha(C.cyan, 0.6));
      px(ctx, Math.round(xb), bracketY - 2, 1, 4, withAlpha(C.cyan, 0.6));
      const gap = i === pat.length - 1 ? pat[0] + this.steps - a : b - a;
      font.draw(ctx, String(gap), Math.round((xa + xb) / 2), bracketY - 10, { color: C.cyan, align: 'center' });
    }

    for (let i = 0; i < this.steps; i++) {
      const x = x0 + i * cellW;
      const active = this.beats.has(i);
      const locked = this.locked.has(i);
      const isCursor = i === this.cursor;
      const flash = this.flashCells.has(i) || (this.playing && this.playhead === i && this.beats.has(i));
      px(ctx, x, y0, cellW - 4, h, C.ink);
      px(ctx, x + 1, y0 + 1, cellW - 6, h - 2, active ? withAlpha(C.amberDeep, flash ? 0.9 : 0.55) : C.navy2);
      if (active) {
        const wob = Math.round(Math.sin(this.time * 8 + i) * 1);
        px(ctx, x + 6, y0 + 14 + wob, cellW - 16, h - 30, withAlpha(C.amber, 0.9));
        px(ctx, x + 8, y0 + 16 + wob, cellW - 20, 3, C.amberLite);
      } else {
        dashedHLine(ctx, x + 6, y0 + h / 2, cellW - 16, withAlpha(C.steel, 0.35), 2, 3);
      }
      if (locked) {
        px(ctx, x + 3, y0 + 3, cellW - 10, 2, withAlpha(C.steel, 0.4));
        px(ctx, x + cellW - 12, y0 + h - 9, 5, 5, C.ink);
        px(ctx, x + cellW - 11, y0 + h - 8, 3, 3, C.steel);
        px(ctx, x + cellW - 10, y0 + h - 7, 1, 1, C.ink);
      }
      if (isCursor) {
        px(ctx, x - 1, y0 - 2, cellW - 2, 1, C.amberLite);
        hline(ctx, x + 1, y0 + h + 1, cellW - 6, withAlpha(C.amber, 0.6));
        font.draw(ctx, '▲', x + (cellW - 4) / 2, y0 + h + 3, { color: C.amber, align: 'center' });
      }
      font.draw(ctx, String(i + 1), x + 3, y0 + 3, { color: isCursor ? C.amberLite : C.steel });
      if (this.playing && this.playhead === i) {
        px(ctx, x, y0 - 4, cellW - 4, 2, C.cyanBright);
        if (this.beats.has(i)) px(ctx, x, y0, 2, h, withAlpha(C.cyanBright, 0.5));
      }
    }

    const ex = 22;
    const ey = 132;
    px(ctx, ex, ey, 340, 44, withAlpha(C.deep, 0.85));
    px(ctx, ex, ey, 2, 44, C.amber);
    font.draw(ctx, 'ARCHIVE FRAGMENT 44-C', ex + 6, ey + 4, { color: C.amberLite });
    font.drawWrapped(
      ctx,
      `"Intervals: ${this.spec.join(' · ')}. The loop closes on itself."`,
      ex + 6,
      ey + 14,
      198,
      { color: C.mist, lineHeight: 9, maxLines: 2 }
    );
    font.draw(ctx, `${this.locked.size} beat${this.locked.size === 1 ? '' : 's'} survived the damage`, ex + 6, ey + 33, {
      color: C.slate2,
      maxWidth: 198,
    });

    const iv = this.intervals();
    font.draw(ctx, 'CURRENT INTERVALS', 232, ey + 4, { color: C.steelLite });
    font.draw(ctx, iv.length ? iv.join(' · ') : '—', 232, ey + 15, {
      color: solved || (iv.length === this.spec.length && iv.every((v, i) => v === this.spec[i])) ? C.cyanBright : C.mist,
      maxWidth: 120,
    });
    font.draw(ctx, solved ? 'LOOP RESTORED' : this.playing ? 'PLAYING…' : 'P TO HEAR THE LOOP', 232, ey + 29, {
      color: solved ? C.greenLite : C.steel,
    });
  }
}
// END
