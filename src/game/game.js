// GameScene: the playable station. Owns the room, player, PIP, mission state,
// overlays (dialogue / puzzles / journal / pause) and persistence.
import { Room } from './room.js';
import { ROOM_DEFS } from './rooms/index.js';
import { Player } from './player.js';
import { Pip } from './pip.js';
import { Dialogue } from './dialogue.js';
import { Hud } from './hud.js';
import { Discovery } from './screens/discovery.js';
import { JournalOverlay } from './screens/journal.js';
import { SettingsList } from './screens/settings.js';
import { PulsePuzzle } from './puzzles/pulse.js';
import { ComparePuzzle } from './puzzles/compare.js';
import { RhythmPuzzle } from './puzzles/rhythm.js';
import { EndingScene } from './screens/ending.js';
import { drawProp } from './props.js';
import { C, withAlpha } from '../art/palette.js';
import { px, hline, radialLight, fullScreenScanlines } from '../art/pixel.js';
import { font } from '../art/font.js';
import { writeSave } from '../core/save.js';
import { FLAVOR, EVIDENCE, ASSIGNMENT, LINES } from '../data/script.js';
import { Menu } from './menu.js';
import {
  currentMission,
  objectiveFor,
  isDoorOpen,
  doorLockLine,
  missionCard,
  MISSIONS,
} from './missions.js';

export class GameScene {
  constructor(app, opts = {}) {
    this.app = app;
    this.save = opts.save;
    this.fresh = !!opts.fresh;
    this.time = 0;
    this.mode = 'play';
    this.dialogue = new Dialogue();
    this.hud = new Hud();
    this.puzzle = null;
    this.discovery = null;
    this.journal = null;
    this.pause = null;
    this.pauseSettings = null;
    this.sequence = [];
    this.sequenceTimer = 0;
    this.camera = { x: 0, y: 0 };
    this.shake = 0;
    this.roomFade = null;
    this.doorCooldown = 0;
    this.roomCard = null;
    this.banner = null;
    this.promptTarget = null;
    this.autoSaveT = 0;
    this.lastSavedAt = 0;
    this.hintCooldown = 0;
    this.triggered = new Set();
    this.finishtable = null;
    this.started = false;
  }

  get mission() {
    return currentMission(this.save);
  }

  enter(app) {
    const roomId = this.save.player.room in ROOM_DEFS ? this.save.player.room : 'airlock';
    this.room = new Room(ROOM_DEFS[roomId]);
    const p = this.save.player;
    let spawn = roomId === 'airlock' && !this.save.flags.visited_airlock ? this.room.def.start : { x: p.x, y: p.y, facing: p.facing };
    if (this.room.isSolidAt(spawn.x, spawn.y, 9, 6)) {
      spawn = { x: this.room.width / 2, y: this.room.height - 44, facing: 'down' };
    }
    this.player = new Player(spawn.x, spawn.y, spawn.facing || 'down');
    this.pip = new Pip(spawn.x + 18, spawn.y - 30);
    this.pip.snapTo(spawn.x + 18, spawn.y - 30);
    this.save.player.room = roomId;
    this.save.flags['visited_' + roomId] = true;
    this._snapCamera();
    app.audio.unlock();
    app.audio.setTheme(this.room.ambience);
    this.hud.promptAlpha = 0;
    this.started = true;
    if (this.save.flags.ending) this.save.mission = 'done';
    else if (this.mission) this.save.mission = this.mission.id;
    if (this.fresh) {
      this._openBriefing();
    } else {
      this.hud.toast('INVESTIGATION RESUMED', { accent: C.teal });
      this._checkRoomTriggers(true);
    }
    this._showRoomCard();
  }

  exit() {
    this._saveNow();
  }

  onSettingsChanged() {
    if (this.pauseSettings) this.pauseSettings.app = this.app;
  }

  // ---- persistence ------------------------------------------------------
  _saveNow(silent = true) {
    this.save.playtime = (this.save.playtime || 0) + (this.time - (this._lastPlaytimeStamp || 0));
    this._lastPlaytimeStamp = this.time;
    if (this.room) {
      this.save.player.room = this.room.id;
      this.save.player.x = Math.round(this.player.x);
      this.save.player.y = Math.round(this.player.y);
      this.save.player.facing = this.player.facing;
    }
    const ok = writeSave(this.save);
    if (ok) {
      this.lastSavedAt = this.time;
      if (!silent) this.hud.toast('INVESTIGATION SAVED', { accent: C.teal });
    } else if (!silent) {
      this.hud.toast('SAVE UNAVAILABLE — STORAGE BLOCKED', { accent: C.rose, life: 5 });
    }
    return ok;
  }

