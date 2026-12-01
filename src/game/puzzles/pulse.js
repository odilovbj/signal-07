// MISSION 01 PUZZLE — "THE FIRST PULSE".
// A noisy biological trace hides a repeating burst. The player sweeps a phase
// gate across the trace, filters the noise, and locks three peaks. The locks
// only resolve when the spacing between them is identical: a real period.
import { PuzzleBase } from './base.js';
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, vline, circleFill } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import { mulberry32 } from '../../core/rng.js';

const N = 200;
const PERIOD = 44;
const FIRST = 30;
const BURSTS = [FIRST, FIRST + PERIOD, FIRST + PERIOD * 2, FIRST + PERIOD * 3];

function buildSignal(seed = 0x5eed07, period = 44, count = 4, first = 30) {
  const rand = mulberry32(seed);
  const bursts = Array.from({ length: count }, (_, i) => first + period * i);
  const clean = new Float32Array(N);
  const noise = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    let v = 0;
    for (const c of bursts) {
      const d = i - c;
      if (Math.abs(d) < 14) {
        const env = Math.exp(-(d * d) / 26);
        v += env * (Math.sin(d * 0.9) * 0.55 + Math.sin(d * 0.33) * 0.35);
      }
    }
    clean[i] = v;
    noise[i] = (rand() * 2 - 1) * 0.55 + (rand() * 2 - 1) * 0.2;
  }
  return { clean, noise, bursts };
}

export class PulsePuzzle extends PuzzleBase {
  constructor(app, opts = {}) {
    super(app, {
      title: 'SIGNAL RESTORATION · TERMINAL 1',
      subtitle: 'TRACE L-07 · FIND THE REPEATING PULSE',
      help: '[←→] SWEEP   [SPACE] FILTER   [E] LOCK   [R] CLEAR',
      hintText:
        'The trace repeats itself. Sweep the gate until it sits on a burst, then lock three peaks. Equal gaps mean you found the period.',
      hintText2:
        'Space engages the noise filter. Each burst has a strong centre — lock three of them with equal spacing.',
      hintText3:
        'The bursts are identical and evenly spaced. Lock the first three; if the gaps mismatch, press R and try again.',
      ...opts,
    });
    this.gate = 18;
    this.filter = !!opts.filter;
    this.locks = [];
    this.targetLocks = opts.targetLocks ?? 3;
    const seed = opts.seed ?? 0x5eed07;
    const period = opts.period ?? PERIOD;
    const count = opts.bursts ?? BURSTS.length;
    const first = opts.first ?? FIRST;
    this.tolerance = opts.tolerance ?? 5;
    this.signal = buildSignal(seed, period, count, first);
    this.bursts = this.signal.bursts;
    this.hintText = `The trace repeats itself. Lock ${this.targetLocks} peaks with equal spacing — the gate must sit on a burst.`;
    this.hintText2 = 'Space engages the noise filter. Each burst has a strong centre; equal gaps mean you found the period.';
    this.hintText3 = `Gaps must match within +/-${this.tolerance} samples. Press R to clear the locks and realign.`;
    this.maxAmp = 0;
    for (let i = 0; i < N; i++) this.maxAmp = Math.max(this.maxAmp, Math.abs(this.signal.clean[i]) + 0.4);
    this.toneTimer = 0;
    this.lockFlash = 0;
    this.errorT = 0;
    this.solvedGaps = null;
  }

  envelope(i) {
    const { clean, noise } = this.signal;
    const ni = ((Math.round(i) % N) + N) % N;
    const amp = Math.abs(clean[ni]) + (this.filter ? 0.1 : 0.5) * Math.abs(noise[ni]);
    return Math.min(1, amp / this.maxAmp);
  }

  coherence() {
    let sum = 0;
    let count = 0;
    for (let d = -5; d <= 5; d++) {
      sum += this.envelope(this.gate + d);
      count += 1;
    }
    return Math.min(1, (sum / count) * 1.7);
  }

