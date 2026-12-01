// In-world dialogue: typewriter reveal, PIP portrait, optional choices.
// Pauses gameplay input while open and never blocks on external services.
import { font } from '../art/font.js';
import { C, withAlpha } from '../art/palette.js';
import { px, hline } from '../art/pixel.js';
import { TEXT_SPEED_CPS } from '../core/settings.js';
import { isPipSpeaker } from '../core/speech.js';

const BOX_H = 62;

export class Dialogue {
  constructor() {
    this.open = false;
    this.voice = null;
    this.pages = [];
    this.index = 0;
    this.chars = 0;
    this.done = false;
    this.choice = 0;
    this.onClose = null;
    this.speaker = '';
    this.blipTimer = 0;
    this.mood = 'talk';
    this.title = null;
    this.accent = C.cyan;
    this.portrait = 'pip';
    this.choices = null;
    this.voiceStep = 0;
    if (this.voice && isPipSpeaker(this.speaker)) {
      this.voice.speak(page.text || '', this.mood);
    }
  }

  start(pages, opts = {}) {
    this.pages = (Array.isArray(pages) ? pages : [pages]).map((p) =>
      typeof p === 'string' ? { text: p } : p
    );
    this.index = 0;
    this.chars = 0;
    this.done = false;
    this.open = true;
    this.choice = 0;
    this.onClose = opts.onClose || null;
    this.speaker = opts.speaker || 'PIP';
    this.portrait = opts.portrait || 'pip';
    this.accent = opts.accent || C.cyan;
    this.title = opts.title || null;
    this.mood = this.pages[0]?.mood || 'talk';
    this.choices = null;
    this._enterPage();
  }

  _enterPage() {
    const page = this.pages[this.index];
    if (!page) {
      this.close();
      return;
    }
    this.chars = 0;
    this.done = false;
    this.choices = page.choices || null;
    this.choice = 0;
    this.mood = page.mood || 'talk';
    this.speaker = page.speaker || this.speaker;
    this.portrait = page.portrait || this.portrait;
    this.voiceStep = 0;
  }

  close() {
    this.voice?.stop();
    this.open = false;
    const cb = this.onClose;
    this.onClose = null;
    cb?.();
  }

  update(dt, input, audio, settings) {
    if (!this.open) return;
    const page = this.pages[this.index];
    if (!page) {
      this.close();
      return;
    }
    const speed = TEXT_SPEED_CPS[settings?.textSpeed] || TEXT_SPEED_CPS.normal;
    const text = page.text || '';
    if (!this.done) {
      this.chars += speed * dt;
      if (this.chars >= text.length) {
        this.chars = text.length;
        this.done = true;
        if (this.choices) this.choice = 0;
      } else {
        this.blipTimer -= dt;
        if (this.blipTimer <= 0) {
          this.blipTimer = 0.055;
          if (isPipSpeaker(this.speaker)) {
            if (!this.voice?.enabled && audio?.pipVoice) {
              audio.pipVoice(this.mood, { step: this.voiceStep++, volume: 0.72 });
            }
          } else {
            audio?.sfx('type', { volume: 0.5 });
          }
        }
      }
    }
    const advance = input.wasPressed('interact') || input.wasPressed('advance') || input.wasPressed('confirm');
    if (this.choices && this.done) {
      if (input.wasPressed('up')) {
        this.choice = (this.choice + this.choices.length - 1) % this.choices.length;
        audio?.sfx('ui_move');
      }
      if (input.wasPressed('down')) {
        this.choice = (this.choice + 1) % this.choices.length;
        audio?.sfx('ui_move');
      }
      if (advance) {
        const chosen = this.choices[this.choice];
        audio?.sfx('ui_confirm');
        this.choices = null;
        if (chosen?.action) {
          this.open = false;
          this.onClose = null;
          chosen.action();
        } else {
          this._next();
        }
      }
      return;
    }
    if (advance) {
      if (!this.done) {
        this.chars = text.length;
        this.done = true;
      } else {
        audio?.sfx('ui_move', { volume: 0.5 });
        this._next();
      }
    }
  }