  _autosave(reason = '') {
    this._saveNow(true);
    if (reason) this.hud.toast('LOGGED: ' + reason, { accent: C.amber, life: 3 });
  }

  // ---- camera -----------------------------------------------------------
  _cameraTarget() {
    const lookX = { left: -10, right: 10 }[this.player.facing] || 0;
    const lookY = { up: -6, down: 8 }[this.player.facing] || 0;
    const vw = 384;
    const vh = 216;
    let tx = this.player.x + lookX - vw / 2;
    let ty = this.player.y - 18 + lookY - vh / 2;
    tx = Math.max(0, Math.min(this.room.width - vw, tx));
    ty = Math.max(0, Math.min(this.room.height - vh, ty));
    if (this.room.width < vw) tx = (this.room.width - vw) / 2;
    if (this.room.height < vh) ty = (this.room.height - vh) / 2;
    return { x: tx, y: ty };
  }

  _snapCamera() {
    const t = this._cameraTarget();
    this.camera.x = t.x;
    this.camera.y = t.y;
  }

  _updateCamera(dt) {
    const t = this._cameraTarget();
    const k = Math.min(1, dt * 4.2);
    this.camera.x += (t.x - this.camera.x) * k;
    this.camera.y += (t.y - this.camera.y) * k;
    this.camera.x = Math.round(this.camera.x * 4) / 4;
    this.camera.y = Math.round(this.camera.y * 4) / 4;
    this.shake = Math.max(0, this.shake - dt * 2.4);
  }

  _shake(amount = 3) {
    if (!this.app.settings.screenShake || this.app.settings.reducedMotion) return;
    this.shake = Math.max(this.shake, amount);
  }
  // ---- main loop --------------------------------------------------------
  update(dt, app, blocked) {
    if (blocked) return;
    this.time += dt;
    this.doorCooldown = Math.max(0, this.doorCooldown - dt);
    this.hintCooldown = Math.max(0, this.hintCooldown - dt);
    this.hud.update(dt);
    if (this.roomCard) {
      this.roomCard.t -= dt;
      if (this.roomCard.t <= 0) this.roomCard = null;
    }
    if (this.banner) {
      this.banner.t += dt;
      if (this.banner.t > this.banner.dur) this.banner = null;
    }

    if (this.roomFade) {
      this._updateRoomFade(dt);
      return;
    }
    if (this.discovery) {
      this.discovery.update(dt, app.input, app.audio);
      return;
    }
    if (this.puzzle) {
      if (app.input.wasPressed('hint')) this.puzzle.showHint?.();
      if (app.input.wasPressed('cancel') && !this.puzzle.solved) {
        app.audio.sfx('ui_back');
        this.hud.toast('TERMINAL CLOSED — PROGRESS NOT COMMITTED', { accent: C.mist, life: 3 });
        this._closePuzzle();
        return;
      }
      this.puzzle.update(dt, app.input, app.audio, app.settings);
      return;
    }
    if (this.pause) {
      this._updatePause(dt, app);
      return;
    }
    if (this.journal) {
      const journal = this.journal;
      journal.update(dt, app.input, app.audio);
      if (!journal.open) this.journal = null;
      return;
    }
    if (this.dialogue.open) {
      this.dialogue.update(dt, app.input, app.audio, app.settings);
      this.pip.update(dt, this.player, { speaking: this.dialogue.open, defaultMood: 'idle' });
      return;
    }
    if (this.mode === 'wait') {
      this.sequenceTimer -= dt;
      if (this.sequenceTimer <= 0) this._nextSequence();
      return;
    }

    this.mode = 'play';
    this.player.update(dt, app.input, this.room, { audio: app.audio });
    this.pip.update(dt, this.player, { speaking: false, defaultMood: this._ambientMood() });
    this._updateCamera(dt);

    if (app.input.wasPressed('pause')) {
      this._openPause();
      return;
    }
    if (app.input.wasPressed('archive')) {
      this._openJournal();
      return;
    }
    if (app.input.wasPressed('hint') && this.hintCooldown <= 0) {
      this._hint();
      return;
    }
    if (app.input.wasPressed('interact')) {
      if (this.promptTarget) this._interact(this.promptTarget);
      return;
    }
    this._checkDoors();
    this._updatePrompt();
  }

  _ambientMood() {
    if (this.room.id === 'reactor') return 'worry';
    if (this.save.flags.rhythm_restored) return 'think';
    return 'idle';
  }

  _updatePrompt() {
    const near = this.room.nearestInteractable(this.player.x, this.player.y, 30);
    this.promptTarget = near;
    this.hud.prompt = near ? near.label : null;
  }

