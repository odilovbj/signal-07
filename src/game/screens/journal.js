// The Journal: mission status, station map, evidence archive and controls.
// Drawn as a field tablet, not a web page.
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, vline, dashedHLine } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import { EVIDENCE } from '../../data/script.js';
import { MISSIONS, MISSION_ORDER, currentMission, objectiveFor } from '../missions.js';

const TABS = ['MISSION', 'EVIDENCE', 'CONTROLS'];

export class JournalOverlay {
  constructor(app, game) {
    this.app = app;
    this.game = game;
    this.tab = 0;
    this.sel = 0;
    this.time = 0;
    this.open = true;
    this.onClose = null;
    this.flash = 0;
  }

  evidenceList() {
    return this.game.save.evidence.map((id) => EVIDENCE[id]).filter(Boolean);
  }

  update(dt, input, audio) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt);
    if (input.wasPressed('archive') || input.wasPressed('cancel')) {
      audio?.sfx('ui_back');
      this.open = false;
      this.onClose?.();
      return;
    }
    if (input.wasPressed('right')) {
      this.tab = (this.tab + 1) % TABS.length;
      this.sel = 0;
      audio?.sfx('ui_move');
    }
    if (input.wasPressed('left')) {
      this.tab = (this.tab + TABS.length - 1) % TABS.length;
      this.sel = 0;
      audio?.sfx('ui_move');
    }
    const count = this.tab === 1 ? this.evidenceList().length : 0;
    if (count > 0) {
      if (input.wasPressed('down')) {
        this.sel = (this.sel + 1) % count;
        audio?.sfx('ui_move');
      }
      if (input.wasPressed('up')) {
        this.sel = (this.sel + count - 1) % count;
        audio?.sfx('ui_move');
      }
    }
  }
  draw(ctx) {
    px(ctx, 0, 0, 384, 216, withAlpha(C.ink, 0.93));
    px(ctx, 8, 6, 368, 204, C.ink);
    px(ctx, 9, 7, 366, 202, C.slate);
    px(ctx, 10, 8, 364, 200, withAlpha(C.deep, 0.98));
    hline(ctx, 11, 8, 362, C.teal);
    for (const [bx, by, dx, dy] of [[11, 8, 1, 1], [373, 8, -1, 1], [11, 207, 1, -1], [373, 207, -1, -1]]) {
      px(ctx, dx > 0 ? bx : bx - 6, by, 7, 1, C.amber);
      px(ctx, bx, dy > 0 ? by : by - 6, 1, 7, C.amber);
    }
    // header
    font.draw(ctx, 'FIELD JOURNAL · R. KADE', 20, 14, { color: C.cyanBright });
    font.draw(ctx, 'STATION 07', 364, 14, { color: C.steelLite, align: 'right' });
    hline(ctx, 18, 24, 348, withAlpha(C.teal, 0.4));
    // tabs
    TABS.forEach((tab, i) => {
      const x = 20 + i * 74;
      const sel = i === this.tab;
      px(ctx, x, 27, 68, 12, sel ? withAlpha(C.amber, 0.16) : withAlpha(C.navy, 0.5));
      if (sel) px(ctx, x, 27, 68, 1, C.amber);
      font.draw(ctx, tab, x + 34, 30, { color: sel ? C.amberLite : C.steelLite, align: 'center' });
    });
    hline(ctx, 18, 40, 348, withAlpha(C.slate, 0.5));

    if (this.tab === 0) this._drawMission(ctx);
    else if (this.tab === 1) this._drawEvidence(ctx);
    else this._drawControls(ctx);

    font.draw(ctx, '↑ ↓ SELECT    ← → SECTION    ESC CLOSE', 192, 200, { color: C.slate2, align: 'center' });
  }

  _drawMission(ctx) {
    const save = this.game.save;
    const mission = currentMission(save);
    const roomId = this.game.room?.id || save.player.room;
    const objective = objectiveFor(save, roomId);
    // mission card
    px(ctx, 20, 48, 212, 74, withAlpha(C.navy, 0.85));
    px(ctx, 20, 48, 3, 74, C.amber);
    font.draw(ctx, mission ? mission.act : 'INVESTIGATION COMPLETE', 30, 54, { color: C.steelLite });
    font.draw(ctx, mission ? mission.code + ' · ' + mission.title : 'THE SIGNAL IS RESTORED', 30, 65, {
      color: C.amberLite,
    });
    px(ctx, 30, 76, 194, 1, withAlpha(C.slate, 0.6));
    font.draw(ctx, 'OBJECTIVE', 30, 82, { color: C.slate2 });
    font.drawWrapped(ctx, objective, 30, 92, 190, { color: C.bone, lineHeight: 10, maxLines: 3 });

    // mission progress
    font.draw(ctx, 'INVESTIGATION PROGRESS', 20, 130, { color: C.steelLite });
    MISSION_ORDER.forEach((id, i) => {
      const m = MISSIONS[id];
      const done = !!save.flags[m.flag];
      const active = mission?.id === id;
      const y = 142 + i * 12;
      px(ctx, 20, y - 1, 212, 11, active ? withAlpha(C.amber, 0.1) : withAlpha(C.navy, 0.4));
      px(ctx, 22, y + 1, 5, 5, done ? C.cyan : active ? C.amber : C.slate);
      font.draw(ctx, done ? '✓' : active ? '▶' : '·', 30, y, { color: done ? C.cyanBright : C.slate2 });
      font.draw(ctx, `${m.code}  ${m.title}`, 38, y, { color: done ? C.mist : active ? C.bone : C.slate2 });
    });

    // station map
    this._drawMap(ctx, 230, 48);
  }

  _drawMap(ctx, x, y) {
    const current = this.game.room?.id;
    font.draw(ctx, 'DECK SCHEMATIC', x, y, { color: C.steelLite });
    const W = 40;
    const H = 19;
    const boxes = {
      archive: [x + 50, y + 12, W, H],
      signal_lab: [x + 4, y + 42, W, H],
      ops: [x + 50, y + 42, W, H],
      bio_lab: [x + 96, y + 42, W, H],
      airlock: [x + 50, y + 72, W, H],
      reactor: [x + 50, y + 100, W, H],
    };
    // connections
    const link = (ax, ay, bx, by) => {
      const midY = Math.round((ay + by) / 2);
      vline(ctx, ax, Math.min(ay, midY), Math.abs(midY - ay), withAlpha(C.teal, 0.4));
      vline(ctx, bx, Math.min(by, midY), Math.abs(midY - by), withAlpha(C.teal, 0.4));
      hline(ctx, Math.min(ax, bx), midY, Math.abs(bx - ax), withAlpha(C.teal, 0.4));
    };
    const centre = (b) => [b[0] + b[2] / 2, b[1] + b[3] / 2];
    const [ox, oy] = centre(boxes.ops);
    const [sx, sy] = centre(boxes.signal_lab);
    const [bx, by] = centre(boxes.bio_lab);
    const [ax, ay] = centre(boxes.archive);
    const [lx, ly] = centre(boxes.airlock);
    const [rx, ry] = centre(boxes.reactor);
    link(ox, oy, sx, sy);
    link(ox, oy, bx, by);
    link(ox, oy, ax, ay);
    link(ox, oy, lx, ly);
    const reactorOpen = !!this.game.save.flags.rhythm_restored;
    link(ox, oy, rx, ry);

    const labels = { archive: 'ARCH', signal_lab: 'SIG', ops: 'OPS', bio_lab: 'BIO', airlock: 'AIR', reactor: 'CORE' };
    for (const [id, b] of Object.entries(boxes)) {
      const isCurrent = id === current;
      const visited = this.game.save.flags['visited_' + id];
      const locked = id === 'reactor' && !reactorOpen;
      px(ctx, b[0], b[1], b[2], b[3], isCurrent ? withAlpha(C.amber, 0.2) : withAlpha(C.navy, 0.85));
      px(ctx, b[0], b[1], b[2], 1, isCurrent ? C.amber : visited ? C.teal : C.slate);
      px(ctx, b[0], b[1], 1, b[3], isCurrent ? C.amber : withAlpha(C.steel, 0.5));
      if (locked) {
        px(ctx, b[0] + b[2] - 5, b[1] + 2, 2, 2, C.rose);
      }
      font.draw(ctx, labels[id], b[0] + b[2] / 2, b[1] + 6, {
        color: isCurrent ? C.amberLite : visited ? C.mist : C.slate2,
        align: 'center',
      });
      if (isCurrent) {
        const pulse = Math.sin(this.time * 4) > 0;
        if (pulse) px(ctx, b[0] + b[2] / 2 - 1, b[1] + 13, 3, 2, C.amberLite);
      }
    }
    font.draw(ctx, 'AMBER · YOU', x + 2, y + 128, { color: C.slate2 });
  }

  _drawEvidence(ctx) {
    const list = this.evidenceList();
    if (!list.length) {
      font.draw(ctx, 'NO EVIDENCE LOGGED', 192, 100, { color: C.slate2, align: 'center' });
      font.draw(ctx, 'Restore a signal to begin the record.', 192, 112, { color: C.steelLite, align: 'center' });
      return;
    }
    if (this.sel >= list.length) this.sel = list.length - 1;
    const listX = 20;
    const listY = 48;
    list.forEach((ev, i) => {
      const y = listY + i * 15;
      const sel = i === this.sel;
      px(ctx, listX, y, 160, 13, sel ? withAlpha(C.amber, 0.14) : withAlpha(C.navy, 0.5));
      if (sel) px(ctx, listX, y, 2, 13, C.amber);
      font.draw(ctx, ev.id, listX + 6, y + 3, { color: sel ? C.amberLite : C.steelLite });
      const shortTitle = ev.title.length > 19 ? ev.title.slice(0, 18) + '…' : ev.title;
      font.draw(ctx, shortTitle, listX + 30, y + 3, { color: sel ? C.bone : C.steelLite });
    });
    const ev = list[this.sel];
    const dx = 182;
    const dy = 48;
    px(ctx, dx, dy, 184, 140, withAlpha(C.navy, 0.85));
    px(ctx, dx, dy, 184, 1, withAlpha(C.amber, 0.6));
    px(ctx, dx, dy, 3, 140, C.amber);
    font.draw(ctx, ev.id, dx + 10, dy + 8, { color: C.amberLite });
    font.draw(ctx, ev.source, dx + 174, dy + 8, { color: C.steelLite, align: 'right' });
    font.drawWrapped(ctx, ev.title, dx + 10, dy + 20, 164, { color: C.bone, lineHeight: 10, maxLines: 2 });
    px(ctx, dx + 10, dy + 40, 164, 1, withAlpha(C.slate, 0.5));
    font.drawWrapped(ctx, ev.body, dx + 10, dy + 46, 164, { color: C.mist, lineHeight: 10, maxLines: 9 });
    if (ev.note) {
      font.drawWrapped(ctx, `NOTE: ${ev.note}`, dx + 10, dy + 122, 164, { color: C.slate2, lineHeight: 9, maxLines: 2 });
    }
  }

  _drawControls(ctx) {
    const rows = [
      ['MOVE', 'WASD / ARROWS'],
      ['INTERACT', 'E'],
      ['FILTER / ACTION', 'SPACE'],
      ['HURRY', 'SHIFT'],
      ['PUZZLE PLAY / RESET', 'P / R'],
      ['HINT FROM PIP', 'H'],
      ['JOURNAL', 'TAB'],
      ['PAUSE', 'ESC'],
    ];
    let y = 54;
    for (const [k, v] of rows) {
      px(ctx, 32, y - 3, 128, 12, withAlpha(C.navy, 0.5));
      font.draw(ctx, k, 38, y, { color: C.cyan });
      font.draw(ctx, v, 172, y, { color: C.bone });
      y += 15;
    }
    px(ctx, 32, y + 2, 316, 1, withAlpha(C.slate, 0.5));
    font.draw(ctx, 'PIP will offer hints if you press H. Nothing is missable.', 32, y + 10, { color: C.mist });
    font.draw(ctx, 'The investigation saves automatically when you enter a room.', 32, y + 22, { color: C.steelLite });
  }
}
