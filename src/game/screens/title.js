// Title screen: a rain-swept view of Station 07 with a live signal trace.
// Everything is animated: storm, beacon, pulse rings, drifting motes.
import { C, withAlpha, mix } from '../../art/palette.js';
import { px, hline, vline, circleRing, dashedHLine, radialLight } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import { Menu } from '../menu.js';
import { hasSave, loadSave } from '../../core/save.js';
import { mulberry32 } from '../../core/rng.js';
import { NetworkScene } from './network.js';
import { TransmissionScene } from './transmission.js';

export class TitleScene {
  constructor(app) {
    this.app = app;
    this.time = 0;
    this.cursor = true;
    this.rand = mulberry32(0x707041);
    this.rain = [];
    for (let i = 0; i < 90; i++) {
      this.rain.push({
        x: this.rand() * 420,
        y: this.rand() * 216,
        v: 60 + this.rand() * 90,
        len: 2 + this.rand() * 5,
        a: 0.06 + this.rand() * 0.16,
      });
    }
    this.stars = [];
    for (let i = 0; i < 40; i++) {
      this.stars.push({ x: this.rand() * 384, y: this.rand() * 90, a: this.rand() * 0.5 + 0.1, tw: this.rand() * 6 });
    }
    this.ripples = [];
    this.rippleTimer = 1.4;
    this.saveExists = hasSave();
    this.saveSummary = null;
    {
      const loaded = loadSave();
      if (loaded.error) {
        this.saveExists = false;
        this.loadWarning = 'SAVED RECORD DAMAGED — START A NEW INVESTIGATION';
      } else if (loaded.save) {
        const save = loaded.save;
        const f = save.flags || {};
        const stage = f.ending
          ? 'COMPLETE'
          : f.rhythm_restored
            ? 'M4 · THE SILENCE'
            : f.compare_restored
              ? 'M3 · THE MISSING RHYTHM'
              : f.pulse_restored
                ? 'M2 · BENEATH THE NOISE'
                : 'M1 · THE FIRST PULSE';
        const minutes = Math.floor((save.playtime || 0) / 60);
        this.saveSummary = `${stage} · ${minutes}M`;
      }
    }
    this.confirmNew = false;
    this.confirmChoice = 1;
    this.notice = this.loadWarning || app.lastSaveError || '';
    this.noticeT = this.notice ? 4 : 0;
    this.unlocked = false;
    this.introT = 0;
    this.menu = new Menu(this._items(), { initial: this.saveExists ? 1 : 0 });
    this.menuIndex = 0;
    this.transmissionRect = { x: 18, y: 183, w: 214, h: 17 };
  }

  _items() {
    return [
      { label: 'NEW INVESTIGATION', action: () => this._requestNew() },
      {
        label: 'CONTINUE',
        disabled: !this.saveExists,
        action: () => {
          const app = this.app;
          app.continueGame();
          if (app.lastSaveError) {
            this.notice = app.lastSaveError;
            this.noticeT = 4;
            app.lastSaveError = null;
          }
        },
      },
      { label: 'LUMEN NETWORK', action: () => this._network() },
      { label: 'SETTINGS', action: () => this._settings() },
      { label: 'CONTROLS', action: () => this._controls() },
      { label: 'CREDITS', action: () => this._credits() },
    ];
  }

  _network() {
    this.app.audio.unlock();
    this.app.changeScene(() => new NetworkScene(this.app), { type: 'fade', sound: 'terminal' });
  }

  _transmission() {
    this.app.audio.unlock();
    this.app.changeScene(() => new TransmissionScene(this.app), { type: 'pixel', sound: 'static' });
  }

  _requestNew() {
    this.app.audio.unlock();
    if (this.saveExists) {
      this.confirmNew = true;
      this.confirmChoice = 1;
      this.app.audio.sfx('deny', { volume: 0.5 });
      return;
    }
    this._start();
  }

  _start() {
    this.app.audio.unlock();
    this.app.startGame(null, { fresh: true });
  }