  // ---- doors ------------------------------------------------------------
  _checkDoors() {
    if (this.doorCooldown > 0) return;
    const door = this.room.doorForTrigger(this.player.x, this.player.y);
    if (!door) return;
    if (!isDoorOpen(this.save, door.id)) {
      this.doorCooldown = 1.6;
      this._nudgeAwayFrom(door);
      this.dialogue.start(doorLockLine(door.id), { speaker: 'PIP', accent: C.amber, title: 'ACCESS DENIED' });
      this.app.audio.sfx('locked');
      return;
    }
    this._beginRoomFade(door);
  }

  _nudgeAwayFrom(door) {
    if (door.side === 'north') this.player.setPosition(this.player.x, this.room.wallH + 26, 'down');
    else if (door.side === 'south') this.player.setPosition(this.player.x, this.room.height - 34, 'up');
    else if (door.side === 'west') this.player.setPosition(44, this.player.y, 'right');
    else this.player.setPosition(this.room.width - 44, this.player.y, 'left');
  }

  _beginRoomFade(door) {
    this.roomFade = { t: 0, phase: 'out', door };
    this.doorCooldown = 2;
    this.app.audio.sfx('door');
    this.player.vx = 0;
    this.player.vy = 0;
  }

  _updateRoomFade(dt) {
    const f = this.roomFade;
    f.t += dt;
    if (f.phase === 'out' && f.t >= 0.34) {
      f.phase = 'in';
      f.t = 0;
      this._changeRoom(f.door);
    } else if (f.phase === 'in' && f.t >= 0.36) {
      this.roomFade = null;
    }
  }
  _changeRoom(door) {
    const def = ROOM_DEFS[door.to];
    if (!def) return;
    this.room = new Room(def);
    const spawn = door.spawn || { x: 64, y: this.room.wallH + 60, facing: 'down' };
    this.player.setPosition(spawn.x, spawn.y, spawn.facing || 'down');
    this.pip.snapTo(spawn.x + (spawn.facing === 'left' ? -16 : 16), spawn.y - 28);
    this.camera = this._cameraTarget();
    this.camera.x = Math.round(this.camera.x);
    this.camera.y = Math.round(this.camera.y);
    this.save.player.room = door.to;
    this.save.player.x = Math.round(spawn.x);
    this.save.player.y = Math.round(spawn.y);
    this.save.flags['visited_' + door.to] = true;
    this.app.audio.setTheme(this.room.ambience);
    this.doorCooldown = 1.1;
    this._showRoomCard();
    this.hud.flashObjective();
    this._autosave();
    this._checkRoomTriggers(false);
  }

  _showRoomCard() {
    this.roomCard = { name: this.room.name, sub: this.room.sub, t: 2.8, max: 2.8 };
  }

  _showBanner(mission) {
    if (!mission) return;
    this.banner = {
      code: mission.code,
      title: mission.title,
      act: mission.act,
      objective: mission.objective,
      t: 0,
      dur: 4.2,
    };
    this.roomCard = null;
    this.app.audio.sfx('objective');
  }

  _checkRoomTriggers(initial) {
    const id = this.room.id;
    const flags = this.save.flags;
    const mission = this.mission;
    const once = (key, fn) => {
      if (flags[key]) return false;
      flags[key] = true;
      fn();
      return true;
    };
    if (id === 'signal_lab' && mission?.id === 'm1') {
      if (once('m1_entered', () => this._seq([{ dialogue: LINES.m1Brief }]))) return;
    }
    if (id === 'bio_lab' && mission?.id === 'm2') {
      if (once('m2_entered', () => this._seq([{ dialogue: LINES.m2Brief }]))) return;
    }
    if (id === 'archive' && mission?.id === 'm3') {
      if (once('m3_entered', () => this._seq([{ dialogue: LINES.m3Brief }]))) return;
    }
    if (id === 'reactor') {
      if (flags.rhythm_restored && !flags.core_arrived) {
        flags.core_arrived = true;
        this._seq([{ dialogue: LINES.coreArrival, opts: { accent: C.violet } }]);
        return;
      }
      if (initial && !flags.rhythm_restored) this.hud.toast('CORE HATCH SEALED', { accent: C.rose });
    }
    if (id === 'ops' && !flags.ops_arrived) {
      flags.ops_arrived = true;
    }
  }

  // ---- sequences --------------------------------------------------------
  _seq(steps) {
    this.sequence = steps.slice();
    this.mode = 'sequence';
    this._nextSequence();
  }

