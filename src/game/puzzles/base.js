// Shared chrome for in-world analysis terminals. Each puzzle owns its own
// interaction; this base handles the frame, titles, hint line, solve flash and
// the transition out.
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, vline, dashedHLine } from '../../art/pixel.js';
import { font } from '../../art/font.js';

export class PuzzleBase {
  constructor(app, opts = {}) {
    this.app = app;
    this.settings = app.settings;
    this.time = 0;
    this.solved = false;
    this.solveT = 0;
    this.onFinish = null;
    this.title = opts.title || 'ANALYSIS TERMINAL';
    this.subtitle = opts.subtitle || '';
    this.station = opts.station || 'STATION 07';
    this.hintText = opts.hintText || '';
    this.hintText2 = opts.hintText2 || this.hintText;
    this.hintText3 = opts.hintText3 || this.hintText2;
    this.hintStage = 0;
    this.hintT = 0;
    this.done = false;
    this.flash = 0;
    this.message = opts.message || '';
    this.messageT = 0;
    this.help = opts.help || '';
  }

  say(text, color = C.amberLite, time = 2.4) {
    this.message = text;
    this.messageColor = color;
    this.messageT = time;
  }

  showHint() {
    this.hintStage = Math.min(3, (this.hintStage || 0) + 1);
    this.hintT = 7;
    this.app.audio.sfx('hint');
  }

  finish(onFinish) {
    this.solved = true;
    this.solveT = 0;
    if (onFinish) this.onFinish = onFinish;
    this.app.audio.sfx('solve');
  }

