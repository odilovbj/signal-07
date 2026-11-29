// Compact in-world HUD: mission chip, objective line, contextual prompts and
// toast notifications. Nothing here is a web panel; everything is drawn with
// the same pixel frame language as the station terminals.
import { font } from '../art/font.js';
import { C, withAlpha } from '../art/palette.js';
import { px, hline } from '../art/pixel.js';

export class Hud {
  constructor() {
    this.toasts = [];
    this.prompt = null;
    this.promptAlpha = 0;
    this.missionGlow = 0;
    this.objectiveChanged = 0;
  }

  toast(text, opts = {}) {
    this.toasts.push({ text, life: opts.life ?? 3.6, t: 0, accent: opts.accent || C.amber, icon: opts.icon || null });
    if (this.toasts.length > 2) this.toasts.shift();
  }

  flashObjective() {
    this.objectiveChanged = 1;
  }

  update(dt) {
    for (const t of this.toasts) t.t += dt;
    this.toasts = this.toasts.filter((t) => t.t < t.life);
    this.promptAlpha += ((this.prompt ? 1 : 0) - this.promptAlpha) * Math.min(1, dt * 14);
    if (this.objectiveChanged > 0) this.objectiveChanged = Math.max(0, this.objectiveChanged - dt * 0.7);
  }

  drawChip(ctx, mission, objective, opts = {}) {
    const label = mission.code || 'M1';
    const x = 8;
    const y = 7;
    const chipW = 34;
    const pulse = 0.55 + 0.45 * Math.sin((opts.time || 0) * 2);
    px(ctx, x, y, chipW, 11, C.ink);
    px(ctx, x + 1, y + 1, chipW - 2, 9, withAlpha(C.navy2, 0.96));
    px(ctx, x + 1, y + 1, 2, 9, withAlpha(C.amber, 0.85));
    font.draw(ctx, label, x + 5, y + 3, { color: C.amber });
    // objective block
    const ox = x + chipW + 4;
    const textW = Math.min(250, font.measure(objective) + 12);
    px(ctx, ox, y, textW, 11, withAlpha(C.ink, 0.6));
    px(ctx, ox, y, textW, 1, withAlpha(C.teal, 0.35));
    font.draw(ctx, objective, ox + 5, y + 3, { color: C.bone });
    px(ctx, ox + 5, y + 3, 1, 1, withAlpha(C.cyan, pulse));
    if (this.objectiveChanged > 0) {
      px(ctx, ox - 1, y, 2, 11, withAlpha(C.amber, this.objectiveChanged));
    }
  }

  drawPrompt(ctx, text, x, y, opts = {}) {
    if (!text) return;
    const w = font.measure(text) + 26;
    const h = 13;
    const bx = Math.round(x - w / 2);
    const by = Math.round(y - h);
    const a = this.promptAlpha;
    const contrast = !!opts.contrast;
    ctx.globalAlpha = a;
    px(ctx, bx + 1, by + 1, w, h, withAlpha(C.ink, 0.5));
    px(ctx, bx, by, w, h, C.ink);
    px(ctx, bx + 1, by + 1, w - 2, h - 2, withAlpha(contrast ? C.navy2 : C.navy, contrast ? 1 : 0.92));
    px(ctx, bx + 1, by + 1, w - 2, 1, contrast ? C.white : withAlpha(opts.accent || C.teal, 0.7));
    px(ctx, bx + 3, by + 3, 9, 7, contrast ? C.white : C.slate);
    px(ctx, bx + 4, by + 4, 7, 5, withAlpha(C.ink, 0.7));
    font.draw(ctx, 'E', bx + 5, by + 4, { color: contrast ? C.amberDark : C.amberLite });
    font.draw(ctx, text, bx + 15, by + 4, { color: contrast ? C.white : C.bone });
    ctx.globalAlpha = 1;
  }

  drawToasts(ctx) {
    let y = 184;
    for (const t of this.toasts) {
      const a = Math.min(1, t.t * 6) * Math.min(1, (t.life - t.t) * 2.2);
      if (a <= 0) continue;
      const w = Math.min(360, font.measure(t.text) + 18);
      const x = Math.round(192 - w / 2);
      ctx.globalAlpha = a;
      px(ctx, x, y, w, 12, C.ink);
      px(ctx, x + 1, y + 1, w - 2, 10, withAlpha(C.navy, 0.94));
      px(ctx, x + 1, y + 1, 2, 10, t.accent);
      font.draw(ctx, t.text, x + 7, y + 3, { color: C.bone, maxWidth: w - 12 });
      ctx.globalAlpha = 1;
      y -= 14;
    }
  }

  drawFooter(ctx, opts = {}) {
    const time = opts.time || 0;
    if (time > 90 && !opts.always) return;
    const text = '[TAB] JOURNAL   [ESC] PAUSE   [H] ASK PIP';

    const a = opts.always ? 0.9 : Math.max(0, Math.min(0.7, (90 - time) / 20));
    ctx.globalAlpha = a;
    font.draw(ctx, text, 376, 206, { color: C.steelLite, align: 'right' });
    ctx.globalAlpha = 1;
  }

  drawInteractHighlight(ctx, x, y, r = 10, accent = C.amber) {
    const t = performance.now() / 1000;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const px0 = Math.round(x + Math.cos(a) * r);
      const py0 = Math.round(y + Math.sin(a) * r * 0.6);
      const on = Math.sin(t * 3 + i) > -0.3;
      if (on) px(ctx, px0, py0, 1, 1, withAlpha(accent, 0.65));
    }
  }

  drawScanBracket(ctx, x, y, w, h, accent = C.amber) {
    const L = 4;
    px(ctx, x, y, L, 1, accent);
    px(ctx, x, y, 1, L, accent);
    px(ctx, x + w - L, y, L, 1, accent);
    px(ctx, x + w - 1, y, 1, L, accent);
    px(ctx, x, y + h - 1, L, 1, accent);
    px(ctx, x, y + h - L, 1, L, accent);
    px(ctx, x + w - L, y + h - 1, L, 1, accent);
    px(ctx, x + w - 1, y + h - L, 1, L, accent);
    hline(ctx, x + 2, y + h - 1, w - 4, withAlpha(accent, 0.18));
  }
}