  _nextSequence() {
    const step = this.sequence.shift();
    if (!step) {
      this.mode = 'play';
      return;
    }
    if (typeof step === 'function') {
      step();
      this._nextSequence();
      return;
    }
    if (step.fn) step.fn();
    if (step.wait) {
      this.mode = 'wait';
      this.sequenceTimer = step.wait;
      return;
    }
    if (step.dialogue) {
      this.mode = 'dialogue';
      this.dialogue.start(step.dialogue, {
        speaker: step.speaker || 'PIP',
        accent: step.accent || C.cyan,
        title: step.title || null,
        onClose: () => this._nextSequence(),
      });
      return;
    }
    if (step.discovery) {
      this.mode = 'discovery';
      this.discovery = new Discovery({
        ...step.discovery,
        audio: this.app.audio,
        onClose: () => {
          this.discovery = null;
          this._nextSequence();
        },
      });
      this.app.audio.sfx(step.discovery.kind === 'brief' ? 'terminal' : 'discovery');
      this._shake(2);
      return;
    }
    this._nextSequence();
  }

  _openBriefing() {
    this.mode = 'discovery';
    this.discovery = new Discovery({
      kind: 'brief',
      title: 'INCOMING ASSIGNMENT',
      subtitle: 'LUMEN NETWORK · FIELD OFFICE',
      tag: '07-L',
      pages: ASSIGNMENT.map((p, i) => ({
        title: i === 0 ? 'INCOMING ASSIGNMENT' : i === 1 ? 'OPERATING NOTES' : 'AUTHORIZATION',
        subtitle: i === 0 ? 'STATION 07 · THE SILENCE' : 'FIELD OFFICE',
        body: p.text,
      })),
      accent: C.teal,
      audio: this.app.audio,
      onClose: () => {
        this.discovery = null;
        this._seq([
          { dialogue: LINES.pipIntro, opts: { accent: C.cyan } },
          () => {
            this.save.flags.intro_done = true;
            this._autosave();
            this.hud.toast('PIP ONLINE · UPLINK STABLE', { accent: C.cyan, life: 4 });
            this.hud.flashObjective();
            if (this.mission) this._showBanner(this.mission);
          },
        ]);
      },
    });
    this.app.audio.sfx('power');
  }
  // ---- interaction ------------------------------------------------------
  _interact(target) {
    const id = target.id;
    this.app.audio.sfx('ui_confirm', { volume: 0.5 });
    if (id === 'sig_terminal') return this._missionTerminal('m1', 'pulse', LINES.m1Warm, 'TERMINAL 1');
    if (id === 'bio_terminal') return this._missionTerminal('m2', 'compare', LINES.m2Warm, 'TERMINAL 2');
    if (id === 'arch_reader') return this._missionTerminal('m3', 'rhythm', LINES.m3Warm, 'TERMINAL 3');
    if (id === 'core_terminal') return this._coreTerminal();
    if (id === 'ops_power') return this._powerPanel();
    if (id === 'arch_shelf_a') return this._readRecord('E04');
    if (id === 'arch_shelf_b') return this._readRecord('E05');
    if (id === 'arch_shelf_c') return this._readRecord('E06');
    const pages = FLAVOR[id];
    if (pages) {
      this._seq([{ dialogue: pages }]);
      return;
    }
    this._seq([{ dialogue: [{ text: 'Nothing here responds.', mood: 'idle' }] }]);
  }

  _missionTerminal(missionId, kind, warmLines, title) {
    if (this.mission?.id !== missionId) {
      const done = this.save.flags[MISSIONS[missionId].flag];
      return this._seq([
        {
          dialogue: [
            done
              ? { text: 'This terminal has finished its work. The reconstructed signal is logged in your journal.', mood: 'idle' }
              : { text: 'The console is dormant. Whatever it was listening for has not happened yet.', mood: 'think' },
          ],
          title,
        },
      ]);
    }
    const warmKey = missionId + '_warmed';
    if (!this.save.flags[warmKey]) {
      this.save.flags[warmKey] = true;
      this._seq([{ dialogue: warmLines, title }, () => this._startPuzzle(kind)]);
    } else {
      this._startPuzzle(kind);
    }
  }

  _startPuzzle(kind) {
    const Klass = { pulse: PulsePuzzle, compare: ComparePuzzle, rhythm: RhythmPuzzle }[kind];
    if (!Klass) return;
    this.mode = 'puzzle';
    this.puzzleKind = kind;
    this.puzzle = new Klass(this.app);
    this.puzzle.onFinish = () => this._puzzleSolved(kind);
    this.pip.setMood('think');
    this.app.audio.sfx('terminal');
    this.player.vx = 0;
    this.player.vy = 0;
  }