  baseUpdate(dt) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt * 2);
    if (this.hintT > 0) this.hintT -= dt;
    if (this.messageT > 0) this.messageT -= dt;
    if (this.solved) {
      this.solveT += dt;
      if (this.solveT > 1.5 && !this.done) {
        this.done = true;
        this.onFinish?.();
      }
    }
  }

  drawFrame(ctx, opts = {}) {
    px(ctx, 0, 0, 384, 216, withAlpha(C.ink, 0.94));
    // screen bezel
    px(ctx, 6, 5, 372, 206, C.ink);
    px(ctx, 7, 6, 370, 204, C.slate);
    px(ctx, 8, 7, 368, 202, withAlpha(C.deep, 0.97));
    hline(ctx, 9, 7, 366, C.teal);
    hline(ctx, 9, 208, 366, withAlpha(C.teal, 0.3));
    // corner brackets
    for (const [x, y, dx, dy] of [[9, 7, 1, 1], [374, 7, -1, 1], [9, 208, 1, -1], [374, 208, -1, -1]]) {
      px(ctx, dx > 0 ? x : x - 8, y, 9, 1, C.amber);
      px(ctx, x, dy > 0 ? y : y - 8, 1, 9, C.amber);
    }
    // scanlines
    ctx.fillStyle = withAlpha(C.ink, 0.18);
    for (let y = 9; y < 208; y += 3) ctx.fillRect(10, y, 364, 1);
    // header
    px(ctx, 12, 10, 360, 18, withAlpha(C.navy, 0.85));
    hline(ctx, 12, 27, 360, withAlpha(C.teal, 0.5));
    font.draw(ctx, this.title, 18, 14, { color: C.cyanBright, scale: 1 });
    font.draw(ctx, this.station, 360, 12, { color: C.steelLite, align: 'right' });
    if (this.hintT <= 0) {
      font.draw(ctx, this.subtitle, 18, 32, { color: C.mist });
      font.draw(ctx, '[H] ASK PIP', 360, 32, { color: C.tealLite, align: 'right' });
    }

    // live indicator
    const blink = 0.55 + 0.45 * Math.sin(this.time * 4);
    px(ctx, 368, 20, 2, 2, withAlpha(C.rose, blink));
    px(ctx, 364, 20, 2, 2, withAlpha(C.amber, blink * 0.7));
    // footer
    hline(ctx, 12, 188, 360, withAlpha(C.teal, 0.4));
    font.draw(ctx, this.help || '[← →] MOVE   [SPACE] ACTION   [E] CONFIRM', 18, 194, {
      color: C.steelLite,
    });
    px(ctx, 350, 192, 16, 8, C.ink);
    px(ctx, 351, 193, 14, 6, withAlpha(C.slate, 0.7));
    font.draw(ctx, 'ESC', 358, 193, { color: C.mist, align: 'center' });
    // message line
    if (this.messageT > 0 || this.solved) {
      const msg = this.solved
        ? opts.solvedText || 'PATTERN LOCKED · RECONSTRUCTION COMPLETE'
        : this.message;
      const color = this.solved ? C.greenLite : this.messageColor || C.amberLite;
      font.draw(ctx, msg, 192, 180, { color, align: 'center' });
    }
    // solve sweep
    if (this.solved) {
      const p = Math.min(1, this.solveT / 1.2);
      const y = Math.round(30 + p * 150);
      hline(ctx, 10, y, 364, withAlpha(C.cyanBright, 0.5));
      ctx.globalAlpha = 0.12 * (1 - p);
      px(ctx, 10, 30, 364, 158, C.cyan);
      ctx.globalAlpha = 1;
    }
  }

  drawHint(ctx) {
    if (this.hintT <= 0) return;
    const level = Math.max(1, this.hintStage);
    const text = level >= 3 ? this.hintText3 : level === 2 ? this.hintText2 : this.hintText;
    const alpha = Math.min(1, this.hintT) * Math.min(1, (7 - this.hintT) * 3);
    ctx.globalAlpha = Math.max(0.25, alpha);
    px(ctx, 12, 30, 360, 44, withAlpha(C.ink, 0.98));
    px(ctx, 12, 30, 3, 44, C.amber);
    px(ctx, 12, 30, 360, 1, withAlpha(C.amber, 0.6));
    px(ctx, 12, 73, 360, 1, withAlpha(C.teal, 0.35));
    font.draw(ctx, `PIP · HINT ${level}/3`, 20, 34, { color: C.amber });
    font.drawWrapped(ctx, text, 20, 45, 342, { color: C.bone, lineHeight: 9, maxLines: 2 });
    ctx.globalAlpha = 1;
  }

  // helpers for plots
  plotFrame(ctx, x, y, w, h, opts = {}) {
    px(ctx, x, y, w, h, C.ink);
    px(ctx, x + 1, y + 1, w - 2, h - 2, withAlpha(C.deep, 0.9));
    ctx.strokeStyle = withAlpha(C.teal, opts.grid ?? 0.14);
    ctx.lineWidth = 1;
    for (let gx = x + 6; gx < x + w - 2; gx += 12) {
      ctx.beginPath();
      ctx.moveTo(gx + 0.5, y + 1);
      ctx.lineTo(gx + 0.5, y + h - 1);
      ctx.stroke();
    }
    for (let gy = y + 6; gy < y + h - 2; gy += 12) {
      ctx.beginPath();
      ctx.moveTo(x + 1, gy + 0.5);
      ctx.lineTo(x + w - 1, gy + 0.5);
      ctx.stroke();
    }
    hline(ctx, x, y + Math.floor(h / 2), w, withAlpha(C.teal, 0.25));
    dashedHLine(ctx, x, y, w, withAlpha(C.steel, 0.5), 2, 2);
    px(ctx, x, y, w, 1, C.slate);
    px(ctx, x, y, 1, h, C.slate);
    px(ctx, x, y + h - 1, w, 1, C.ink);
  }

  meter(ctx, x, y, w, value, color = C.cyan, label = '') {
    px(ctx, x, y, w, 4, C.ink);
    px(ctx, x + 1, y + 1, w - 2, 2, C.slate);
    const fw = Math.round((w - 2) * Math.max(0, Math.min(1, value)));
    px(ctx, x + 1, y + 1, fw, 2, color);
    if (label) font.draw(ctx, label, x + w + 4, y - 1, { color: C.steelLite });
  }
}
// END
