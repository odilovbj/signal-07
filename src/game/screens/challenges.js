// Challenge Hub — a thirty-deck archive of field simulations. Each deck mixes
// the three terminal puzzles, and every mission carries its own parameters so
// difficulty climbs deck by deck. The hub opens focused on the next mission to
// play, so one keypress launches the campaign.
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, radialLight } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import {
  CHALLENGE_ORDER,
  challengeForId,
  challengeIndex,
  challengeMissions,
  challengeProgressFor,
  challengeStarTotal,
  challengeCompletionBonus,
  isChallengeUnlocked,
  isMissionUnlocked,
  missionStarsFor,
  missionSummary,
  missionTag,
  nextMissionFor,
  totalChallengeMissions,
  totalChallengeStars,
  totalMissionCount,
} from '../challenges.js';

const ROWS = 7;
const ROW_H = 21;

function drawStar(ctx, x, y, filled, color) {
  const on = filled ? color : withAlpha(C.steel, 0.45);
  px(ctx, x + 1, y, 3, 1, on);
  px(ctx, x, y + 1, 5, 2, on);
  px(ctx, x + 1, y + 3, 3, 1, on);
  px(ctx, x, y + 4, 1, 1, on);
  px(ctx, x + 4, y + 4, 1, 1, on);
}

export class ChallengeScene {
  constructor(app, game) {
    this.app = app;
    this.game = game;
    this.save = game.save;
    this.time = 0;
    this.pane = 'list';
    this.challengeIndex = 0;
    this.missionIndex = 0;
    this.scroll = 0;
    this.notice = '';
    this.noticeT = 0;
    this.flash = 0;
    this.next = nextMissionFor(this.save);
    if (this.next) {
      this.challengeIndex = Math.max(0, challengeIndex(this.next.challengeId));
      this.missionIndex = Math.max(0, this.next.missionNum - 1);
      this.pane = 'missions';
    }
    this._scrollToSelection();
  }

  get challengeId() {
    return CHALLENGE_ORDER[this.challengeIndex];
  }

  get challenge() {
    return challengeForId(this.challengeId);
  }

  get missions() {
    return challengeMissions(this.challengeId);
  }

  get unlocked() {
    return isChallengeUnlocked(this.save, this.challengeId);
  }

  _scrollToSelection() {
    if (this.challengeIndex < this.scroll) this.scroll = this.challengeIndex;
    if (this.challengeIndex >= this.scroll + ROWS) this.scroll = this.challengeIndex - ROWS + 1;
    this.scroll = Math.max(0, Math.min(Math.max(0, CHALLENGE_ORDER.length - ROWS), this.scroll));
  }

  _say(text, color = C.amber) {
    this.notice = text;
    this.noticeColor = color;
    this.noticeT = 2.6;
  }

  _isNextMission(mission) {
    return !!this.next && this.next.challengeId === this.challengeId && this.next.missionNum === mission.missionNum;
  }

  update(dt, input, audio, blocked) {
    this.time += dt;
    if (this.noticeT > 0) this.noticeT -= dt;
    this.flash = Math.max(0, this.flash - dt);

    if (input.wasPressed('archive')) return { close: true };

    if (this.pane === 'list') {
      if (input.wasPressed('up')) {
        this.challengeIndex = (this.challengeIndex + CHALLENGE_ORDER.length - 1) % CHALLENGE_ORDER.length;
        this.missionIndex = 0;
        this._scrollToSelection();
        audio?.sfx('ui_move');
      }
      if (input.wasPressed('down')) {
        this.challengeIndex = (this.challengeIndex + 1) % CHALLENGE_ORDER.length;
        this.missionIndex = 0;
        this._scrollToSelection();
        audio?.sfx('ui_move');
      }
      if (input.wasPressed('left') || input.wasPressed('right')) {
        const dir = input.wasPressed('right') ? 1 : -1;
        this.challengeIndex = (this.challengeIndex + dir + CHALLENGE_ORDER.length) % CHALLENGE_ORDER.length;
        this.missionIndex = 0;
        this._scrollToSelection();
        audio?.sfx('ui_move');
      }
      if (input.wasPressed('cancel')) return { close: true };
      if (input.wasPressed('interact') || input.wasPressed('confirm')) {
        if (!this.unlocked) {
          audio?.sfx('locked');
          this._say('DECK SEALED · CLEAR THE PREVIOUS CHALLENGE', C.rose);
          this.flash = 0.4;
          return null;
        }
        this.missionIndex = Math.max(0, Math.min(this.missions.length - 1, this.missionIndex));
        this.pane = 'missions';
        audio?.sfx('terminal', { volume: 0.6 });
      }
      return null;
    }

    // mission pane
    if (input.wasPressed('up')) {
      this.missionIndex = (this.missionIndex + this.missions.length - 1) % this.missions.length;
      audio?.sfx('ui_move');
    }
    if (input.wasPressed('down')) {
      this.missionIndex = (this.missionIndex + 1) % this.missions.length;
      audio?.sfx('ui_move');
    }
    if (input.wasPressed('left') || input.wasPressed('cancel')) {
      this.pane = 'list';
      audio?.sfx('ui_back');
      return null;
    }
    if (input.wasPressed('interact') || input.wasPressed('confirm')) {
      const mission = this.missions[this.missionIndex];
      if (!mission) return null;
      if (!isMissionUnlocked(this.save, this.challengeId, mission.missionNum)) {
        audio?.sfx('locked');
        this._say('MISSION LOCKED · CLEAR THE PREVIOUS MISSION', C.rose);
        return null;
      }
      audio?.sfx('ui_confirm');
      return { launch: { challengeId: this.challengeId, missionNum: mission.missionNum } };
    }
    return null;
  }