  _settings() {
    this.app.audio.unlock();
    this.app.changeScene(() => {
      const { SettingsScene } = this._mod;
      return new SettingsScene(this.app, { from: 'title' });
    }, { type: 'fade' });
  }

  _controls() {
    this.app.audio.unlock();
    this.app.changeScene(() => {
      const { InfoScene } = this._mod;
      return new InfoScene(this.app, 'controls');
    }, { type: 'fade' });
  }

  _credits() {
    this.app.audio.unlock();
    this.app.changeScene(() => {
      const { InfoScene } = this._mod;
      return new InfoScene(this.app, 'credits');
    }, { type: 'fade' });
  }

  async enter() {
    if (!this._mod) {
      this._mod = await import('./settings.js').then(async (mod) => {
        const info = await import('./info.js');
        return { SettingsScene: mod.SettingsScene, InfoScene: info.InfoScene };
      });
    }
    this.app.audio.musicWanted = 'title';
    this.app.audio.setTheme?.('title');
    this.app.audio.setAmbience?.('storm');
  }

  update(dt, app, blocked) {
    this.time += dt;
    if (blocked) return;
    if (this.noticeT > 0) this.noticeT -= dt;
    if (!this.unlocked && (app.input.lastDevice === 'keyboard' ? app.input.pressed.size > 0 : app.input.pointer.clicked)) {
      this.unlocked = true;
      app.audio.unlock();
    }
    if (app.input.wasPressed('up') || app.input.wasPressed('down') || app.input.wasPressed('confirm')) {
      this.app.audio.unlock();
    }
    if (this.confirmNew) {
      const pointer = app.input.pointer;
      if (pointer.inside && pointer.clicked) {
        const inYes = pointer.x >= 74 && pointer.x <= 184 && pointer.y >= 122 && pointer.y <= 140;
        const inNo = pointer.x >= 194 && pointer.x <= 304 && pointer.y >= 122 && pointer.y <= 140;
        if (inYes) this.confirmChoice = 0;
        if (inNo) this.confirmChoice = 1;
        this.confirmNew = false;
        app.audio.sfx(inYes ? 'ui_confirm' : 'ui_back');
        if (inYes) this._start();
        return;
      }
      if (app.input.wasPressed('left') || app.input.wasPressed('right')) {
        this.confirmChoice = this.confirmChoice === 0 ? 1 : 0;
        app.audio.sfx('ui_move');
      }
      if (app.input.wasPressed('cancel')) {
        this.confirmNew = false;
        app.audio.sfx('ui_back');
      }
      if (app.input.wasPressed('confirm') || app.input.wasPressed('interact')) {
        if (this.confirmChoice === 0) {
          this.confirmNew = false;
          app.audio.sfx('ui_confirm');
          this._start(false);
        } else {
          this.confirmNew = false;
          app.audio.sfx('ui_back');
        }
      }
      return;
    }
    const pointer = app.input.pointer;
    const tr = this.transmissionRect;
    if (
      app.input.wasPressed('transmission') ||
      (pointer.clicked && pointer.x >= tr.x && pointer.x <= tr.x + tr.w && pointer.y >= tr.y && pointer.y <= tr.y + tr.h)
    ) {
      app.audio.sfx('ui_confirm');
      this._transmission();
      return;
    }
    this.menu.update(app.input, app.audio);

    for (const r of this.rain) {
      r.y += r.v * dt;
      r.x -= r.v * 0.22 * dt;
      if (r.y > 216) {
        r.y = -6;
        r.x = this.rand() * 430;
      }
      if (r.x < -10) r.x = 410;
    }
    this.rippleTimer -= dt;
    if (this.rippleTimer <= 0) {
      this.rippleTimer = 1.4 + Math.random() * 1.8;
      this.ripples.push({ x: 292, y: 128, t: 0 });
      app.audio.sfx('sonar', { volume: 0.32, pan: 0.35 });
    }
    for (const r of this.ripples) r.t += dt;
    this.ripples = this.ripples.filter((r) => r.t < 3.2);
  }
  draw(ctx, app) {
    const t = this.time;
    this._drawSky(ctx, t);
    this._drawSea(ctx, t);
    this._drawStation(ctx, t);
    this._drawRain(ctx);
    this._drawSignalBand(ctx, t);
    this._drawLogo(ctx, t);
    this._drawMenu(ctx, app);
    this._drawFooter(ctx, app);
    if (!this.unlocked) this._drawAudioHint(ctx);
    if (this.confirmNew) this._drawConfirm(ctx);
  }

