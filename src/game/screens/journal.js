// The Journal: mission status, station map, evidence archive and controls.
// Drawn as a field tablet, not a web page.
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, vline, dashedHLine } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import { EVIDENCE } from '../../data/script.js';
import { signalStates, memoryLink } from '../../data/signals.js';
import {
  LOCATIONS,
  LOCATION_BY_ID,
  isLocationUnlocked,
  levelFor,
  ACHIEVEMENTS,
} from '../../data/network.js';
import { contractOffers } from '../../data/investigations.js';
import { MISSIONS, MISSION_ORDER, currentMission, objectiveFor } from '../missions.js';

const TABS = ['MISSION', 'EVIDENCE', 'SIGNALS', 'NETWORK', 'JOBS', 'CONTROLS'];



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

  jobOffers() {
    return contractOffers(this.game.save);
  }

  networkSelection() {
    return LOCATIONS[this.sel] || null;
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
      this._focusTab();
      audio?.sfx('ui_move');
    }
    if (input.wasPressed('left')) {
      this.tab = (this.tab + TABS.length - 1) % TABS.length;
      this.sel = 0;
      this._focusTab();
      audio?.sfx('ui_move');
    }
    const offers = this.jobOffers();
    const count =
      this.tab === 1
        ? this.evidenceList().length
        : this.tab === 2
          ? signalStates(this.game.save).length
          : this.tab === 3
            ? LOCATIONS.length
            : this.tab === 4
              ? this.game.activeContract
                ? 1
                : offers.length
              : 0;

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

    if (this.tab === 3 && input.wasPressed('advance')) {
      this.game.buyScanner();
    }

    if (input.wasPressed('interact') || input.wasPressed('confirm')) {
      if (this.tab === 3) {
        const loc = LOCATIONS[this.sel];
        if (loc && isLocationUnlocked(this.game.save, loc.id)) {
          audio?.sfx('ui_confirm');
          this.game.travelTo(loc.id);
        } else {
          audio?.sfx('deny');
          this.flash = 1;
        }
      } else if (this.tab === 4) {
        if (this.game.activeContract) {
          this.tab = 3;
          const idx = LOCATIONS.findIndex((l) => l.id === this.game.activeContract.room);
          this.sel = Math.max(0, idx);
          audio?.sfx('ui_confirm');
        } else {
          const offer = offers[this.sel];
          if (offer && this.game.acceptContract(offer)) audio?.sfx('ui_confirm');
          else audio?.sfx('deny');
        }
      }
    }
  }

  _focusTab() {
    if (this.tab === 3) {
      const active = this.game.activeContract;
      const wanted = active?.room || this.game.room?.id;
      const idx = LOCATIONS.findIndex((l) => l.id === wanted);
      this.sel = Math.max(0, idx);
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
      const x = 18 + i * 57;
      const sel = i === this.tab;
      px(ctx, x, 27, 54, 12, sel ? withAlpha(C.amber, 0.16) : withAlpha(C.navy, 0.5));
      if (sel) px(ctx, x, 27, 54, 1, C.amber);
      font.draw(ctx, tab, x + 27, 30, { color: sel ? C.amberLite : C.steelLite, align: 'center' });
    });
    hline(ctx, 18, 40, 348, withAlpha(C.slate, 0.5));

    if (this.tab === 0) this._drawMission(ctx);
    else if (this.tab === 1) this._drawEvidence(ctx);
    else if (this.tab === 2) this._drawSignals(ctx);
    else if (this.tab === 3) this._drawNetwork(ctx);
    else if (this.tab === 4) this._drawJobs(ctx);
    else this._drawControls(ctx);

    const hint =
      this.tab === 3
        ? '↑ ↓ SELECT   E · TRAVEL   SPACE · SCANNER   ESC CLOSE'
        : this.tab === 4
          ? '↑ ↓ SELECT   E · ACCEPT / TRACK   ESC CLOSE'
          : '↑ ↓ SELECT    ← → SECTION    ESC CLOSE';
    font.draw(ctx, hint, 192, 200, { color: C.slate2, align: 'center' });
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

  _drawNetwork(ctx) {
    const save = this.game.save;
    const current = this.game.room?.id;
    const active = this.game.activeContract;
    const lvl = levelFor(save.research?.xp || 0);
    font.draw(ctx, 'LUMEN NETWORK', 20, 48, { color: C.cyan });
    font.draw(ctx, `LV ${lvl} · ${save.research?.xp || 0} XP · ${save.research?.credits || 0} CR`, 364, 48, {
      color: C.steelLite,
      align: 'right',
    });

    const centres = Object.fromEntries(
      LOCATIONS.map((loc) => [loc.id, { x: loc.node.x + loc.node.w / 2, y: loc.node.y + loc.node.h / 2 }])
    );
    const edge = (a, b) => {
      const A = centres[a];
      const B = centres[b];
      if (!A || !B) return;
      const mx = Math.round((A.x + B.x) / 2);
      hline(ctx, Math.min(A.x, mx), A.y, Math.abs(mx - A.x) + 1, withAlpha(C.teal, 0.32));
      vline(ctx, mx, Math.min(A.y, B.y), Math.abs(B.y - A.y) + 1, withAlpha(C.teal, 0.32));
      hline(ctx, Math.min(mx, B.x), B.y, Math.abs(B.x - mx) + 1, withAlpha(C.teal, 0.32));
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

    const sel = LOCATIONS[Math.max(0, Math.min(LOCATIONS.length - 1, this.sel))];
    LOCATIONS.forEach((loc, i) => {
      const node = loc.node;
      const unlocked = isLocationUnlocked(save, loc.id);
      const visited = !!save.flags['visited_' + loc.id];
      const isCurrent = loc.id === current;
      const isSelected = i === this.sel;
      const isTarget = active?.room === loc.id;
      px(ctx, node.x, node.y, node.w, node.h, isCurrent ? withAlpha(C.amber, 0.2) : withAlpha(C.navy, unlocked ? 0.9 : 0.55));
      const line = isCurrent ? C.amber : unlocked ? (visited ? C.tealLite : C.steel) : C.slate;
      px(ctx, node.x, node.y, node.w, 1, line);
      px(ctx, node.x, node.y, 1, node.h, line);
      font.draw(ctx, loc.code, node.x + node.w / 2, node.y + 4, {
        color: isCurrent ? C.amberLite : unlocked ? C.bone : C.slate2,
        align: 'center',
      });
      if (isCurrent) px(ctx, node.x + 3, node.y + node.h - 5, 4, 2, C.amber);
      if (isTarget) px(ctx, node.x + node.w - 7, node.y + 3, 4, 3, Math.sin(this.time * 5) > 0 ? C.cyanBright : C.teal);
      if (!unlocked) font.draw(ctx, '×', node.x + node.w - 5, node.y + 4, { color: C.rose, align: 'right' });
      if (isSelected) {
        hline(ctx, node.x - 2, node.y - 2, node.w + 4, C.amberLite);
        hline(ctx, node.x - 2, node.y + node.h + 1, node.w + 4, C.amberLite);
        vline(ctx, node.x - 2, node.y - 2, node.h + 4, C.amberLite);
        vline(ctx, node.x + node.w + 1, node.y - 2, node.h + 4, C.amberLite);
      }
    });

    const unlocked = isLocationUnlocked(save, sel.id);
    const isCurrent = sel.id === current;
    px(ctx, 20, 152, 344, 34, withAlpha(C.navy, 0.86));
    px(ctx, 20, 152, 3, 34, unlocked ? (isCurrent ? C.amber : C.teal) : C.slate);
    font.draw(ctx, sel.name, 28, 156, { color: unlocked ? C.amberLite : C.slate2 });
    font.draw(ctx, sel.sub, 28, 165, { color: C.steelLite });
    const action = isCurrent
      ? 'CURRENT LOCATION'
      : unlocked
        ? 'E · TRAVEL'
        : `SEALED · ${sel.hint}`;
    font.draw(ctx, action, 356, 156, {
      color: isCurrent ? C.amber : unlocked ? C.cyan : C.rose,
      align: 'right',
      maxWidth: 196,
    });
    font.draw(ctx, active?.room === sel.id ? 'SURVEY TARGET MARKED' : `VISITED ${save.flags['visited_' + sel.id] ? 'YES' : 'NO'}`, 28, 175, {
      color: active?.room === sel.id ? C.cyanBright : C.slate2,
    });

    const scanner = save.upgrades?.includes('scanner');
    font.draw(ctx, `ACH ${save.achievements?.length || 0}/${ACHIEVEMENTS.length} · TX ${save.transmissions?.length || 0}`, 20, 190, {
      color: C.steelLite,
    });
    font.draw(ctx, scanner ? 'SCANNER ONLINE' : `SPACE · SCANNER 3 CR`, 364, 190, {
      color: scanner ? C.greenLite : save.research?.credits >= 3 ? C.amber : C.slate2,
      align: 'right',
    });
  }


  _drawJobs(ctx) {
    const save = this.game.save;
    const offers = this.jobOffers();
    const active = this.game.activeContract;
    const lvl = levelFor(save.research?.xp || 0);
    font.draw(ctx, 'INVESTIGATION BOARD', 20, 48, { color: C.cyan });
    font.draw(ctx, `LV ${lvl} · ${save.research?.credits || 0} CR`, 364, 48, {
      color: C.steelLite,
      align: 'right',
    });

    if (active) {
      const loc = LOCATION_BY_ID[active.room];
      px(ctx, 20, 58, 344, 90, withAlpha(C.navy, 0.86));
      px(ctx, 20, 58, 3, 90, C.amber);
      font.draw(ctx, 'ACTIVE FIELD INVESTIGATION', 30, 64, { color: C.amber });
      font.draw(ctx, active.title, 30, 76, { color: C.bone, maxWidth: 320 });
      font.draw(ctx, `${active.category} · ${loc?.name || active.room}`, 30, 88, { color: C.tealLite });
      font.draw(ctx, `DIFFICULTY ${active.difficulty}/4   +${active.xp} XP   +${active.credits} CR`, 30, 100, {
        color: C.steelLite,
      });
      font.drawWrapped(ctx, active.objective, 30, 114, 316, { color: C.mist, lineHeight: 9, maxLines: 3 });
      font.draw(ctx, 'SURVEY POINT MARKED ON THE NETWORK MAP', 30, 140, { color: C.cyanBright });
      font.draw(ctx, 'E · SHOW ON NETWORK', 356, 140, { color: C.cyan, align: 'right' });
    } else if (!offers.length) {
      font.draw(ctx, 'NO OPEN INVESTIGATIONS', 192, 92, { color: C.slate2, align: 'center' });
    } else {
      if (this.sel >= offers.length) this.sel = offers.length - 1;
      offers.forEach((offer, i) => {
        const y = 58 + i * 31;
        const selected = i === this.sel;
        const loc = LOCATION_BY_ID[offer.room];
        px(ctx, 20, y, 160, 28, selected ? withAlpha(C.amber, 0.14) : withAlpha(C.navy, 0.6));
        if (selected) px(ctx, 20, y, 2, 28, C.amber);
        font.draw(ctx, offer.title, 26, y + 4, { color: selected ? C.amberLite : C.bone, maxWidth: 148 });
        font.draw(ctx, offer.category, 26, y + 14, { color: C.steelLite, maxWidth: 120 });
        font.draw(ctx, loc?.code || '---', 174, y + 4, { color: C.tealLite, align: 'right' });
        font.draw(ctx, `D${offer.difficulty}`, 174, y + 14, { color: C.slate2, align: 'right' });
      });

      const offer = offers[this.sel];
      const loc = LOCATION_BY_ID[offer.room];
      px(ctx, 186, 58, 178, 120, withAlpha(C.navy, 0.86));
      px(ctx, 186, 58, 3, 120, C.teal);
      font.draw(ctx, offer.category, 196, 64, { color: C.cyan });
      font.draw(ctx, offer.title, 196, 76, { color: C.bone, maxWidth: 158 });
      font.draw(ctx, loc?.name || offer.room, 196, 88, { color: C.tealLite, maxWidth: 158 });
      font.draw(ctx, `DIFFICULTY ${offer.difficulty}/4`, 196, 100, { color: C.steelLite });
      font.drawWrapped(ctx, offer.objective, 196, 112, 158, { color: C.mist, lineHeight: 9, maxLines: 3 });
      font.draw(ctx, `+${offer.xp} XP   +${offer.credits} CR`, 196, 146, { color: C.amberLite });
      font.draw(ctx, 'E · ACCEPT', 356, 164, { color: C.cyan, align: 'right' });
    }

    const tx = save.transmissions || [];
    const last = tx[tx.length - 1];
    font.draw(ctx, `RECOVERED TRANSMISSIONS ${tx.length}`, 20, 178, { color: C.steelLite });
    if (last) font.draw(ctx, `"${last.message}"`, 20, 188, { color: C.amberLite, maxWidth: 250 });
    font.draw(ctx, `ACHIEVEMENTS ${save.achievements?.length || 0}/${ACHIEVEMENTS.length}`, 364, 188, {
      color: C.slate2,
      align: 'right',
    });
  }

  _drawSignals(ctx) {
    const list = signalStates(this.game.save);
    if (this.sel >= list.length) this.sel = list.length - 1;
    const listX = 20;
    const listY = 48;
    const cardW = 154;
    const cardH = 42;

    list.forEach((signal, i) => {
      const y = listY + i * 44;
      const sel = i === this.sel;
      px(ctx, listX, y, cardW, cardH, sel ? withAlpha(C.amber, 0.14) : withAlpha(C.navy, 0.55));
      if (sel) {
        px(ctx, listX, y, 2, cardH, C.amber);
        hline(ctx, listX + 2, y, cardW - 2, withAlpha(C.amber, 0.55));
      }
      font.draw(ctx, signal.code, listX + 6, y + 4, { color: signal.restored ? C.amber : C.slate2 });
      font.draw(ctx, signal.id, listX + 20, y + 4, { color: sel ? C.amberLite : signal.restored ? C.mist : C.slate2 });
      if (signal.restored) px(ctx, listX + cardW - 9, y + 5, 3, 3, C.greenLite);
      else font.draw(ctx, '×', listX + cardW - 8, y + 4, { color: C.rose, align: 'right' });
      const shortTitle = signal.title.length > 21 ? signal.title.slice(0, 20) + '…' : signal.title;
      font.draw(ctx, shortTitle, listX + 6, y + 15, { color: signal.restored ? C.bone : C.slate2 });
      px(ctx, listX + 6, y + 24, cardW - 12, 14, withAlpha(C.ink, 0.55));
      this._drawSignalTrace(ctx, signal.kind, listX + 8, y + 25, cardW - 16, 12, signal.restored);
    });

    const signal = list[this.sel];
    const dx = 182;
    const dy = 48;
    const dw = 182;
    px(ctx, dx, dy, dw, 136, withAlpha(C.navy, 0.85));
    px(ctx, dx, dy, dw, 1, withAlpha(C.amber, 0.55));
    px(ctx, dx, dy, 3, 136, signal.restored ? C.amber : C.slate);

    font.draw(ctx, `SIGNAL ${signal.id}`, dx + 10, dy + 7, { color: signal.restored ? C.amberLite : C.slate2 });
    font.draw(ctx, signal.restored ? 'RESTORED' : 'NOT HELD', dx + dw - 10, dy + 7, {
      color: signal.restored ? C.greenLite : C.rose,
      align: 'right',
    });
    font.draw(ctx, signal.source, dx + 10, dy + 17, { color: C.steelLite });
    const shortTitle = signal.title.length > 25 ? signal.title.slice(0, 24) + '…' : signal.title;
    font.draw(ctx, shortTitle, dx + 10, dy + 28, { color: signal.restored ? C.bone : C.slate2 });

    px(ctx, dx + 10, dy + 39, dw - 20, 38, withAlpha(C.ink, 0.55));
    this._drawSignalTrace(ctx, signal.kind, dx + 12, dy + 41, dw - 24, 34, signal.restored);

    if (signal.restored) {
      font.drawWrapped(ctx, signal.body, dx + 10, dy + 84, dw - 20, {
        color: C.mist,
        lineHeight: 9,
        maxLines: 2,
      });
      px(ctx, dx + 10, dy + 104, dw - 20, 1, withAlpha(C.slate, 0.5));
      font.draw(ctx, 'MEMORY LINK', dx + 10, dy + 108, { color: C.cyan });
      font.drawWrapped(ctx, signal.memory, dx + 10, dy + 117, dw - 20, {
        color: C.amberLite,
        lineHeight: 9,
        maxLines: 2,
      });
    } else {
      font.drawWrapped(
        ctx,
        `Restore trace ${signal.id} to add it to the signal memory.`,
        dx + 10,
        dy + 84,
        dw - 20,
        { color: C.slate2, lineHeight: 9, maxLines: 3 }
      );
      font.draw(ctx, 'RECORD EMPTY', dx + 10, dy + 112, { color: C.slate2 });
    }

    const link = memoryLink(list);
    const tone =
      link.tone === 'complete' ? C.cyanBright : link.tone === 'close' ? C.tealLite : link.tone === 'open' ? C.amber : C.slate2;
    font.draw(ctx, link.label, 192, 190, { color: tone, align: 'center' });

  }

  // Small pixel waveforms make the restored traces recognizable at a glance.
  _drawSignalTrace(ctx, kind, x, y, w, h, restored) {
    const mid = Math.round(y + h / 2);
    hline(ctx, x, mid, w, withAlpha(C.steel, 0.25));
    if (!restored) {
      dashedHLine(ctx, x + 2, mid, w - 4, withAlpha(C.slate, 0.55), 2, 3);
      px(ctx, x + w - 5, y + 1, 4, 4, withAlpha(C.rose, 0.7));
      px(ctx, x + w - 4, y + 2, 2, 2, C.ink);
      return;
    }
    const motion = this.app?.settings?.reducedMotion ? 0 : this.time;
    if (kind === 'pulse') {
      for (let i = 0; i < w; i++) {
        const u = i / (w - 1);
        let v = 0;
        for (const c of [0.16, 0.4, 0.64, 0.88]) {
          const d = u - c;
          v += Math.exp(-(d * d) / 0.0007);
        }
        const wobble = Math.sin(motion * 2.5 + i * 0.22) * 0.04;
        const yy = mid - Math.round(Math.min(1, v + wobble) * h * 0.42);
        px(ctx, x + i, yy, 1, 1, withAlpha(C.amber, 0.85));
        if (i % 4 === 0) px(ctx, x + i, Math.min(mid, yy + 1), 1, Math.max(1, mid - yy), withAlpha(C.amber, 0.12));
      }
    } else if (kind === 'compare') {
      for (let i = 0; i < w; i++) {
        const phase = i * 0.13 + motion * 1.2;
        const a = Math.sin(phase) * 0.8 + Math.sin(phase * 0.31 + 1.2) * 0.3;
        const b = Math.sin(phase - 0.85) * 0.46;
        px(ctx, x + i, mid - Math.round(a * h * 0.34), 1, 1, withAlpha(C.tealLite, 0.8));
        px(ctx, x + i, mid - Math.round(b * h * 0.34), 1, 1, withAlpha(C.amber, 0.72));
      }
    } else if (kind === 'rhythm') {
      const beats = new Set([0, 2, 5]);
      const slot = (w - 4) / 8;
      for (let i = 0; i < 8; i++) {
        const bx = Math.round(x + 2 + i * slot);
        if (beats.has(i)) {
          const pulse = Math.sin(motion * 3 + i) > 0 ? 1 : 0;
          px(ctx, bx, y + 3, Math.max(2, Math.round(slot) - 3), h - 6, withAlpha(C.amber, 0.55 + pulse * 0.2));
          px(ctx, bx, y + 3, Math.max(2, Math.round(slot) - 3), 1, C.amberLite);
        } else {
          px(ctx, bx, mid, Math.max(2, Math.round(slot) - 3), 1, withAlpha(C.steel, 0.45));
        }
      }
      if (!this.app?.settings?.reducedMotion) {
        const playhead = Math.round(x + 2 + ((motion * 3) % 8) * slot);
        vline(ctx, playhead, y + 1, h - 2, withAlpha(C.cyanBright, 0.45));
      }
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