  draw(ctx) {
    const t = this.time;
    px(ctx, 0, 0, 384, 216, C.ink);
    // backdrop grid
    for (let y = 30; y < 200; y += 12) px(ctx, 0, y, 384, 1, withAlpha(C.navy2, 0.45));
    for (let x = 0; x < 384; x += 24) px(ctx, x, 30, 1, 170, withAlpha(C.navy2, 0.35));
    radialLight(ctx, 192, 104, 220, C.cyan, 0.05);

    // header
    px(ctx, 0, 0, 384, 29, withAlpha(C.deep, 0.98));
    hline(ctx, 0, 28, 384, withAlpha(C.teal, 0.6));
    font.draw(ctx, 'S.U.D.O. CHALLENGE ARCHIVE', 12, 5, { color: C.cyanBright });
    font.draw(ctx, `${this.save.sudoPoints || 0} SUDO   ${this.save.gems || 0} GEMS`, 372, 5, {
      color: C.amberLite,
      align: 'right',
    });
    const progress = totalChallengeMissions(this.save);
    const total = totalMissionCount();
    const pct = Math.round((progress / Math.max(1, total)) * 100);
    font.draw(ctx, `${progress}/${total} MISSIONS`, 12, 15, { color: C.steelLite });
    font.draw(ctx, `30 DECKS · ${totalChallengeStars(this.save)} STARS`, 372, 15, {
      color: C.tealLite,
      align: 'right',
    });
    // campaign progress bar
    px(ctx, 12, 24, 360, 2, C.ink);
    px(ctx, 12, 24, Math.round(360 * (progress / Math.max(1, total))), 2, C.cyan);
    px(ctx, 12 + Math.round(360 * (progress / Math.max(1, total))), 23, 1, 4, C.cyanBright);

    this._drawList(ctx, t);
    this._drawDetail(ctx, t);

    // footer
    hline(ctx, 0, 199, 384, withAlpha(C.teal, 0.35));
    const hint =
      this.pane === 'list'
        ? '↑↓ SELECT   ←→ JUMP   E OPEN   ESC LEAVE'
        : '↑↓ MISSION   E LAUNCH   ← DECKS';
    if (this.noticeT > 0) {
      font.draw(ctx, this.notice, 12, 204, { color: this.noticeColor || C.amber });
    } else {
      font.draw(ctx, hint, 12, 204, { color: C.slate2 });
    }
    if (this.next) {
      const nextChallenge = challengeForId(this.next.challengeId);
      font.draw(ctx, `NEXT · ${nextChallenge.title} M${this.next.missionNum}`, 372, 204, {
        color: C.amberLite,
        align: 'right',
      });
    } else {
      font.draw(ctx, 'ALL 30 CHALLENGES CLEAR', 372, 204, { color: C.greenLite, align: 'right' });
    }
    if (this.flash > 0) {
      px(ctx, 0, 0, 384, 216, withAlpha(C.rose, this.flash * 0.25));
    }
  }