  _closePuzzle() {
    this.puzzle = null;
    this.mode = 'play';
    this.doorCooldown = 0.4;
    this.app.audio.sfx('ui_back');
  }

  _puzzleSolved(kind) {
    const map = {
      pulse: {
        flag: 'pulse_restored',
        evidence: 'E01',
        mission: 'm1',
        lines: LINES.m1Solved,
        next: 'EAST BULKHEAD UNLOCKED · BIOLOGICAL RESEARCH',
      },
      compare: {
        flag: 'compare_restored',
        evidence: 'E02',
        mission: 'm2',
        lines: LINES.m2Solved,
        next: 'NORTH BULKHEAD UNLOCKED · THE ARCHIVE',
      },
      rhythm: {
        flag: 'rhythm_restored',
        evidence: 'E03',
        mission: 'm3',
        lines: LINES.m3Solved,
        next: 'CORE HATCH UNLOCKED · THE LUMEN CORE',
      },
    }[kind];
    if (!map) return;
    this.puzzle = null;
    this.mode = 'play';
    this.save.flags[map.flag] = true;
    this.save.mission = this.mission?.id || 'm4';
    const ev = EVIDENCE[map.evidence];
    if (!this.save.evidence.includes(map.evidence)) this.save.evidence.push(map.evidence);
    this._shake(3);
    this._seq([
      {
        discovery: {
          kind: 'evidence',
          title: ev.title,
          subtitle: ev.source,
          tag: ev.id,
          body: ev.body,
          accent: C.amber,
        },
      },
      () => {
      },
      { dialogue: map.lines },
      () => {
        this.hud.toast(map.next, { accent: C.cyan, life: 5 });
        this.hud.flashObjective();
        if (this.mission) this._showBanner(this.mission);
        this.pip.setMood('happy', 3);
        this._autosave();
      },
    ]);
  }
  _readRecord(id) {
    const ev = EVIDENCE[id];
    const has = this.save.evidence.includes(id);
    const key = { E04: 'arch_shelf_a', E05: 'arch_shelf_b', E06: 'arch_shelf_c' }[id];
    const pages = FLAVOR[key] || [];
    this._seq([
      { dialogue: pages },
      () => {
        if (!has && ev) {
          this.save.evidence.push(id);
          this.app.audio.sfx('record');
          this.hud.toast(`RECORD LOGGED · ${ev.title}`, { accent: C.amber, life: 4 });
          this._autosave();
        }
      },
    ]);
  }

  _powerPanel() {
    if (this.save.flags.power_rerouted) {
      return this._seq([
        { dialogue: [{ text: 'Auxiliary power is already routed. The deck is as awake as it is going to get.', mood: 'idle' }] },
      ]);
    }
    this._seq([
      { dialogue: FLAVOR.ops_power },
      {
        dialogue: [
          {
            text: 'Rerouting... there. Lights in the east corridor. I forgot how much I disliked the dark.',
            mood: 'happy',
            choices: [
              { label: 'LEAVE IT ROUTED', action: () => this._applyPower() },
              {
                label: 'KEEP IT DARK',
                action: () => this._seq([{ dialogue: [{ text: 'Understood. The dark is quieter, I suppose.', mood: 'idle' }] }]),
              },
            ],
          },
        ],
      },
    ]);
  }

  _applyPower() {
    this.save.flags.power_rerouted = true;
    this.room.lights = this.room.lights.map((l) => ({ ...l, alpha: Math.min(0.28, (l.alpha ?? 0.1) + 0.04) }));
    this.hud.toast('AUXILIARY POWER RESTORED', { accent: C.cyan, life: 4 });
    this.app.audio.sfx('power');
    this._autosave();
    this._seq([{ dialogue: [{ text: 'There. The station feels less like a tomb already.', mood: 'happy' }] }]);
  }

