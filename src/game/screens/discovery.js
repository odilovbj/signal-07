// Discovery / briefing sequences. These are the game's cinematic beats: a
// single card, animated signal rings, a typed title and a body that resolves
// over time. Used for assignments, evidence and mission transitions.
import { font } from '../../art/font.js';
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, vline, dashedHLine, circleRing, dither } from '../../art/pixel.js';

export class Discovery {
  constructor(opts = {}) {
    this.kind = opts.kind || 'evidence';
    this.title = opts.title || 'DISCOVERY';
    this.subtitle = opts.subtitle || '';
    this.body = opts.body || '';
    this.tag = opts.tag || '';
    this.accent = opts.accent || (this.kind === 'brief' ? C.teal : C.amber);
    this.onClose = opts.onClose || null;
    this.t = 0;
    this.chars = 0;
    this.closed = false;
    this.autoClose = opts.autoClose || 0;
    this.pages = opts.pages || null;
    this.page = 0;
    this.audio = opts.audio || null;
    this.soundPlayed = false;
  }

  update(dt, input) {
    this.t += dt;
    if (this.t < 0.7) return;
    const text = this.pages ? this.pages[this.page]?.body || '' : this.body;
    if (this.chars < text.length) this.chars += dt * 95;
    const ready = this.chars >= text.length;
    const advance = input.wasPressed('interact') || input.wasPressed('advance') || input.wasPressed('confirm');
    if (this.autoClose && this.t > this.autoClose) this._finish();
    if (advance) {
      if (!ready) this.chars = text.length;
      else if (this.pages && this.page < this.pages.length - 1) {
        this.page += 1;
        this.chars = 0;
      } else this._finish();
    }
  }

  _finish() {
    if (this.closed) return;
    this.closed = true;
    this.audio?.sfx('ui_confirm');
    this.onClose?.();
  }

  draw(ctx, app) {
    const t = this.t;
    const appear = Math.min(1, t / 0.45);
    px(ctx, 0, 0, 384, 216, withAlpha(C.ink, 0.94 * appear));
    this._drawBackdrop(ctx, t);

    const cx = 192;
    const page = this.pages ? this.pages[this.page] : null;
    const title = page?.title || this.title;
    const subtitle = page?.subtitle || this.subtitle;
    const body = page?.body || this.body;

    // signal rings behind the card
    if (!app?.settings?.reducedMotion) {
      for (let i = 0; i < 4; i++) {
        const p = ((t * 0.35 + i * 0.25) % 1);
        const r = 8 + p * 62;
        circleRing(ctx, cx, 44, Math.round(r), withAlpha(this.accent, 0.2 * (1 - p)));
      }
    }

    const cardW = 316;
    const cardX = cx - cardW / 2;
    const cardY = 62;
    const cardH = 114;
    const slide = Math.round((1 - appear) * 10);
    const y = cardY + slide;

    // tag header
    const label =
      this.kind === 'brief'
        ? 'FIELD ASSIGNMENT'
        : this.kind === 'ending'
          ? 'FINAL RECORD'
          : this.kind === 'investigation'
            ? 'INVESTIGATION COMPLETE'
            : 'EVIDENCE LOGGED';

    px(ctx, cardX, y, cardW, 14, withAlpha(C.ink, 0.9));
    px(ctx, cardX, y, 3, 14, this.accent);
    font.draw(ctx, label, cardX + 8, y + 4, { color: this.accent });
    if (this.tag) font.draw(ctx, this.tag, cardX + cardW - 8, y + 4, { color: C.steelLite, align: 'right' });
    // card
    px(ctx, cardX, y + 14, cardW, cardH, C.ink);
    px(ctx, cardX + 1, y + 15, cardW - 2, cardH - 2, withAlpha(C.navy, 0.97));
    hline(ctx, cardX + 1, y + 15, cardW - 2, withAlpha(this.accent, 0.5));
    // perforation
    for (let i = 0; i < cardW - 8; i += 6) px(ctx, cardX + 4 + i, y + 21, 3, 1, withAlpha(C.slate, 0.5));
    // corner brackets
    for (const [bx, by, dx, dy] of [[cardX + 2, y + 16, 1, 1], [cardX + cardW - 3, y + 16, -1, 1], [cardX + 2, y + cardH + 11, 1, -1], [cardX + cardW - 3, y + cardH + 11, -1, -1]]) {
      px(ctx, dx > 0 ? bx : bx - 5, by, 6, 1, this.accent);
      px(ctx, bx, dy > 0 ? by : by - 5, 1, 6, this.accent);
    }
    // left signal glyph
    const gx = cardX + 16;
    const gy = y + 40;
    px(ctx, gx, gy, 34, 34, C.ink);
    px(ctx, gx + 1, gy + 1, 32, 32, withAlpha(C.deep, 0.9));
    const glyphT = t * 1.6;
    for (let i = 0; i < 30; i++) {
      const v = Math.sin(i * 0.35 + glyphT) * Math.cos(i * 0.12 - glyphT * 0.5);
      px(ctx, gx + 3 + i, gy + 17 - Math.round(v * 11), 1, 1, withAlpha(this.accent, 0.7));
    }
    px(ctx, gx + 17, gy + 2, 1, 30, withAlpha(this.accent, 0.18));

    // titles
    const tx = cardX + 60;
    font.draw(ctx, title, tx, y + 34, { color: C.bone, scale: 1 });
    if (subtitle) font.draw(ctx, subtitle, tx, y + 46, { color: C.steelLite });

    // body
    const lines = font.wrap(body, cardW - 76, 1, 1).slice(0, 6);
    let remaining = Math.floor(this.chars);
    lines.forEach((line, i) => {
      if (remaining <= 0) return;
      const visible = remaining >= line.length ? line : line.slice(0, remaining);
      font.draw(ctx, visible, tx, y + 62 + i * 10, { color: C.mist });
      remaining -= line.length + 1;
    });

    // footer prompt
    const ready = this.chars >= body.length;
    if (ready && t > 0.9) {
      const blink = Math.sin(t * 5) > -0.2;
      const msg = this.pages && this.page < this.pages.length - 1 ? 'E · CONTINUE' : this.kind === 'ending' ? 'E · CLOSE RECORD' : 'E · LOG AND CONTINUE';
      if (blink) font.draw(ctx, msg, cx, 190, { color: C.amber, align: 'center' });
    }
    if (this.pages && this.pages.length > 1) {
      for (let i = 0; i < this.pages.length; i++) {
        px(ctx, cx - this.pages.length * 4 + i * 8, 200, 4, 2, i === this.page ? this.accent : C.slate);
      }
    }
    // bottom telemetry
    font.draw(ctx, 'STATION 07 · UPLINK STABLE', 16, 204, { color: C.slate2 });
    font.draw(ctx, app?.version ? `SIGNAL 07 v${app.version}` : '', 368, 204, { color: C.slate2, align: 'right' });
  }

  _drawBackdrop(ctx, t) {
    ctx.fillStyle = withAlpha(C.tealDeep, 0.22);
    for (let x = 0; x < 384; x += 16) ctx.fillRect(x, 0, 1, 216);
    for (let y = 0; y < 216; y += 16) ctx.fillRect(0, y, 384, 1);
    const sweep = (t * 40) % 240;
    ctx.fillStyle = withAlpha(C.cyan, 0.05);
    ctx.fillRect(sweep - 20, 0, 20, 216);
  }
}
// END