  _drawList(ctx, t) {
    const x = 10;
    const y = 34;
    const w = 180;
    const h = 162;
    px(ctx, x, y, w, h, withAlpha(C.navy, 0.85));
    px(ctx, x, y, w, 1, withAlpha(C.teal, 0.5));
    px(ctx, x, y, 2, h, withAlpha(C.teal, 0.5));
    font.draw(ctx, 'DECK', x + 6, y + 5, { color: C.steelLite });
    font.draw(ctx, 'PROGRESS', x + w - 6, y + 5, { color: C.steelLite, align: 'right' });
    hline(ctx, x + 4, y + 14, w - 8, withAlpha(C.slate, 0.6));

    for (let row = 0; row < ROWS; row++) {
      const idx = this.scroll + row;
      if (idx >= CHALLENGE_ORDER.length) break;
      const id = CHALLENGE_ORDER[idx];
      const ch = challengeForId(id);
      const cp = challengeProgressFor(this.save, id);
      const missions = challengeMissions(id);
      const unlocked = isChallengeUnlocked(this.save, id);
      const complete = cp.completedMissions.length >= missions.length;
      const sel = idx === this.challengeIndex;
      const ry = y + 18 + row * ROW_H;
      if (sel) {
        px(ctx, x + 3, ry - 1, w - 6, ROW_H - 2, withAlpha(this.pane === 'list' ? C.amber : C.cyan, 0.16));
        px(ctx, x + 3, ry - 1, 2, ROW_H - 2, this.pane === 'list' ? C.amber : C.cyan);
      }
      const numColor = complete ? C.greenLite : unlocked ? C.amber : C.slate2;
      font.draw(ctx, String(idx + 1).padStart(2, '0'), x + 7, ry + 2, { color: numColor });
      const titleColor = !unlocked ? C.slate2 : complete ? C.greenLite : C.bone;
      font.draw(ctx, ch.title, x + 27, ry + 2, { color: titleColor, maxWidth: 99 });
      const right = !unlocked ? 'LOCK' : `${cp.completedMissions.length}/${missions.length}`;
      font.draw(ctx, right, x + w - 6, ry + 2, {
        color: !unlocked ? C.slate2 : complete ? C.greenLite : C.amberLite,
        align: 'right',
      });
      // per-mission pips
      for (let m = 0; m < missions.length; m++) {
        const done = cp.completedMissions.includes(missions[m].id);
        px(ctx, x + 22 + m * 5, ry + 11, 3, 2, done ? C.tealLite : unlocked ? C.slate : C.navy2);
      }
      const stars = challengeStarTotal(this.save, id);
      const maxStars = missions.length * 3;
      const filledStars = Math.round((stars / Math.max(1, maxStars)) * 3);
      if (stars > 0) {
        for (let s = 0; s < 3; s++) {
          drawStar(ctx, x + w - 26 + s * 7, ry + 10, s < filledStars, C.amber);
        }
      }
      const isNextDeck = !!this.next && this.next.challengeId === id;
      if (isNextDeck) {
        const blink = 0.4 + 0.6 * Math.sin(t * 6);
        font.draw(ctx, '▶', x + w - 38, ry + 2, { color: withAlpha(C.cyanBright, blink) });
      }
    }

    // scrollbar
    if (CHALLENGE_ORDER.length > ROWS) {
      const trackH = 138;
      const thumb = Math.max(12, Math.round((ROWS / CHALLENGE_ORDER.length) * trackH));
      const pos = y + 18 + Math.round((this.scroll / (CHALLENGE_ORDER.length - ROWS)) * (trackH - thumb));
      px(ctx, x + w + 2, y + 18, 2, trackH, withAlpha(C.navy2, 0.9));
      px(ctx, x + w + 2, pos, 2, thumb, withAlpha(C.tealLite, 0.7));
    }
  }

