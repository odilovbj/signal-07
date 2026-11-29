// Read-only network overview reachable from the title screen. It proves the
// expansion is present before a run starts and reads the same save data as the
// in-game NETWORK tab.
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, vline, radialLight } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import { loadSave } from '../../core/save.js';
import { LOCATIONS, isLocationUnlocked, levelFor, ACHIEVEMENTS } from '../../data/network.js';
import { EVIDENCE } from '../../data/script.js';
import { signalStates } from '../../data/signals.js';

export class NetworkScene {
  constructor(app) {
    this.app = app;
    this.time = 0;
    this.leaving = false;
    const loaded = loadSave();
    this.save = loaded.save;
    this.error = loaded.error;
  }

  async back() {
    if (this.leaving) return;
    this.leaving = true;
    const { TitleScene } = await import('./title.js');
    this.app.changeScene(() => new TitleScene(this.app), { type: 'fade', sound: 'ui_back' });
  }

  update(dt, app, blocked) {
    this.time += dt;
    if (blocked) return;
    if (
      app.input.wasPressed('cancel') ||
      app.input.wasPressed('confirm') ||
      app.input.wasPressed('interact') ||
      app.input.wasPressed('advance') ||
      app.input.wasPressed('archive')
    ) {
      this.back();
    }
  }

  draw(ctx, app) {
    px(ctx, 0, 0, 384, 216, C.ink);
    ctx.strokeStyle = withAlpha(C.teal, 0.06);
    ctx.lineWidth = 1;
    for (let x = 0; x <= 384; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, 216);
      ctx.stroke();
    }
    for (let y = 0; y <= 216; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(384, y + 0.5);
      ctx.stroke();
    }
    radialLight(ctx, 192, 36, 190, C.cyan, 0.06);
    font.draw(ctx, 'LUMEN NETWORK', 20, 14, { color: C.cyanBright });
    font.draw(ctx, 'THE INFINITE FRONTIER', 364, 14, { color: C.amber, align: 'right' });

    const save = this.save;
    const current = save?.player?.room;
    const centres = Object.fromEntries(
      LOCATIONS.map((loc) => [loc.id, { x: loc.node.x + loc.node.w / 2, y: loc.node.y + loc.node.h / 2 }])
    );
    const edge = (a, b) => {
      const A = centres[a];
      const B = centres[b];
      if (!A || !B) return;
      const mx = Math.round((A.x + B.x) / 2);
      hline(ctx, Math.min(A.x, mx), A.y, Math.abs(mx - A.x) + 1, withAlpha(C.teal, 0.26));
      vline(ctx, mx, Math.min(A.y, B.y), Math.abs(B.y - A.y) + 1, withAlpha(C.teal, 0.26));
      hline(ctx, Math.min(mx, B.x), B.y, Math.abs(B.x - mx) + 1, withAlpha(C.teal, 0.26));
    };
    for (const [a, b] of [
      ['ops', 'signal_lab'],
      ['ops', 'bio_lab'],
      ['ops', 'archive'],
      ['ops', 'airlock'],
      ['airlock', 'reactor'],
      ['reactor', 'biosphere'],
      ['biosphere', 'observatory'],
    ]) edge(a, b);

    for (const loc of LOCATIONS) {
      const node = loc.node;
      const unlocked = save ? isLocationUnlocked(save, loc.id) : ['airlock', 'ops', 'signal_lab'].includes(loc.id);
      const visited = !!save?.flags?.['visited_' + loc.id];
      const here = loc.id === current;
      px(ctx, node.x, node.y, node.w, node.h, here ? withAlpha(C.amber, 0.2) : withAlpha(C.navy, unlocked ? 0.92 : 0.55));
      const line = here ? C.amber : unlocked ? (visited ? C.tealLite : C.steel) : C.slate;
      px(ctx, node.x, node.y, node.w, 1, line);
      px(ctx, node.x, node.y, 1, node.h, line);
      font.draw(ctx, loc.code, node.x + node.w / 2, node.y + 4, {
        color: here ? C.amberLite : unlocked ? C.bone : C.slate2,
        align: 'center',
      });
      if (!unlocked) font.draw(ctx, '×', node.x + node.w - 5, node.y + 4, { color: C.rose, align: 'right' });
      if (here) px(ctx, node.x + 3, node.y + node.h - 5, 4, 2, C.amber);
    }

    if (!save) {
      px(ctx, 72, 158, 240, 30, withAlpha(C.navy, 0.95));
      px(ctx, 72, 158, 3, 30, C.amber);
      font.draw(ctx, 'NO FIELD RECORD YET', 84, 164, { color: C.amberLite });
      font.draw(ctx, 'Start an investigation to open the Lumen Network.', 84, 176, { color: C.mist });
    } else {
      const level = levelFor(save.research?.xp || 0);
      const traces = signalStates(save).filter((s) => s.restored).length;
      font.draw(ctx, `RESEARCH LV ${level} · ${save.research?.xp || 0} XP · ${save.research?.credits || 0} CR`, 20, 160, {
        color: C.cyan,
      });
      font.draw(ctx, `EVIDENCE ${save.evidence.length}/${Object.keys(EVIDENCE).length} · SIGNALS ${traces}/3 · FIELD WORK ${save.contracts?.done?.length || 0}`, 20, 171, {
        color: C.steelLite,
      });
      font.draw(ctx, `ACHIEVEMENTS ${save.achievements?.length || 0}/${ACHIEVEMENTS.length}`, 20, 182, {
        color: C.mist,
      });
    }
    font.draw(ctx, 'E / ESC · RETURN TO TITLE', 192, 204, { color: C.slate2, align: 'center' });
  }
}
// END
