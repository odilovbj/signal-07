// Controls and credits, presented as a station maintenance manual page.
import { C, withAlpha } from '../../art/palette.js';
import { px, hline } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import { radialLight } from '../../art/pixel.js';

const CONTROLS = [
  ['MOVE', 'W A S D  /  ARROW KEYS'],
  ['INTERACT / CONFIRM', 'E  /  ENTER'],
  ['FILTER / TOGGLE', 'SPACE'],
  ['HURRY', 'SHIFT (HOLD)'],
  ['JOURNAL', 'TAB'],
  ['HINT FROM PIP', 'H'],
  ['PAUSE', 'ESC'],
  ['PUZZLE RESET / PLAY', 'R  /  P'],
  ['MENUS', 'ARROWS + E   ·   MOUSE SUPPORTED'],
];

const CREDITS = [
  ['GAME DIRECTION', 'The Signal 07 Team'],
  ['GAME DESIGN', 'Investigation loop, signal puzzles'],
  ['NARRATIVE', 'The Lumen Mystery'],
  ['PIXEL ART', 'Procedural canvas art · original palette'],
  ['CHARACTER ANIMATION', 'Hand-built sprite composition'],
  ['ENGINEERING', 'HTML5 Canvas · vanilla ES modules'],
  ['AUDIO', 'Procedural WebAudio score & effects'],
  ['QA', 'Automated playthrough + manual passes'],
];

export class InfoScene {
  constructor(app, page = 'controls', opts = {}) {
    this.app = app;
    this.page = page;
    this.from = opts.from || 'title';
    this.time = 0;
    this.leaving = false;
  }

  async back() {
    if (this.leaving) return;
    this.leaving = true;
    if (this.from === 'settings') {
      const { SettingsScene } = await import('./settings.js');
      this.app.changeScene(() => new SettingsScene(this.app), { type: 'fade', sound: 'ui_back' });
      return;
    }
    const { TitleScene } = await import('./title.js');
    this.app.changeScene(() => new TitleScene(this.app), { type: 'fade', sound: 'ui_back' });
  }

  update(dt, app, blocked) {
    this.time += dt;
    if (blocked) return;
    if (app.input.wasPressed('cancel') || app.input.wasPressed('confirm') || app.input.wasPressed('interact') || app.input.wasPressed('advance')) {
      this.back();
    }
    if (app.input.wasPressed('left') || app.input.wasPressed('right')) {
      this.page = this.page === 'controls' ? 'credits' : 'controls';
      app.audio.sfx('ui_move');
    }
  }

  draw(ctx, app) {
    for (let y = 0; y < 216; y += 16) {
      for (let x = 0; x < 384; x += 16) {
        px(ctx, x, y, 16, 16, (x * 5 + y * 3) % 7 === 0 ? C.deep : C.navy);
        px(ctx, x, y, 16, 1, withAlpha(C.steel, 0.07));
      }
    }
    radialLight(ctx, 192, 40, 190, C.amber, 0.05);
    // manual header
    px(ctx, 18, 14, 348, 22, withAlpha(C.ink, 0.85));
    px(ctx, 18, 14, 348, 1, withAlpha(C.amber, 0.6));
    px(ctx, 18, 14, 3, 22, C.amber);
    font.draw(ctx, this.page === 'controls' ? 'OPERATOR CONTROLS' : 'STATION CREDITS', 28, 20, { color: C.amberLite });
    font.draw(ctx, this.page === 'controls' ? 'MANUAL 07-A' : 'MANUAL 07-B', 356, 20, { color: C.steelLite, align: 'right' });

    if (this.page === 'controls') {
      let y = 48;
      for (const [key, desc] of CONTROLS) {
        const kw = font.measure(key) + 16;
        px(ctx, 28, y - 3, kw, 12, withAlpha(C.slate, 0.35));
        px(ctx, 28, y - 3, 2, 12, withAlpha(C.teal, 0.7));
        font.draw(ctx, key, 35, y, { color: C.bone });
        font.draw(ctx, desc, 34 + kw + 10, y, { color: C.mist });
        y += 15;
      }
      font.draw(ctx, 'A controller is not required. The game is fully playable with a keyboard.', 192, 190, {
        color: C.slate2,
        align: 'center',
      });
    } else {
      let y = 48;
      for (const [role, who] of CREDITS) {
        font.draw(ctx, role, 32, y, { color: C.steelLite });
        font.draw(ctx, who, 152, y, { color: C.bone });
        y += 13;
      }
      hline(ctx, 32, 154, 320, withAlpha(C.teal, 0.35));
      font.draw(ctx, 'SIGNAL 07: THE LUMEN MYSTERY', 32, 162, { color: C.amber });
      font.draw(ctx, 'All art is drawn procedurally at runtime from one original palette.', 32, 174, { color: C.mist });
      font.draw(ctx, 'All music and sound are synthesized in the browser. No third-party assets.', 32, 184, {
        color: C.mist,
      });
      font.draw(ctx, `BUILD ${app.version} · MADE FOR THE WEB`, 32, 196, { color: C.slate2 });
    }
    font.draw(ctx, '← → SWITCH PAGE    ESC BACK', 192, 206, { color: C.steelLite, align: 'center' });
  }
}
