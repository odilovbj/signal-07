// Finale: the core asks for an answer. Two endings, an animated resolution and
// a credits roll. Reached only when all three signal fragments are restored.
import { C, withAlpha, mix } from '../../art/palette.js';
import { px, hline, vline, circleRing, radialLight, dashedHLine } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import { Menu } from '../menu.js';
import { mulberry32 } from '../../core/rng.js';

export class EndingScene {
  constructor(app, opts = {}) {
    this.app = app;
    this.time = 0;
    this.phase = 'choice';
    this.choice = 0;
    this.ending = null;
    this.t = 0;
    this.onChoose = opts.onChoose || null;
    this.rand = mulberry32(0x1707);
    this.particles = [];
    for (let i = 0; i < 40; i++) {
      this.particles.push({
        x: this.rand() * 384,
        y: 120 + this.rand() * 96,
        sp: 6 + this.rand() * 18,
        a: 0.1 + this.rand() * 0.4,
        drift: (this.rand() - 0.5) * 10,
      });
    }
    this.scroll = 0;
    this.creditsDone = false;
    this.stars = [];
    for (let i = 0; i < 50; i++) this.stars.push({ x: this.rand() * 384, y: this.rand() * 120, a: this.rand() * 0.4 });
  }

  enter() {
    this.app.audio.setAmbience?.('core');
  }

  update(dt, app, blocked) {
    this.time += dt;
    this.t += dt;
    if (blocked) return;
    if (this.phase === 'choice') {
      if (app.input.wasPressed('left') || app.input.wasPressed('up')) {
        this.choice = 0;
        app.audio.sfx('ui_move');
      }
      if (app.input.wasPressed('right') || app.input.wasPressed('down')) {
        this.choice = 1;
        app.audio.sfx('ui_move');
      }
      if (app.input.wasPressed('confirm') || app.input.wasPressed('interact') || app.input.wasPressed('advance')) {
        this.ending = this.choice === 0 ? 'restore' : 'silence';
        app.audio.sfx(this.ending === 'restore' ? 'ending' : 'locked');
        this.onChoose?.(this.ending);
        this.phase = 'outcome';
        this.t = 0;
      }
      return;
    }
    if (this.phase === 'outcome') {
      if (app.input.wasPressed('confirm') || app.input.wasPressed('interact') || app.input.wasPressed('advance') || this.t > 12) {
        this.phase = 'credits';
        this.t = 0;
        this.scroll = 0;
        app.audio.setTheme?.('ending');
      }
      return;
    }
    if (this.phase === 'credits') {
      this.scroll += dt * 16;
      if (this.scroll > 420) this.creditsDone = true;
      const canLeave = this.t > 2.5 || this.creditsDone || this.scroll > 300;
      if (canLeave && (app.input.wasPressed('confirm') || app.input.wasPressed('interact') || app.input.wasPressed('advance'))) {
        app.quitToTitle();
      }
    }
  }
  draw(ctx, app) {
    this._drawCore(ctx);
    if (this.phase === 'choice') this._drawChoice(ctx);
    else if (this.phase === 'outcome') this._drawOutcome(ctx);
    else this._drawCredits(ctx, app);
    this._drawParticles(ctx);
  }

  _drawCore(ctx) {
    const t = this.time;
    const cx = 192;
    px(ctx, 0, 0, 384, 216, C.ink);
    for (let i = 0; i < 10; i++) px(ctx, 0, 130 + i * 9, 384, 9, mix(C.deep, C.ink, i / 9));
    const glow = this.ending === 'silence' ? 0.18 : 0.45 + Math.sin(t * 1.1) * 0.12;
    const g = ctx.createLinearGradient(0, 40, 0, 200);
    g.addColorStop(0, withAlpha(C.cyan, glow * 0.18));
    g.addColorStop(0.6, withAlpha(C.cyan, glow * 0.1));
    g.addColorStop(1, withAlpha(C.cyan, 0));
    ctx.fillStyle = g;
    ctx.fillRect(cx - 40, 30, 80, 180);
    for (let i = 0; i < 5; i++) {
      const w = 6 + i * 9;
      px(ctx, cx - w / 2, 52 + i * 18, w, 92 - i * 10, withAlpha(i < 2 ? C.cyanBright : C.cyan, 0.05 + (4 - i) * 0.02));
    }
    px(ctx, cx - 1, 48, 2, 96, withAlpha(C.white, 0.18 + glow * 0.2));
    for (let i = 0; i < 6; i++) {
      const ry = 58 + i * 16;
      const wob = Math.round(Math.sin(t * 0.7 + i) * 2);
      px(ctx, cx - 46 + wob, ry, 92 - wob * 2, 2, withAlpha(C.steel, 0.5));
      px(ctx, cx - 46 + wob, ry, 92 - wob * 2, 1, withAlpha(C.steelLite, 0.4));
      px(ctx, cx - 40, ry + 1, 80, 1, withAlpha(C.cyan, 0.18));
    }
    px(ctx, 0, 168, 384, 2, withAlpha(C.slate, 0.5));
    for (let i = 0; i < 24; i++) px(ctx, i * 16, 170, 15, 1, withAlpha(C.navy2, 0.8));
    for (const side of [-1, 1]) {
      const x = cx + side * 70;
      px(ctx, x - 8, 60, 16, 110, C.deep);
      px(ctx, x - 8, 60, 1, 110, withAlpha(C.steel, 0.35));
      for (let i = 0; i < 5; i++) px(ctx, x - 4, 74 + i * 18, 8, 2, withAlpha(C.teal, 0.25 + 0.1 * Math.sin(t * 2 + i)));
    }
    radialLight(ctx, cx, 100, 150, C.cyan, this.ending === 'silence' ? 0.05 : 0.1);
  }

