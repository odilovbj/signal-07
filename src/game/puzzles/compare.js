// MISSION 02 PUZZLE — "BENEATH THE NOISE".
// Two recordings share a hidden shape. The player isolates the candidate with
// a band filter, then slides its phase until it locks against the reference.
import { PuzzleBase } from './base.js';
import { C, withAlpha } from '../../art/palette.js';
import { px, vline } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import { mulberry32 } from '../../core/rng.js';

const N = 200;
const BANDS = ['LOW', 'MID', 'HIGH'];
const CLARITY = { LOW: 0.3, MID: 0.62, HIGH: 1 };

function buildCompare() {
  const rand = mulberry32(0x1abe57);
  const ref = new Float32Array(N);
  const noise = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const pulse = i % 28 < 9 ? 0.55 : -0.1;
    ref[i] = Math.sin(i * 0.105) * 0.42 + Math.sin(i * 0.031 + 1.2) * 0.24 + pulse * 0.5;
    noise[i] = (rand() * 2 - 1) * 0.6 + Math.sin(i * 1.3) * 0.2;
  }
  return { ref, noise };
}

export class ComparePuzzle extends PuzzleBase {
  constructor(app, opts = {}) {
    super(app, {
      title: 'SIGNAL COMPARISON · TERMINAL 2',
      subtitle: 'TRACE A vs TRACE B · PHASE COINCIDENCE',
      help: '[←→] SHIFT B   [SPACE] BAND   [E] COMMIT',
      hintText:
        'Trace B is buried under carrier noise. Sweep the band filter until B resolves, then slide it until both waveforms sit on top of each other.',
      hintText2:
        'Cycle the band with Space until Trace B resolves — HIGH carries the cleanest copy. Use the arrows to slide its phase.',
      hintText3:
        'Set the filter to HIGH, slide Trace B until the coincidence meter passes 90%, then commit with E.',
      ...opts,
    });
    this.band = 0;
    this.offset = 34;
    this.signal = buildCompare();
    this.toneTimer = 0;
    this.nearLock = false;
    this.solvedAt = 0;
  }

  clarity() {
    return CLARITY[BANDS[this.band]];
  }

  correlation() {
    const { ref } = this.signal;
    let dot = 0;
    let ra = 0;
    let rb = 0;
    for (let i = 8; i < N - 8; i++) {
      const a = ref[i];
      const b = ref[(i + Math.round(this.offset)) % N] * 0.92;
      dot += a * b;
      ra += a * a;
      rb += b * b;
    }
    const corr = dot / Math.sqrt(ra * rb || 1);
    return Math.max(0, corr) * this.clarity();
  }

  update(dt, input, audio) {
    this.baseUpdate(dt);
    if (this.solved) return;
    const speed = input.isDown('run') ? 55 : 26;
    if (input.isDown('left')) {
      this.offset = (this.offset - speed * dt + N) % N;
      this._feedback(dt, audio);
    }
    if (input.isDown('right')) {
      this.offset = (this.offset + speed * dt) % N;
      this._feedback(dt, audio);
    }
    if (input.wasPressed('advance')) {
      this.band = (this.band + 1) % BANDS.length;
      audio?.sfx(this.band === 2 ? 'filterOn' : 'filterOff');
      this.say(`BAND FILTER · ${BANDS[this.band]}`, this.clarity() > 0.9 ? C.cyan : C.mist);
    }
    if (input.wasPressed('interact') || input.wasPressed('confirm')) {
      const corr = this.correlation();
      if (this.clarity() < 0.9) {
        audio?.sfx('deny');
        this.say('CARRIER NOISE IS STILL OBSCURING TRACE B', C.rose);
        audio?.sfx('glitch', { volume: 0.35 });
        return;
      }
      if (corr < 0.9) {
        audio?.sfx('deny');
        this.say(`PHASE MISMATCH · ${Math.round(corr * 100)}% COINCIDENCE`, C.rose);
        return;
      }
      this.solvedAt = this.time;
      audio?.sfx('lock');
      this.finish();
    }
  }