  _drawConfirm(ctx) {
    px(ctx, 0, 0, 384, 216, withAlpha(C.ink, 0.72));
    const w = 260;
    const h = 86;
    const x = 192 - w / 2;
    const y = 64;
    px(ctx, x, y, w, h, C.ink);
    px(ctx, x + 1, y + 1, w - 2, h - 2, C.slate);
    px(ctx, x + 2, y + 2, w - 4, h - 4, withAlpha(C.navy, 0.98));
    hline(ctx, x + 3, y + 2, w - 6, C.rose);
    font.draw(ctx, 'START A NEW INVESTIGATION?', x + 12, y + 10, { color: C.roseLite });
    font.drawWrapped(ctx, 'This will replace the current station record. Completed missions and evidence will be lost.', x + 12, y + 24, w - 24, {
      color: C.mist,
      lineHeight: 10,
      maxLines: 3,
    });
    const opts = ['YES, START OVER', 'CANCEL'];
    opts.forEach((label, i) => {
      const sel = i === this.confirmChoice;
      const bx = x + 12 + i * 120;
      px(ctx, bx, y + h - 26, 110, 16, sel ? withAlpha(C.rose, 0.18) : withAlpha(C.navy2, 0.8));
      px(ctx, bx, y + h - 26, 110, 1, sel ? C.roseLite : C.slate);
      font.draw(ctx, label, bx + 55, y + h - 21, { color: sel ? C.roseLite : C.mist, align: 'center' });
    });
  }

  _drawSky(ctx, t) {
    const bands = 14;
    for (let i = 0; i < bands; i++) {
      const p = i / (bands - 1);
      px(ctx, 0, (i * 128) / bands, 384, 128 / bands + 1, mix(C.ink, C.navy2, p * 0.55));
    }
    for (const s of this.stars) {
      const a = s.a * (0.6 + 0.4 * Math.sin(t * 1.2 + s.tw));
      if (a <= 0.05) continue;
      px(ctx, Math.floor(s.x), Math.floor(s.y + Math.sin(t * 0.2 + s.tw) * 1), 1, 1, withAlpha(C.bone, a));
    }
    // distant cloud bands
    for (let i = 0; i < 3; i++) {
      const y = 34 + i * 22;
      const off = (t * (3 + i * 2)) % 384;
      ctx.globalAlpha = 0.12 - i * 0.02;
      for (let x = -40; x < 424; x += 8) {
        const h = 2 + Math.round(Math.sin((x + off) * 0.03 + i) * 1 + 2);
        px(ctx, Math.round(x - off), y, 9, h, C.slate);
      }
      ctx.globalAlpha = 1;
    }
    // moon glow behind the cloud deck
    radialLight(ctx, 300, 40, 60, C.teal, 0.1);
    px(ctx, 300, 34, 10, 10, withAlpha(C.mist, 0.5));
    px(ctx, 302, 36, 6, 6, withAlpha(C.bone, 0.35));
  }