  _coreTerminal() {
    if (!this.save.flags.rhythm_restored) {
      return this._seq([{ dialogue: doorLockLine('ops_reactor'), accent: C.amber }]);
    }
    if (this.save.flags.ending) {
      return this._seq([{ dialogue: [{ text: 'The interface is dark. The decision has already been made.', mood: 'idle' }] }]);
    }
    this._seq([
      { dialogue: LINES.coreInterface, opts: { accent: C.violet } },
      () => {
        this.mode = 'ending';
        this._saveNow();
        this.app.changeScene(() => new EndingScene(this.app, {
          onChoose: (ending) => {
            this.save.flags.ending = true;
            this.save.ending = ending;
            this.save.mission = 'done';
            this.save.flags['ending_' + ending] = true;
            if (!this.save.evidence.includes('E07')) this.save.evidence.push('E07');
            writeSave(this.save);
          },
        }), { type: 'pixel', sound: 'ending', out: 0.8, in: 1.2 });
      },
    ]);
  }
  // ---- pause & journal --------------------------------------------------
  _openPause() {
    this.mode = 'pause';
    this.pause = true;
    this.pausePage = 'root';
    this.app.audio.sfx('ui_back');
    this.pauseMenu = new Menu(
      [
        { label: 'RESUME INVESTIGATION', action: () => this._closePause() },
        { label: 'FIELD JOURNAL', action: () => { this._closePause(); this._openJournal(); } },
        { label: 'SETTINGS', action: () => this._openPauseSettings() },
        { label: 'SAVE RECORD', action: () => { this._saveNow(true); this.app.audio.sfx('save'); this.pauseNote = 'RECORD SAVED'; } },
        { label: 'RETURN TO TITLE', action: () => { this._saveNow(true); this.app.quitToTitle(); } },
      ],
      { initial: 0 }
    );
    this.pauseSettings = null;
    this.pauseNote = null;
  }

  _closePause() {
    this.pause = null;
    this.pauseMenu = null;
    this.pauseSettings = null;
    this.mode = 'play';
    this.doorCooldown = 0.5;
    this.app.audio.sfx('ui_back');
  }

  _openPauseSettings() {
    this.pausePage = 'settings';
    this.pauseSettings = new SettingsList(this.app, {
      compact: true,
      onBack: () => {
        this.pausePage = 'root';
        this.pauseSettings = null;
      },
      onControls: () => {
        this.pausePage = 'controls';
      },
    });
  }

  _updatePause(dt, app) {
    if (this.pausePage === 'settings') {
      this.pauseSettings.update(app.input, app.audio);
      return;
    }
    if (this.pausePage === 'controls') {
      if (app.input.wasPressed('cancel') || app.input.wasPressed('confirm')) {
        this.pausePage = 'settings';
        app.audio.sfx('ui_back');
      }
      return;
    }
    if (app.input.wasPressed('cancel')) {
      this._closePause();
      return;
    }
    this.pauseMenu.update(app.input, app.audio);
  }

  _openJournal() {
    this.journal = new JournalOverlay(this.app, this);
    this.journal.onClose = () => {
      this.journal = null;
      this.mode = 'play';
    };
    this.app.audio.sfx('terminal', { volume: 0.6 });
  }

  _hint() {
    this.hintCooldown = 1.6;
    if (this.puzzle) {
      this.puzzle.showHint?.();
      return;
    }
    const mission = this.mission;
    let pages;
    if (!mission) {
      pages = [{ text: 'The investigation is finished. The rest is record-keeping.', mood: 'idle' }];
    } else if (mission.id === 'm1') pages = LINES.m1Warm;
    else if (mission.id === 'm2') pages = LINES.m2Warm;
    else if (mission.id === 'm3') pages = LINES.m3Warm;
    else pages = [{ text: 'The core hatch is south of the hub. Whatever waits down there already knows you are coming.', mood: 'worry' }];
    this.app.audio.sfx('hint');
    this._seq([{ dialogue: pages, title: 'PIP · HINT' }]);
  }
  // ---- drawing ----------------------------------------------------------
  draw(ctx, app) {
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 2 : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 2 : 0;
    const cam = { x: Math.round(this.camera.x + shakeX), y: Math.round(this.camera.y + shakeY) };

    this.room.drawBase(ctx, cam, this.time, { doorStates: this._doorStates() });
    this._drawEntities(ctx, cam);
    this.room.drawAir(ctx, cam, this.time);
    this.room.drawAbove(ctx, cam, this.time);
    this._drawAtmosphere(ctx, app);
    if (!this.discovery && !this.puzzle && !this.journal && !this.pause) this._drawHud(ctx, app);

    if (this.discovery) this.discovery.draw(ctx, app);
    if (this.puzzle) this.puzzle.draw(ctx);
    if (this.dialogue.open) this.dialogue.draw(ctx, this);
    if (this.journal) this.journal.draw(ctx, app);
    if (this.pause) this._drawPause(ctx, app);
    if (this.banner && !this.discovery && !this.puzzle && !this.journal && !this.pause) this._drawBanner(ctx);
    if (this.roomCard && !this.banner && !this.discovery && !this.puzzle && !this.journal && !this.pause) this._drawRoomCard(ctx);
    if (this.roomFade) this._drawRoomFade(ctx);
  }

  _doorStates() {
    const out = {};
    for (const d of this.room.doors) out[d.id] = isDoorOpen(this.save, d.id) ? 'open' : 'locked';
    return out;
  }

