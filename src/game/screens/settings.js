// Settings UI shared by the title screen and the in-game pause menu.
// Sliders adjust with ← →, toggles with E/← →, and persist immediately.
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, vline, radialLight } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import { Menu } from '../menu.js';

const TEXT_SPEEDS = ['slow', 'normal', 'fast', 'instant'];

export class SettingsList {
  constructor(app, opts = {}) {
    this.app = app;
    this.index = 0;
    const all = {
      master: { key: 'master', label: 'MASTER VOLUME', kind: 'slider' },
      music: { key: 'music', label: 'MUSIC VOLUME', kind: 'slider' },
      sfx: { key: 'sfx', label: 'EFFECTS VOLUME', kind: 'slider' },
      pipVoice: { key: 'pipVoice', label: 'PIP ROBOT VOICE', kind: 'toggle' },
      voiceTest: { key: 'voiceTest', label: 'TEST PIP VOICE', kind: 'action', action: 'voice' },
      textSpeed: { key: 'textSpeed', label: 'TEXT SPEED', kind: 'choice', options: TEXT_SPEEDS },
      reducedMotion: { key: 'reducedMotion', label: 'REDUCED MOTION', kind: 'toggle' },
      screenShake: { key: 'screenShake', label: 'SCREEN SHAKE', kind: 'toggle' },
      highlightInteractables: { key: 'highlightInteractables', label: 'HIGHLIGHT OBJECTS', kind: 'toggle' },
      highContrast: { key: 'highContrast', label: 'HIGH CONTRAST UI', kind: 'toggle' },
      fullscreen: { key: 'fullscreen', label: 'FULLSCREEN', kind: 'toggle' },
      controls: { key: 'controls', label: 'VIEW CONTROLS', kind: 'action', action: 'controls' },
      back: { key: 'back', label: 'BACK', kind: 'action', action: 'back' },
    };
    const order = opts.compact
      ? ['master', 'music', 'sfx', 'textSpeed', 'reducedMotion', 'pipVoice', 'voiceTest', 'highContrast', 'back']
      : ['master', 'music', 'sfx', 'textSpeed', 'reducedMotion', 'pipVoice', 'voiceTest', 'screenShake', 'highlightInteractables', 'highContrast', 'fullscreen', 'controls', 'back'];
    this.rows = order.map((id) => all[id]);
    this.onBack = opts.onBack || null;
    this.onControls = opts.onControls || null;
    this.notice = '';
    this.noticeT = 0;
  }

  _change(key, dir) {
    const app = this.app;
    const s = app.settings;
    const row = this.rows.find((r) => r.key === key);
    if (!row) return;
    if (row.kind === 'slider') {
      const step = 0.05 * dir;
      app.updateSettings({ [key]: Math.round(Math.min(1, Math.max(0, s[key] + step)) * 100) / 100 });
      app.audio.sfx('tune', { cents: Math.round(s[key] * 400) });
    } else if (row.kind === 'toggle') {
      if (key === 'fullscreen') {
        const want = !s.fullscreen;
        app.updateSettings({ fullscreen: want });
        app.applyFullscreen(want);
      } else {
        app.updateSettings({ [key]: !s[key] });
      }
      app.audio.sfx('ui_confirm');
    } else if (row.kind === 'choice') {
      const idx = TEXT_SPEEDS.indexOf(s.textSpeed);
      const next = TEXT_SPEEDS[(idx + dir + TEXT_SPEEDS.length) % TEXT_SPEEDS.length];
      app.updateSettings({ textSpeed: next });
      app.audio.sfx('ui_move');
    }
  }

  _activate() {
    const row = this.rows[this.index];
    if (row.kind === 'action') {
      this.app.audio.sfx('ui_confirm');
      if (row.action === 'back') this.onBack?.();
      else if (row.action === 'controls') this.onControls?.();
      else if (row.action === 'voice') {
        const spoke = this.app.speech?.speakTest();
        this.notice = spoke ? 'PIP TEST LINE SENT' : 'PIP VOICE IS OFF';
        this.noticeT = 2.5;
      }
      return true;
    }
    this._change(row.key, 1);
    return true;
  }

  update(input, audio) {
    if (this.noticeT > 0) this.noticeT -= 1 / 60;
    if (input.wasPressed('up')) {
      this.index = (this.index + this.rows.length - 1) % this.rows.length;
      audio?.sfx('ui_move');
    }
    if (input.wasPressed('down')) {
      this.index = (this.index + 1) % this.rows.length;
      audio?.sfx('ui_move');
    }
    const row = this.rows[this.index];
    if (input.wasPressed('left')) {
      if (row.kind === 'action') {
        this.index = (this.index + this.rows.length - 1) % this.rows.length;
        audio?.sfx('ui_move');
      } else {
        this._change(row.key, -1);
      }
    }
    if (input.wasPressed('right')) {
      if (row.kind === 'action') {
        this.index = (this.index + 1) % this.rows.length;
        audio?.sfx('ui_move');
      } else {
        this._change(row.key, 1);
      }
    }
    if (input.wasPressed('confirm') || input.wasPressed('interact') || input.wasPressed('advance')) this._activate();
    if (input.wasPressed('cancel')) {
      this.app.audio.sfx('ui_back');
      this.onBack?.();
    }
  }