  _drawSea(ctx, t) {
    px(ctx, 0, 124, 384, 92, C.deep);
    const g = ctx.createLinearGradient(0, 124, 0, 216);
    g.addColorStop(0, withAlpha(C.tealDark, 0.7));
    g.addColorStop(1, withAlpha(C.ink, 0.95));
    ctx.fillStyle = g;
    ctx.fillRect(0, 124, 384, 92);
    hline(ctx, 0, 124, 384, withAlpha(C.teal, 0.35));
    // rolling swell highlights
    for (let row = 0; row < 7; row++) {
      const y = 132 + row * 12;
      for (let x = 0; x < 384; x += 14) {
        const off = Math.sin(t * 0.6 + row * 1.7 + x * 0.05) * 3;
        const a = 0.05 + row * 0.006;
        px(ctx, x + Math.round(off), y, 7, 1, withAlpha(C.cyanDim, a));
        px(ctx, x + 20 + Math.round(off * 0.6), y + 4, 3, 1, withAlpha(C.cyan, a * 0.6));
      }
    }
    // station light reflection
    for (let i = 0; i < 16; i++) {
      const y = 140 + i * 4;
      const w = 12 - Math.floor(i / 2);
      const x = 292 + Math.round(Math.sin(t * 1.2 + i) * (2 + i * 0.35));
      px(ctx, x - w / 2, y, Math.max(1, w), 1, withAlpha(i % 3 === 0 ? C.amber : C.cyan, 0.16 - i * 0.007));
    }
  }