  _drawDetail(ctx, t) {
    const x = 200;
    const y = 34;
    const w = 174;
    const h = 162;
    const ch = this.challenge;
    const cp = challengeProgressFor(this.save, this.challengeId);
    const missions = this.missions;
    const unlocked = this.unlocked;
    const selectedMission = missions[Math.min(this.missionIndex, missions.length - 1)];

    px(ctx, x, y, w, h, withAlpha(C.navy, 0.9));
    px(ctx, x, y, w, 1, withAlpha(C.amber, 0.6));
    px(ctx, x, y, 3, h, C.amber);
    font.draw(ctx, `CHALLENGE ${String(this.challengeIndex + 1).padStart(2, '0')}/30`, x + 9, y + 5, {
      color: C.steelLite,
    });
    font.draw(ctx, ch.title, x + 9, y + 16, { color: unlocked ? C.amberLite : C.slate2, maxWidth: w - 18 });
    font.draw(ctx, `${ch.act} · TIER ${ch.tier}`, x + 9, y + 27, { color: C.tealLite });
    const stars = challengeStarTotal(this.save, this.challengeId);
    const maxStars = Math.max(1, missions.length * 3);
    const filledStars = Math.round((stars / maxStars) * 3);
    if (stars > 0) {
      for (let s = 0; s < 3; s++) drawStar(ctx, x + w - 30 + s * 8, y + 25, s < filledStars, C.amber);
    }
    hline(ctx, x + 7, y + 36, w - 14, withAlpha(C.slate, 0.6));

    if (!unlocked) {
      font.draw(ctx, 'SEALED DECK', x + 9, y + 44, { color: C.rose });
      font.drawWrapped(ctx, 'Clear every mission in the previous challenge to open this archive.', x + 9, y + 56, w - 18, {
        color: C.mist,
        lineHeight: 10,
        maxLines: 3,
      });
      const prev = CHALLENGE_ORDER[this.challengeIndex - 1];
      if (prev) {
        const prevMissions = challengeMissions(prev);
        const prevCp = challengeProgressFor(this.save, prev);
        font.draw(ctx, `NEEDED: ${challengeForId(prev).title}`, x + 9, y + 96, { color: C.amberLite, maxWidth: w - 18 });
        font.draw(ctx, `${prevCp.completedMissions.length}/${prevMissions.length} CLEARED`, x + 9, y + 107, {
          color: C.steelLite,
        });
      }
      return;
    }

    // selected mission headline
    const showMission = this.pane === 'missions' && selectedMission;
    if (showMission) {
      const open = isMissionUnlocked(this.save, this.challengeId, selectedMission.missionNum);
      const isNext = this._isNextMission(selectedMission);
      const blink = open ? 0.6 + 0.4 * Math.sin(t * 5) : 1;
      font.draw(ctx, selectedMission.name, x + 9, y + 42, {
        color: open ? C.bone : C.slate2,
        maxWidth: 112,
      });
      font.draw(ctx, missionTag(selectedMission), x + w - 9, y + 42, {
        color: open ? C.tealLite : C.slate2,
        align: 'right',
      });
      font.draw(ctx, missionSummary(selectedMission), x + 9, y + 52, { color: C.steelLite, maxWidth: w - 18 });
      if (!open) {
        font.draw(ctx, 'MISSION LOCKED', x + 9, y + 63, { color: C.rose });
      } else {
        font.draw(ctx, isNext ? '▶ E · START NEXT' : 'E · LAUNCH', x + 9, y + 63, {
          color: withAlpha(isNext ? C.amberLite : C.cyanBright, blink),
        });
      }
    } else {
      font.draw(ctx, `MISSIONS ${cp.completedMissions.length}/${missions.length}`, x + 9, y + 44, {
        color: C.bone,
      });
      font.draw(ctx, `+${challengeCompletionBonus(ch, missions.length)} SUDO BONUS`, x + w - 9, y + 44, {
        color: C.amberLite,
        align: 'right',
      });
    }

    const rowH = missions.length >= 6 ? 10 : 11;
    const listY = showMission ? y + 72 : y + 56;
    missions.forEach((mission, i) => {
      const ry = listY + i * rowH;
      const done = cp.completedMissions.includes(mission.id);
      const open = isMissionUnlocked(this.save, this.challengeId, mission.missionNum);
      const sel = this.pane === 'missions' && i === this.missionIndex;
      const isNext = this._isNextMission(mission);
      if (sel) {
        px(ctx, x + 5, ry - 1, w - 10, rowH - 1, withAlpha(C.cyan, 0.16));
        px(ctx, x + 5, ry - 1, 2, rowH - 1, C.cyan);
      }
      font.draw(ctx, `M${mission.missionNum}`, x + 10, ry + 1, { color: open ? C.amber : C.slate2 });
      font.draw(ctx, missionTag(mission), x + 28, ry + 1, {
        color: !open ? C.slate2 : done ? C.greenLite : isNext ? C.cyanBright : C.mist,
        maxWidth: 92,
      });
      const st = missionStarsFor(this.save, mission.id);
      if (done) {
        for (let s = 0; s < 3; s++) drawStar(ctx, x + w - 36 + s * 8, ry + 2, st > s, C.amber);
      } else if (!open) {
        font.draw(ctx, 'LOCK', x + w - 9, ry + 1, { color: C.slate2, align: 'right' });
      } else if (isNext) {
        font.draw(ctx, 'NEXT', x + w - 9, ry + 1, { color: C.cyanBright, align: 'right' });
      } else {
        font.draw(ctx, 'OPEN', x + w - 9, ry + 1, { color: C.tealLite, align: 'right' });
      }
    });

    const footY = y + h - 22;
    hline(ctx, x + 7, footY - 4, w - 14, withAlpha(C.slate, 0.5));
    font.draw(ctx, 'GEMS DROP AT RANDOM', x + 9, footY, { color: C.violetLite });
    font.draw(ctx, 'SUDO BY TIME + ACCURACY', x + 9, footY + 9, { color: C.slate2 });
  }
}