  _feedback(dt, audio) {
    this.toneTimer -= dt;
    if (this.toneTimer > 0) return;
    this.toneTimer = 0.12;
    const corr = this.correlation();
    audio?.sfx('phase', { cents: Math.round(corr * 900) });
    if (corr > 0.91 && !this.nearLock) {
      this.nearLock = true;
      audio?.sfx('lock', { volume: 0.4 });
    } else if (corr < 0.8) {
      this.nearLock = false;
    }
  }
  draw(ctx) {
    this.drawFrame(ctx);
    const top = { x: 24, y: 44, w: 336, h: 44 };
    const bot = { x: 24, y: 102, w: 336, h: 48 };
    this.plotFrame(ctx, top.x, top.y, top.w, top.h);
    this.plotFrame(ctx, bot.x, bot.y, bot.w, bot.h);
    // labels sit inside the plots so nothing collides with the header
    px(ctx, top.x + 2, top.y + 2, 126, 9, withAlpha(C.ink, 0.75));
    font.draw(ctx, 'TRACE A · L-07 MEMORY', top.x + 5, top.y + 3, { color: C.tealLite });
    px(ctx, bot.x + 2, bot.y + 2, 104, 9, withAlpha(C.ink, 0.75));
    font.draw(ctx, 'TRACE B · CANDIDATE', bot.x + 5, bot.y + 3, { color: C.amber });
    px(ctx, top.x + top.w - 54, top.y + 2, 52, 9, withAlpha(C.ink, 0.75));
    font.draw(ctx, `BAND ${BANDS[this.band]}`, top.x + top.w - 4, top.y + 3, {
      color: C.steelLite,
      align: 'right',
    });

    const { ref, noise } = this.signal;
    const X = (i, plot) => plot.x + 2 + (i / N) * (plot.w - 4);
    const smooth = this.solved ? Math.min(1, this.solveT / 0.8) : 0;
    const noiseScale = (1 - this.clarity()) * 0.9 * (1 - smooth);

    for (let i = 0; i < N - 1; i++) {
      const mid = top.y + top.h / 2;
      const amp = top.h * 0.34;
      ctx.strokeStyle = withAlpha(C.tealLite, 0.85);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(X(i, top) + 0.5, mid - ref[i] * amp + 0.5);
      ctx.lineTo(X(i + 1, top) + 0.5, mid - ref[i + 1] * amp + 0.5);
      ctx.stroke();
    }

    const midB = bot.y + bot.h / 2;
    const ampB = bot.h * 0.32;
    for (let i = 0; i < N - 1; i++) {
      ctx.strokeStyle = withAlpha(C.teal, 0.18);
      ctx.beginPath();
      ctx.moveTo(X(i, bot) + 0.5, midB - ref[i] * ampB + 0.5);
      ctx.lineTo(X(i + 1, bot) + 0.5, midB - ref[i + 1] * ampB + 0.5);
      ctx.stroke();
    }
    for (let i = 0; i < N - 1; i++) {
      const v1 = ref[(i + Math.round(this.offset)) % N] * 0.92 + noise[i] * noiseScale;
      const v2 = ref[(i + 1 + Math.round(this.offset)) % N] * 0.92 + noise[i + 1] * noiseScale;
      ctx.strokeStyle = withAlpha(this.clarity() > 0.9 ? C.amber : C.steel, 0.9);
      ctx.beginPath();
      ctx.moveTo(X(i, bot) + 0.5, midB - v1 * ampB + 0.5);
      ctx.lineTo(X(i + 1, bot) + 0.5, midB - v2 * ampB + 0.5);
      ctx.stroke();
    }

    const phaseX = X(Math.round(this.offset) % N, bot);
    vline(ctx, Math.round(phaseX), bot.y + 1, bot.h - 2, withAlpha(C.amberLite, 0.55));
    px(ctx, Math.round(phaseX) - 2, bot.y + 1, 5, 2, C.amber);

    const corr = this.correlation();
    font.draw(ctx, 'PHASE', 24, 163, { color: C.steelLite });
    font.draw(ctx, `${((this.offset / N) * 360).toFixed(0)}°`, 24, 173, { color: C.bone });
    font.draw(ctx, 'COINCIDENCE', 76, 163, { color: C.steelLite });
    this.meter(ctx, 76, 174, 104, corr, corr > 0.9 ? C.greenLite : corr > 0.6 ? C.amber : C.steel);
    font.draw(ctx, `${Math.round(corr * 100)}%`, 186, 173, { color: corr > 0.9 ? C.greenLite : C.mist });
    font.draw(ctx, 'BAND FILTER', 240, 163, { color: C.steelLite });
    font.draw(ctx, BANDS[this.band], 240, 173, { color: C.cyan });
    font.draw(ctx, this.clarity() > 0.9 ? 'ISOLATED' : 'NOISY', 304, 173, {
      color: this.clarity() > 0.9 ? C.cyan : C.rose,
    });
    font.draw(
      ctx,
      this.solved
        ? 'THE TWO RECORDINGS ARE THE SAME SIGNAL.'
        : corr > 0.9 && this.clarity() > 0.9
          ? 'MATCH FOUND — PRESS E TO COMMIT.'
          : 'FILTER THE NOISE, THEN ALIGN THE PHASE.',
      192,
      153,
      { color: this.solved ? C.greenLite : C.mist, align: 'center' }
    );
  }
}
// END