  _next() {
    this.index += 1;
    if (this.index >= this.pages.length) this.close();
    else this._enterPage();
  }
  draw(ctx, app) {
    if (!this.open) return;
    const W = 384;
    const H = 216;
    const x = 14;
    const y = H - BOX_H - 10;
    const w = W - 28;
    const h = BOX_H;
    const page = this.pages[this.index] || {};

    px(ctx, x + 2, y + 3, w, h, withAlpha(C.ink, 0.6));
    px(ctx, x, y, w, h, C.ink);
    px(ctx, x + 1, y + 1, w - 2, h - 2, C.slate);
    px(ctx, x + 2, y + 2, w - 4, h - 4, withAlpha(C.navy, 0.98));
    hline(ctx, x + 3, y + 2, w - 6, this.accent);
    hline(ctx, x + 3, y + h - 3, w - 6, withAlpha(this.accent, 0.25));
    px(ctx, x, y, 2, 2, C.ink);
    px(ctx, x + w - 2, y, 2, 2, C.ink);
    px(ctx, x, y + h - 2, 2, 2, C.ink);
    px(ctx, x + w - 2, y + h - 2, 2, 2, C.ink);
    px(ctx, x + 3, y + 3, 6, 1, C.amber);
    px(ctx, x + 3, y + 3, 1, 4, C.amber);
    px(ctx, x + w - 9, y + h - 4, 6, 1, C.amber);
    px(ctx, x + w - 4, y + h - 7, 1, 4, C.amber);

    const px0 = x + 8;
    const py0 = y + 8;
    px(ctx, px0, py0, 42, h - 16, C.ink);
    px(ctx, px0 + 1, py0 + 1, 40, h - 18, C.deep);
    if (this.portrait === 'pip' && app?.pip) {
      app.pip.setMood(this.mood);
      app.pip.drawPortrait(ctx, px0 + 21, py0 + 30, 2);
    } else {
      px(ctx, px0 + 10, py0 + 14, 22, 22, C.ink);
      px(ctx, px0 + 11, py0 + 15, 20, 20, C.slate);
      px(ctx, px0 + 14, py0 + 18, 14, 6, C.amber);
      px(ctx, px0 + 16, py0 + 24, 10, 8, C.skin);
      px(ctx, px0 + 18, py0 + 27, 1, 1, C.ink);
      px(ctx, px0 + 22, py0 + 27, 1, 1, C.ink);
    }

    const nameX = px0 + 48;
    const nameW = font.measure(this.speaker) + 12;
    px(ctx, nameX - 2, y + 5, nameW, 10, withAlpha(this.accent, 0.18));
    font.draw(ctx, this.speaker, nameX + 3, y + 7, { color: this.accent });
    if (this.title) font.draw(ctx, this.title, x + w - 10, y + 7, { color: C.steelLite, align: 'right' });

    const raw = page.text || '';
    const lines = font.wrap(raw, w - 70, 1, 1).slice(0, 4);
    const contrast = !!app?.app?.settings?.highContrast;
    let remaining = Math.floor(this.chars);
    lines.forEach((line, i) => {
      if (remaining <= 0) return;
      const visible = remaining >= line.length ? line : line.slice(0, remaining);
      font.draw(ctx, visible, nameX, y + 21 + i * 10, { color: contrast ? C.white : C.bone });
      remaining -= line.length + 1;
    });

    const bob = Math.sin((app?.time || 0) * 6) > 0 ? 0 : 1;
    if (this.done && !this.choices) {
      font.draw(ctx, '▼', x + w - 14, y + h - 12 + bob, { color: C.amber });
      font.draw(ctx, 'E', x + w - 26, y + h - 12, { color: C.steelLite });
    }

    if (this.choices && this.done) {
      const cw = 150;
      const chH = this.choices.length * 10 + 6;
      const cx = x + w - cw - 8;
      const cy = y - chH - 4;
      px(ctx, cx, cy, cw, chH, C.ink);
      px(ctx, cx + 1, cy + 1, cw - 2, chH - 2, withAlpha(C.navy, 0.98));
      hline(ctx, cx + 2, cy + 1, cw - 4, withAlpha(this.accent, 0.6));
      this.choices.forEach((c, i) => {
        const sel = i === this.choice;
        if (sel) px(ctx, cx + 3, cy + 4 + i * 10, cw - 6, 9, withAlpha(C.amber, 0.14));
        font.draw(ctx, `${sel ? '▶ ' : '  '}${c.label}`, cx + 6, cy + 5 + i * 10, {
          color: sel ? C.amberLite : C.mist,
        });
      });
    }
  }
}
// END