  _drawStation(ctx, t) {
    const baseY = 150;
    const x = 236;
    // support legs
    for (const lx of [250, 274, 320, 344]) {
      px(ctx, lx, baseY - 24, 3, 30, C.ink);
      px(ctx, lx, baseY - 24, 1, 30, withAlpha(C.steel, 0.5));
    }
    // main platform
    px(ctx, x, baseY - 32, 128, 10, C.ink);
    px(ctx, x + 1, baseY - 31, 126, 7, C.navy2);
    px(ctx, x + 2, baseY - 31, 124, 1, withAlpha(C.steel, 0.5));
    // tower body
    px(ctx, 282, 66, 40, 54, C.ink);
    px(ctx, 283, 67, 38, 52, C.deep);
    px(ctx, 283, 67, 2, 52, withAlpha(C.steel, 0.45));
    px(ctx, 319, 67, 2, 52, withAlpha(C.steel, 0.3));
    // windows
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        const wx = 288 + col * 10;
        const wy = 72 + row * 9;
        const on = (row * 3 + col) % 4 !== 1;
        const flick = on && Math.sin(t * 0.9 + row * 2 + col) > -0.9;
        px(ctx, wx, wy, 6, 4, C.ink);
        if (flick) {
          px(ctx, wx + 1, wy + 1, 4, 2, withAlpha(row === 0 ? C.amber : C.cyan, 0.55));
          px(ctx, wx + 1, wy + 1, 4, 1, withAlpha(C.white, 0.25));
        }
      }
    }
    // roof deck + antenna
    px(ctx, 276, 60, 52, 7, C.ink);
    px(ctx, 277, 61, 50, 4, C.slate);
    px(ctx, 277, 61, 50, 1, C.steelLite);
    px(ctx, 300, 16, 2, 44, C.steel);
    px(ctx, 300, 16, 1, 44, C.steelLite);
    // antenna ribs
    for (let i = 0; i < 4; i++) {
      const ry = 24 + i * 9;
      const w = 14 - i * 2;
      px(ctx, 301 - w / 2, ry, w, 1, withAlpha(C.steel, 0.8));
      px(ctx, 301 - w / 2, ry, 1, 4, withAlpha(C.steel, 0.5));
      px(ctx, 301 + w / 2, ry, 1, 4, withAlpha(C.steel, 0.5));
    }
    // beacon
    const blink = Math.sin(t * 2.2) > 0.2;
    if (blink) {
      px(ctx, 300, 14, 2, 2, C.roseLite);
      radialLight(ctx, 301, 15, 14, C.rose, 0.22);
    } else {
      px(ctx, 300, 14, 2, 2, C.roseDark);
    }
    // radar dish
    px(ctx, 258, 74, 12, 2, C.slate);
    px(ctx, 260, 68, 10, 6, C.steel);
    px(ctx, 262, 69, 6, 3, withAlpha(C.cyan, 0.3));
    const spin = t * 0.8;
    px(ctx, 265 + Math.round(Math.cos(spin) * 4), 69 + Math.round(Math.sin(spin) * 2), 1, 1, C.cyanBright);
    // side module + pipes
    px(ctx, 330, 96, 26, 22, C.ink);
    px(ctx, 331, 97, 24, 20, C.navy2);
    px(ctx, 331, 97, 24, 1, withAlpha(C.steel, 0.5));
    px(ctx, 336, 104, 5, 4, withAlpha(C.cyan, 0.3));
    px(ctx, 345, 104, 5, 4, withAlpha(C.amber, 0.25));
    for (let i = 0; i < 3; i++) {
      px(ctx, 332, 112 + i * 2, 20, 1, withAlpha(C.steel, 0.35));
    }
    // hazard light on platform
    const haz = Math.sin(t * 3.4) > 0;
    px(ctx, 240, baseY - 34, 2, 2, haz ? C.amber : C.amberDark);
    // pulse rings from the dish
    for (const r of this.ripples) {
      const p = r.t / 3.2;
      const rr = 4 + p * 54;
      circleRing(ctx, Math.round(r.x), Math.round(r.y), Math.round(rr), withAlpha(C.cyan, 0.22 * (1 - p)));
    }
  }

  _drawRain(ctx) {
    for (const r of this.rain) {
      ctx.globalAlpha = r.a;
      px(ctx, Math.round(r.x), Math.round(r.y), 1, Math.round(r.len), C.cyanBright);
      px(ctx, Math.round(r.x) + 1, Math.round(r.y) + 1, 1, Math.round(r.len * 0.5), withAlpha(C.mist, 0.5));
    }
    ctx.globalAlpha = 1;
  }
  _drawSignalBand(ctx, t) {
    const y = 180;
    const x0 = 24;
    const w = 220;
    ctx.globalAlpha = 0.9;
    for (let i = 0; i < w; i++) {
      const v = Math.sin(i * 0.09 + t * 1.5) * 3 + Math.sin(i * 0.31 - t * 2.2) * 1.6 + Math.sin(i * 0.02 + t * 0.6) * 2;
      px(ctx, x0 + i, Math.round(y + v), 1, 1, withAlpha(C.teal, 0.45));
    }
    const pulseX = x0 + ((t * 44) % w);
    const pv = Math.sin((pulseX - x0) * 0.09 + t * 1.5) * 3;
    px(ctx, Math.round(pulseX), Math.round(y + pv), 1, 1, C.amberLite);
    radialLight(ctx, Math.round(pulseX), Math.round(y + pv), 12, C.amber, 0.16);
    hline(ctx, x0, y + 12, w, withAlpha(C.slate, 0.25));
    ctx.globalAlpha = 1;
  }

  _drawLogo(ctx, t) {
    const x = 32;
    const y = 26;
    const glow = 0.5 + 0.5 * Math.sin(t * 1.2);
    radialLight(ctx, x + 84, y + 16, 90, C.teal, 0.07 + glow * 0.04);
    // chromatic blink, very restrained
    const glitch = Math.sin(t * 0.7) > 0.985 ? 1 : 0;
    if (glitch) {
      font.draw(ctx, 'SIGNAL', x + 2, y, { color: withAlpha(C.rose, 0.35), scale: 4 });
      font.draw(ctx, 'SIGNAL', x - 1, y, { color: withAlpha(C.cyan, 0.3), scale: 4 });
    }
    font.draw(ctx, 'SIGNAL', x, y, { color: C.bone, scale: 4, shadow: C.ink, shadowOffset: 2 });
    font.draw(ctx, '07', x + 152, y, { color: C.amber, scale: 4, shadow: C.amberDark, shadowOffset: 2 });
    // amber rule
    px(ctx, x, y + 35, 200, 1, withAlpha(C.amber, 0.7));
    px(ctx, x, y + 36, 120, 1, withAlpha(C.teal, 0.5));
    // subtitle with wide tracking
    let sx = x + 1;
    const sub = 'THE LUMEN MYSTERY';
    for (const ch of sub) {
      font.draw(ctx, ch, sx, y + 42, { color: C.mist });
      sx += font.measure(ch) + 2;
    }
    // tagline
    font.draw(ctx, 'FIND THE SIGNAL. RESTORE THE NETWORK.', x + 1, y + 56, { color: withAlpha(C.steelLite, 0.8) });
  }

  _drawMenu(ctx, app) {
    const x = 34;
    const y = 112;
    const w = 150;
    const h = 14 + this.menu.items.length * 12 + 2;
    px(ctx, x - 10, y - 18, w, h, withAlpha(C.ink, 0.72));
    px(ctx, x - 10, y - 18, w, 1, withAlpha(C.teal, 0.4));
    px(ctx, x - 10, y - 18, 2, h, withAlpha(C.amber, 0.5));
    font.draw(ctx, 'INVESTIGATION', x - 3, y - 13, { color: C.steelLite });
    this.menu.draw(ctx, x, y, { itemHeight: 12, width: 132 });
    if (this.noticeT > 0) {
      const a = Math.min(1, this.noticeT);
      ctx.globalAlpha = a;
      font.draw(ctx, this.notice, x - 10, y + h + 2, { color: C.rose });
      ctx.globalAlpha = 1;
    }
    this._drawTransmissionButton(ctx, app);
  }

  _drawTransmissionButton(ctx, app) {
    const r = this.transmissionRect;
    const p = app.input.pointer;
    const hover = p.inside && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 3.2);
    px(ctx, r.x, r.y, r.w, r.h, withAlpha(hover ? C.navy2 : C.ink, 0.94));
    px(ctx, r.x, r.y, r.w, 1, hover ? C.cyanBright : withAlpha(C.teal, 0.55));
    px(ctx, r.x, r.y, 2, r.h, hover ? C.cyanBright : C.cyan);
    font.draw(ctx, '▶ TRANSMISSION MODE', r.x + 8, r.y + 2, { color: hover ? C.white : C.amberLite });
    font.draw(ctx, 'EXPERIENCE SIGNAL 07 · 3-MIN', r.x + 8, r.y + 9, { color: hover ? C.cyan : C.steelLite });
    for (let i = 0; i < 5; i++) {
      const h = 2 + Math.round(Math.abs(Math.sin(this.time * 2.4 + i * 0.8)) * 7);
      px(ctx, r.x + r.w - 24 + i * 4, r.y + r.h - 2 - h, 2, h, withAlpha(i % 2 ? C.tealLite : C.amber, 0.55 + pulse * 0.35));
    }
    if (hover) px(ctx, r.x + r.w - 3, r.y + 3, 1, r.h - 6, C.cyanBright);
  }

  _drawFooter(ctx, app) {
    font.draw(ctx, `v${app.version}`, 368, 202, { color: C.slate2, align: 'right' });
    if (this.saveSummary && this.saveExists) {
      font.draw(ctx, 'RECORD · ' + this.saveSummary, 368, 72, { color: withAlpha(C.steelLite, 0.7), align: 'right' });
    }
    if (!this.unlocked) {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 2);
      font.draw(ctx, 'PRESS ANY KEY FOR AUDIO', 368, 178, {
        color: withAlpha(C.cyan, 0.55 + pulse * 0.45),
        align: 'right',
      });
    } else {
      font.draw(ctx, 'AN ORIGINAL PIXEL MYSTERY', 20, 202, { color: C.slate2 });
      font.draw(ctx, '↑↓ SELECT   E CONFIRM', 192, 202, { color: withAlpha(C.steelLite, 0.55), align: 'center' });
    }
  }

  _drawAudioHint() {}
}
// END