  draw(ctx, x, y, width = 300) {
    const rowH = 12;
    const bgH = this.rows.length * rowH + 34;
    px(ctx, x - 8, y - 14, width + 16, bgH, withAlpha(C.ink, 0.92));
    px(ctx, x - 8, y - 14, width + 16, 1, withAlpha(C.teal, 0.6));
    px(ctx, x - 8, y - 14, 2, bgH, C.amber);
    font.draw(ctx, 'SYSTEM CONFIGURATION', x, y - 9, { color: C.steelLite });
    this.rows.forEach((row, i) => {
      const ry = y + i * rowH;
      const sel = i === this.index;
      const s = this.app.settings;
      if (sel) {
        px(ctx, x - 4, ry - 2, width, rowH - 1, withAlpha(C.amber, 0.1));
        px(ctx, x - 4, ry - 2, 2, rowH - 1, C.amber);
      }
      const color = sel ? C.amberLite : row.kind === 'action' ? C.cyan : C.mist;
      font.draw(ctx, row.label, x, ry, { color });
      const vx = x + width - 8;
      if (row.kind === 'slider') {
        const bw = 70;
        const bx = vx - bw;
        px(ctx, bx, ry + 2, bw, 4, C.ink);
        px(ctx, bx + 1, ry + 3, bw - 2, 2, C.slate);
        const val = s[row.key];
        px(ctx, bx + 1, ry + 3, Math.round((bw - 2) * val), 2, sel ? C.amber : C.teal);
        const knob = bx + Math.round((bw - 2) * val);
        px(ctx, knob, ry + 1, 1, 6, sel ? C.white : C.steelLite);
        font.draw(ctx, `${Math.round(val * 100)}`, vx + 3, ry, { color: sel ? C.bone : C.steelLite, align: 'left' });
      } else if (row.kind === 'toggle') {
        const on = !!s[row.key];
        px(ctx, vx - 26, ry + 1, 26, 7, C.ink);
        px(ctx, vx - 25, ry + 2, 24, 5, on ? withAlpha(C.teal, 0.5) : C.navy);
        px(ctx, on ? vx - 14 : vx - 25, ry + 1, 8, 7, on ? C.cyan : C.steel);
        font.draw(ctx, on ? 'ON' : 'OFF', vx + 3, ry, { color: on ? C.cyanBright : C.steelLite });
      } else if (row.kind === 'choice') {
        font.draw(ctx, `< ${s[row.key]} >`, vx + 2, ry, { color: sel ? C.cyanBright : C.tealLite, align: 'right' });
      } else {
        font.draw(ctx, '▶', vx + 3, ry, { color: sel ? C.amber : C.steelLite });
      }
    });
    if (this.noticeT > 0 && this.notice) {
      font.draw(ctx, this.notice, x, y + this.rows.length * rowH + 6, { color: C.cyanBright });
    } else {
      font.draw(ctx, '[← →] ADJUST   [E] TOGGLE   [ESC] BACK', x, y + this.rows.length * rowH + 6, {
        color: C.slate2,
      });
    }
  }
}
export class SettingsScene {
  constructor(app, opts = {}) {
    this.app = app;
    this.time = 0;
    this.from = opts.from || 'title';
    this.list = new SettingsList(app, {
      onBack: () => this.back(),
      onControls: () => this.controls(),
    });
    this.leaving = false;
  }

  async back() {
    if (this.leaving) return;
    this.leaving = true;
    const { TitleScene } = await import('./title.js');
    this.app.changeScene(() => new TitleScene(this.app), { type: 'fade', sound: 'ui_back' });
  }

  async controls() {
    if (this.leaving) return;
    this.leaving = true;
    const { InfoScene } = await import('./info.js');
    this.app.changeScene(() => new InfoScene(this.app, 'controls', { from: 'settings' }), { type: 'fade', sound: 'ui_confirm' });
  }

  update(dt, app, blocked) {
    this.time += dt;
    if (blocked) return;
    this.list.update(app.input, app.audio);
  }

  draw(ctx, app) {
    // station plate backdrop
    for (let y = 0; y < 216; y += 16) {
      for (let x = 0; x < 384; x += 16) {
        const n = (x * 3 + y * 7) % 5;
        px(ctx, x, y, 16, 16, n === 0 ? C.deep : C.navy);
        px(ctx, x, y, 16, 1, withAlpha(C.steel, 0.08));
      }
    }
    radialLight(ctx, 192, 30, 180, C.teal, 0.06);
    px(ctx, 0, 0, 384, 24, withAlpha(C.ink, 0.9));
    hline(ctx, 0, 23, 384, withAlpha(C.teal, 0.5));
    font.draw(ctx, 'STATION 07 · CONFIGURATION', 14, 8, { color: C.cyan });
    font.draw(ctx, 'LUMEN NETWORK', 370, 8, { color: C.steelLite, align: 'right' });
    this.list.draw(ctx, 42, 46, 300);
    font.draw(ctx, 'Settings apply immediately and are stored on this device.', 192, 200, {
      color: C.slate2,
      align: 'center',
    });
  }
}
// END