  update(dt, input, audio) {
    this.baseUpdate(dt);
    if (this.solved) return;
    const speed = input.isDown('run') ? 110 : 58;
    if (input.isDown('left')) this.gate = Math.max(2, this.gate - speed * dt);
    if (input.isDown('right')) this.gate = Math.min(N - 3, this.gate + speed * dt);
    if (input.wasPressed('advance')) {
      this.filter = !this.filter;
      audio?.sfx(this.filter ? 'filterOn' : 'filterOff');
      this.say(this.filter ? 'NOISE FILTER ENGAGED' : 'NOISE FILTER DISENGAGED', C.cyan);
    }
    // audible sense of proximity to a peak
    this.toneTimer -= dt;
    if (this.toneTimer <= 0) {
      const c = this.coherence();
      if (c > 0.55) {
        this.toneTimer = 0.09;
        audio?.sfx('tune', { cents: Math.round(c * 700) });
      } else {
        this.toneTimer = 0.2;
      }
    }
    if (input.wasPressed('key_r') || input.wasPressed('reset')) {
      this.locks = [];
      this.say('LOCKS CLEARED', C.mist);
    }
    if (input.wasPressed('interact') || input.wasPressed('confirm')) this._lock(audio);
    this.lockFlash = Math.max(0, this.lockFlash - dt * 3);
  }

  _lock(audio) {
    // find the strongest lobe near the gate; if it is a real burst, lock its centre
    let peak = Math.round(this.gate);
    let bestV = -1;
    for (let d = -10; d <= 10; d++) {
      const i = Math.round(this.gate) + d;
      if (i < 0 || i >= N) continue;
      const v = this.envelope(i);
      if (v > bestV) {
        bestV = v;
        peak = i;
      }
    }
    if (bestV < 0.42) {
      audio?.sfx('deny');
      this.say('NO STABLE PEAK UNDER GATE', C.rose);
      audio?.sfx('glitch', { volume: 0.35, pan: (this.gate / N) * 1.2 - 0.6 });
      return;
    }
    let sum = 0;
    let weight = 0;
    for (let d = -6; d <= 6; d++) {
      const i = peak + d;
      if (i < 0 || i >= N) continue;
      const w = Math.pow(this.envelope(i), 2);
      sum += i * w;
      weight += w;
    }
    const best = Math.round(weight > 0 ? sum / weight : peak);
    if (this.locks.some((l) => Math.abs(l - best) < 10)) {
      audio?.sfx('deny');
      this.say('A LOCK IS ALREADY HERE', C.rose);
      return;
    }
    this.locks.push(best);
    this.locks.sort((a, b) => a - b);
    this.lockFlash = 1;
    audio?.sfx('lock', { pan: (best / N) * 1.2 - 0.6 });
    if (this.locks.length < this.targetLocks) {
      this.say(`PEAK LOCKED · ${this.locks.length}/${this.targetLocks}`, C.amberLite);
      return;
    }
    const gaps = this.locks.slice(1).map((v, i) => v - this.locks[i]);
    const even = gaps.every((g) => Math.abs(g - gaps[0]) <= this.tolerance);
    if (even) {
      this.solvedGaps = gaps;
      this.finish();
    } else {
      audio?.sfx('deny');
      const worst = gaps.reduce((a, b) => (Math.abs(b - gaps[0]) > Math.abs(a - gaps[0]) ? b : a), gaps[0]);
      this.say(`SPACING MISMATCH · ${Math.round(gaps[0])} vs ${Math.round(worst)} — REALIGN`, C.rose, 3.2);
      audio?.sfx('glitch', { volume: 0.45 });
      this.locks.pop();
      this.lockFlash = 0;
    }
  }
  draw(ctx) {
    const plot = { x: 22, y: 44, w: 340, h: 86 };
    this.drawFrame(ctx);
    this.plotFrame(ctx, plot.x, plot.y, plot.w, plot.h);

    const mid = plot.y + plot.h / 2;
    const amp = plot.h * 0.4;
    const X = (i) => plot.x + 2 + (i / N) * (plot.w - 4);
    const smooth = this.solved ? Math.min(1, this.solveT / 0.7) : 0;

    // waveform
    for (let i = 0; i < N - 1; i++) {
      const { clean, noise } = this.signal;
      const noiseScale = (this.filter ? 0.16 : 0.85) * (1 - smooth);
      const v1 = clean[i] + noise[i] * noiseScale;
      const v2 = clean[i + 1] + noise[i + 1] * noiseScale;
      const x1 = X(i);
      const x2 = X(i + 1);
      const y1 = mid - (v1 / this.maxAmp) * amp;
      const y2 = mid - (v2 / this.maxAmp) * amp;
      const color = smooth > 0.1 ? withAlpha(C.cyan, 0.35 + smooth * 0.6) : this.filter ? C.tealLite : C.teal;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1 + 0.5, y1 + 0.5);
      ctx.lineTo(x2 + 0.5, y2 + 0.5);
      ctx.stroke();
    }
    if (this.filter && !this.solved) {
      // peak guide ticks
      for (const c of this.bursts) {
        const x = X(c);
        px(ctx, Math.round(x), plot.y + 4, 1, 3, withAlpha(C.cyan, 0.4));
        px(ctx, Math.round(x), plot.y + plot.h - 7, 1, 3, withAlpha(C.cyan, 0.4));
      }
    }