  _drawChoice(ctx) {
    const t = this.time;
    px(ctx, 0, 0, 384, 216, withAlpha(C.ink, 0.55));
    px(ctx, 0, 0, 384, 26, C.ink);
    px(ctx, 0, 190, 384, 26, C.ink);
    hline(ctx, 0, 26, 384, withAlpha(C.amber, 0.4));
    hline(ctx, 0, 189, 384, withAlpha(C.amber, 0.4));
    font.draw(ctx, 'THE LUMEN CORE · SUBSURFACE', 192, 34, { color: C.amber, align: 'center' });
    font.draw(ctx, 'It is waiting for an answer.', 192, 46, { color: C.mist, align: 'center' });
    font.draw(ctx, 'This decision is final. It will be recorded.', 192, 56, { color: C.slate2, align: 'center' });

    const options = [
      { title: 'ANSWER THE CORE', desc: 'Open the relay. Reply in kind.', color: C.cyan },
      { title: 'KEEP THE SILENCE', desc: 'Seal the core. Leave the record.', color: C.amber },
    ];
    options.forEach((opt, i) => {
      const sel = i === this.choice;
      const w = 150;
      const h = 44;
      const x = 42 + i * 158;
      const y = 96 + (sel ? -2 : 0);
      px(ctx, x, y, w, h, sel ? withAlpha(C.navy2, 0.98) : withAlpha(C.navy, 0.85));
      px(ctx, x, y, w, 2, sel ? opt.color : withAlpha(opt.color, 0.35));
      px(ctx, x, y, 2, h, sel ? opt.color : withAlpha(opt.color, 0.2));
      if (sel) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 5);
        px(ctx, x + 6, y + h - 6, Math.round((w - 12) * pulse), 1, withAlpha(opt.color, 0.7));
      }
      font.draw(ctx, opt.title, x + w / 2, y + 12, { color: sel ? C.bone : C.mist, align: 'center' });
      font.drawWrapped(ctx, opt.desc, x + w / 2, y + 24, w - 20, { color: C.steelLite, align: 'center', lineHeight: 9, maxLines: 2 });
    });
    font.draw(ctx, '← → SELECT     E DECIDE', 192, 168, { color: C.steelLite, align: 'center' });
  }

  _drawOutcome(ctx) {
    const restore = this.ending === 'restore';
    const appear = Math.min(1, this.t / 1.2);
    px(ctx, 0, 0, 384, 216, withAlpha(C.ink, 0.62 * appear));
    px(ctx, 0, 0, 384, 22, C.ink);
    px(ctx, 0, 194, 384, 22, C.ink);
    font.draw(ctx, restore ? 'SIGNAL RESTORED' : 'SILENCE KEPT', 192, 6, {
      color: restore ? C.cyan : C.amber,
      align: 'center',
    });
    const title = restore ? 'THE ANSWER' : 'THE QUIET';
    font.draw(ctx, title, 192, 30, { color: restore ? C.cyanBright : C.amberLite, align: 'center', scale: 2 });
    hline(ctx, 140, 50, 104, withAlpha(restore ? C.cyan : C.amber, 0.5));

    const lines = restore
      ? [
          'You place your hand on the core and answer in the only language it understands: a rhythm. Three beats, held, then returned.',
          'The station answers at once. Every light on every deck comes up, and eleven voices speak together — not words, but a pattern Kade recognises as a greeting.',
          'By morning the Lumen Network is transmitting again. Your report is short. Somewhere in the silence, something was trying to communicate. It still is.',
        ]
      : [
          'You do not answer. You close the interface, and the core settles to a steady ember.',
          'The station keeps its silence. PIP logs the decision without comment. Outside, the rain keeps falling on the antennae.',
          'You leave Station 07 as you found it: intact, unread, and waiting. Not every question wants an answer. But you will come back.',
        ];
    let y = 66;
    lines.forEach((line, i) => {
      const chars = Math.max(0, Math.min(line.length, (this.t - 0.6 - i * 1.4) * 55));
      if (chars > 0) {
        const wrapped = font.wrap(line, 300, 1, 1).slice(0, 4);
        let remaining = chars;
        wrapped.forEach((part, j) => {
          if (remaining <= 0) return;
          const visible = remaining >= part.length ? part : part.slice(0, remaining);
          font.draw(ctx, visible, 192, y + j * 10, { color: C.bone, align: 'center' });
          remaining -= part.length + 1;
        });
      }
      y += 40;
    });
    if (this.t > 5.2) {
      const blink = Math.sin(this.t * 4) > -0.4;
      if (blink) font.draw(ctx, 'E · CLOSE THE RECORD', 192, 200, { color: C.amber, align: 'center' });
    }
  }

  _drawCredits(ctx, app) {
    px(ctx, 0, 0, 384, 216, C.ink);
    for (const s of this.stars) {
      px(ctx, Math.floor(s.x), Math.floor(s.y), 1, 1, withAlpha(C.bone, s.a * (0.6 + 0.4 * Math.sin(this.time + s.x))));
    }
    radialLight(ctx, 192, 60, 170, C.teal, 0.05);
    const entries = [
      ['SIGNAL 07', 'THE LUMEN MYSTERY', 'title'],
      ['', '', 'gap'],
      ['A PIXEL MYSTERY IN FIVE ACTS', '', 'head'],
      ['', '', 'gap'],
      ['GAME DIRECTION', 'The Signal 07 Team'],
      ['DESIGN & SYSTEMS', 'Investigation · signal restoration'],
      ['NARRATIVE', 'The Silence, PIP, and the crew of 07'],
      ['PIXEL ART', 'Drawn procedurally at runtime'],
      ['ANIMATION', 'Sprite composition + environmental loops'],
      ['AUDIO', 'WebAudio synthesis · original score'],
      ['ENGINEERING', 'Vanilla ES modules on Canvas'],
      ['QA', 'Automated playthrough + manual passes'],
      ['', '', 'gap'],
      ['THANK YOU FOR LISTENING', '', 'head'],
      ['', '', 'gap'],
      ['SOMEWHERE IN THE SILENCE,', '', 'head'],
      ['SOMETHING IS TRYING TO COMMUNICATE.', '', 'head'],
      ['', '', 'gap'],
      ['SIGNAL 07 · THE LUMEN MYSTERY', '', 'head'],
    ];
    let y = 150 - this.scroll;
    for (const [a, b, kind] of entries) {
      if (kind === 'title') {
        font.draw(ctx, a, 192, y, { color: C.bone, align: 'center', scale: 2 });
        font.draw(ctx, b, 192, y + 22, { color: C.amber, align: 'center' });
        y += 42;
        continue;
      }
      if (kind === 'head') {
        font.draw(ctx, a, 192, y, { color: C.cyan, align: 'center' });
        y += 13;
        continue;
      }
      if (kind === 'gap') {
        y += 8;
        continue;
      }
      font.draw(ctx, a, 150, y, { color: C.steelLite, align: 'right' });
      if (b) font.draw(ctx, b, 168, y, { color: C.mist });
      y += 13;
    }
    px(ctx, 0, 0, 384, 14, C.ink);
    px(ctx, 0, 202, 384, 14, C.ink);
    font.draw(ctx, 'CREDITS', 192, 4, { color: C.slate2, align: 'center' });
    if (this.scroll > 300) {
      const blink = Math.sin(this.time * 4) > -0.4;
      if (blink) font.draw(ctx, 'E · RETURN TO TITLE', 192, 206, { color: C.amber, align: 'center' });
    }
  }

  _drawParticles(ctx) {
    for (const p of this.particles) {
      const y = (((p.y - this.time * p.sp) % 210) + 210) % 210;
      const x = p.x + Math.sin(this.time * 0.4 + p.sp) * p.drift;
      px(ctx, Math.round(x), Math.round(y), 1, 1, withAlpha(this.ending === 'silence' ? C.amber : C.cyanBright, p.a * 0.4));
    }
  }
}
// END