  _drawEntities(ctx, cam) {
    const t = this.time;
    const items = [];
    for (const p of this.room.props) {
      items.push({
        y: p.y,
        draw: () => {
          const opts = { ...(p.opts || {}) };
          if (p.id === 'core_body') opts.lit = true;
          drawProp(ctx, p.type, p.x - cam.x, p.y - cam.y, t, opts);
        },
        shadow: p.solidRect && !['window', 'vent', 'lamp', 'doorplate'].includes(p.type)
          ? { x: p.x + p.w / 2 - cam.x, y: p.y - cam.y, r: Math.max(7, p.w * 0.42) }
          : null,
      });
    }
    items.push({ y: this.player.y, draw: () => this.player.draw(ctx, cam), shadow: null });
    items.push({ y: this.pip.y + 4, draw: () => this.pip.draw(ctx, cam, this.app.settings.reducedMotion), shadow: null });
    items.sort((a, b) => a.y - b.y);
    for (const item of items) {
      if (item.shadow) {
        ctx.fillStyle = withAlpha(C.ink, 0.32);
        ctx.beginPath();
        ctx.ellipse(item.shadow.x, item.shadow.y, item.shadow.r, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      item.draw();
    }
  }

  _drawAtmosphere(ctx, app) {
    const g = ctx.createRadialGradient(192, 112, 90, 192, 108, 250);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(4,8,12,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 384, 216);
    if (this.save.flags.rhythm_restored) radialLight(ctx, 192, 210, 120, C.violet, 0.05);
  }

  _drawHud(ctx, app) {
    const mission = this.mission;
    const objective = objectiveFor(this.save, this.room.id);
    this.hud.drawChip(ctx, mission || { code: '✓' }, mission ? objective : 'Investigation complete', { time: this.time });
    if (this.promptTarget && !this.dialogue.open && !this.puzzle && !this.pause && !this.journal) {
      const sx = this.promptTarget.x - Math.round(this.camera.x);
      let sy = this.promptTarget.y - Math.round(this.camera.y) - 24;
      const playerScreen = this.player.y - Math.round(this.camera.y);
      sy = Math.min(sy, playerScreen - 46);
      sy = Math.max(30, sy);
      if (app.settings.highlightInteractables) this.hud.drawScanBracket(ctx, sx - 11, sy + 3, 22, 16, C.amber);
      this.hud.drawPrompt(ctx, this.promptTarget.label, sx, sy, { contrast: app.settings.highContrast });
    }
    this.hud.drawToasts(ctx);
    this.hud.drawFooter(ctx, { time: this.time });
    if (mission && mission.id !== 'm4' && this.room.id === 'ops') {
      const sym = { m1: '◀', m2: '▶', m3: '▲' }[mission.id];
      if (sym) {
        const pulse = 0.4 + 0.3 * Math.sin(this.time * 2.4);
        font.draw(ctx, sym, 192, 62, { color: withAlpha(C.amber, pulse), align: 'center' });
      }
    }
  }

  _drawBanner(ctx) {
    const b = this.banner;
    const fadeIn = Math.min(1, b.t * 3);
    const fadeOut = Math.min(1, (b.dur - b.t) * 2);
    const alpha = Math.max(0, Math.min(fadeIn, fadeOut));
    const slide = Math.round((1 - fadeIn) * -14);
    ctx.globalAlpha = alpha;
    const w = 268;
    const x = 192 - w / 2;
    const y = 42 + slide;
    px(ctx, x, y, w, 44, withAlpha(C.ink, 0.9));
    px(ctx, x, y, w, 1, withAlpha(C.amber, 0.8));
    px(ctx, x, y + 43, w, 1, withAlpha(C.teal, 0.4));
    px(ctx, x, y, 3, 44, C.amber);
    font.draw(ctx, b.act, x + 12, y + 7, { color: C.steelLite });
    font.draw(ctx, b.code + ' · ' + b.title, x + 12, y + 17, { color: C.amberLite });
    px(ctx, x + 12, y + 27, w - 24, 1, withAlpha(C.slate, 0.6));
    font.draw(ctx, b.objective, x + 12, y + 31, { color: C.bone });
    ctx.globalAlpha = 1;
  }

  _drawRoomCard(ctx) {
    const card = this.roomCard;
    const a = Math.min(1, card.t * 1.4) * Math.min(1, (card.max - card.t) * 4);
    ctx.globalAlpha = Math.max(0, a);
    const w = Math.min(220, Math.max(150, font.measure(card.name, 1) + 30));
    const x = 8;
    const y = 24;
    px(ctx, x, y, w, 22, withAlpha(C.ink, 0.82));
    px(ctx, x, y, w, 1, withAlpha(C.amber, 0.6));
    px(ctx, x, y + 21, w, 1, withAlpha(C.teal, 0.3));
    px(ctx, x, y, 2, 22, C.amber);
    font.draw(ctx, card.name, x + 8, y + 4, { color: C.bone });
    font.draw(ctx, card.sub || '', x + 8, y + 13, { color: C.steelLite });
    ctx.globalAlpha = 1;
  }

  _drawRoomFade(ctx) {
    const f = this.roomFade;
    const a = f.phase === 'out' ? Math.min(1, f.t / 0.34) : 1 - Math.min(1, f.t / 0.36);
    ctx.globalAlpha = a;
    px(ctx, 0, 0, 384, 216, C.ink);
    ctx.globalAlpha = 1;
  }

  _drawPause(ctx, app) {
    px(ctx, 0, 0, 384, 216, withAlpha(C.ink, 0.78));
    const x = 26;
    const y = 18;
    const w = 332;
    const h = 182;
    px(ctx, x + 2, y + 3, w, h, withAlpha(C.ink, 0.7));
    px(ctx, x, y, w, h, C.ink);
    px(ctx, x + 1, y + 1, w - 2, h - 2, C.slate);
    px(ctx, x + 2, y + 2, w - 4, h - 4, withAlpha(C.navy, 0.98));
    hline(ctx, x + 3, y + 2, w - 6, withAlpha(C.amber, 0.75));
    hline(ctx, x + 3, y + h - 3, w - 6, withAlpha(C.teal, 0.35));
    font.draw(ctx, 'INVESTIGATION PAUSED', x + 12, y + 10, { color: C.amberLite });
    const mission = this.mission;
    font.draw(ctx, mission ? `${mission.code} · ${mission.title}` : 'ALL MISSIONS COMPLETE', x + 12, y + 24, {
      color: C.cyan,
    });
    font.drawWrapped(ctx, objectiveFor(this.save, this.room.id), x + 12, y + 36, 190, {
      color: C.mist,
      lineHeight: 10,
      maxLines: 2,
    });
    px(ctx, x + 10, y + 56, 196, 1, withAlpha(C.slate, 0.5));

    if (this.pausePage === 'settings') {
      this.pauseSettings.draw(ctx, x + 16, y + 66, 300);
    } else if (this.pausePage === 'controls') {
      font.draw(ctx, 'OPERATOR CONTROLS', x + 14, y + 66, { color: C.cyan });
      const rows = [
        ['MOVE', 'WASD / ARROWS'],
        ['INTERACT', 'E'],
        ['FILTER / ACTION', 'SPACE'],
        ['HURRY', 'SHIFT'],
        ['JOURNAL', 'TAB'],
        ['HINT', 'H'],
      ];
      rows.forEach(([k, v], i) => {
        font.draw(ctx, k, x + 14, y + 82 + i * 11, { color: C.steelLite });
        font.draw(ctx, v, x + 120, y + 82 + i * 11, { color: C.bone });
      });
      font.draw(ctx, 'ESC BACK', x + 14, y + 158, { color: C.slate2 });
    } else {
      this.pauseMenu.draw(ctx, x + 14, y + 66, { itemHeight: 14, width: 200 });
      const rx = x + 236;
      px(ctx, rx, y + 62, 78, 96, withAlpha(C.deep, 0.8));
      font.draw(ctx, 'RECORD', rx + 6, y + 68, { color: C.steelLite });
      font.draw(ctx, `${this.save.evidence.length}/7 EVIDENCE`, rx + 6, y + 80, { color: C.mist });
      font.draw(ctx, 'PLAYTIME', rx + 6, y + 94, { color: C.steelLite });
      const mins = Math.floor(this.save.playtime / 60);
      font.draw(ctx, `${mins}m ${Math.floor(this.save.playtime % 60)}s`, rx + 6, y + 104, { color: C.bone });
      font.draw(ctx, 'SAVED', rx + 6, y + 118, { color: C.steelLite });
      const ago = Math.max(0, Math.floor(this.time - this.lastSavedAt));
      font.draw(ctx, this.lastSavedAt ? `${ago}s AGO` : '—', rx + 6, y + 128, { color: C.mist });
      font.draw(ctx, 'AUTO', rx + 6, y + 142, { color: C.steelLite });
      font.draw(ctx, 'EVERY ROOM', rx + 6, y + 150, { color: C.teal });
    }
    if (this.pauseNote) font.draw(ctx, this.pauseNote, x + 12, y + h - 16, { color: C.greenLite });
    font.draw(ctx, 'E · SELECT    ESC · RESUME', 192, 194, { color: C.slate2, align: 'center' });
  }
}
// END