    // gate
    if (!this.solved || this.solveT < 0.9) {
      const gx = X(this.gate);
      const c = this.coherence();
      const col = c > 0.46 ? C.amber : C.steel;
      ctx.globalAlpha = 0.14 + c * 0.2;
      px(ctx, gx - 8, plot.y + 1, 16, plot.h - 2, col);
      ctx.globalAlpha = 1;
      vline(ctx, Math.round(gx), plot.y + 1, plot.h - 2, withAlpha(col, 0.9));
      // gate handles
      px(ctx, Math.round(gx) - 4, plot.y, 8, 2, col);
      px(ctx, Math.round(gx) - 4, plot.y + plot.h - 2, 8, 2, col);
      font.draw(ctx, '|', Math.round(gx), plot.y - 8, { color: withAlpha(col, 0.6), align: 'center' });
    }

    // locks
    this.locks.forEach((l, idx) => {
      const x = Math.round(X(l));
      const flash = idx === this.locks.length - 1 ? this.lockFlash : 0;
      vline(ctx, x, plot.y + 2, plot.h - 4, withAlpha(C.amber, 0.75));
      px(ctx, x - 1, plot.y + 8, 3, 3, flash > 0.1 ? C.white : C.amber);
      px(ctx, x - 1, plot.y + plot.h - 11, 3, 3, C.amber);
      font.draw(ctx, String(idx + 1), x, plot.y - 9, { color: C.amberLite, align: 'center' });
      if (this.solved) {
        px(ctx, x, plot.y + 2, 1, plot.h - 4, withAlpha(C.cyanBright, 0.4 * Math.sin(this.solveT * 9 + idx)));
      }
    });

    // gaps
    for (let i = 0; i + 1 < this.locks.length; i++) {
      const xa = X(this.locks[i]);
      const xb = X(this.locks[i + 1]);
      const y = plot.y + plot.h + 6;
      hline(ctx, Math.round(xa), y, Math.round(xb - xa), withAlpha(C.amber, 0.5));
      px(ctx, Math.round(xa), y - 1, 1, 3, withAlpha(C.amber, 0.7));
      px(ctx, Math.round(xb), y - 1, 1, 3, withAlpha(C.amber, 0.7));
      const gap = this.locks[i + 1] - this.locks[i];
      font.draw(ctx, `Δ ${Math.round(gap)}`, Math.round((xa + xb) / 2), y - 6, { color: C.amberLite, align: 'center' });
    }

    // readouts
    const coh = this.coherence();
    font.draw(ctx, 'GATE', 22, 148, { color: C.steelLite });
    font.draw(ctx, `${(this.gate / 60).toFixed(2)}s`, 22, 157, { color: C.bone });
    font.draw(ctx, 'COHERENCE', 76, 148, { color: C.steelLite });
    this.meter(ctx, 76, 158, 76, coh, coh > 0.46 ? C.amber : C.teal);
    font.draw(ctx, 'LOCKS', 172, 148, { color: C.steelLite });
    font.draw(ctx, `${this.locks.length} / ${this.targetLocks}`, 172, 157, { color: this.locks.length ? C.amberLite : C.mist });

    font.draw(ctx, 'PERIOD', 222, 148, { color: C.steelLite });
    const period = this.locks.length >= 2 ? Math.round((this.locks[this.locks.length - 1] - this.locks[0]) / (this.locks.length - 1)) : null;
    font.draw(ctx, period ? `${period} SAMPLES` : '—', 222, 157, { color: period ? C.cyanBright : C.slate2 });
    font.draw(ctx, this.filter ? 'FILTER: ON' : 'FILTER: OFF', 302, 148, { color: this.filter ? C.cyan : C.steelLite });

    // guidance line
    const hint = this.solved
      ? 'THE PULSE REPEATS. SOMETHING SENT THIS ON PURPOSE.'
      : this.locks.length === 0
        ? 'ALIGN THE GATE WITH A BURST, THEN PRESS E TO LOCK IT.'
        : 'LOCK TWO MORE PEAKS WITH THE SAME SPACING.';
    font.draw(ctx, hint, 192, 166, { color: this.solved ? C.greenLite : C.mist, align: 'center' });
  }
}
// END
