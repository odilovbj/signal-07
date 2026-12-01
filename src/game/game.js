// GameScene: the playable station. Owns the room, player, PIP, mission state,
// overlays (dialogue / puzzles / journal / pause) and persistence.
import { Room } from './room.js';
import { ROOM_DEFS } from './rooms/index.js';
import { Player, outfitFor } from './player.js';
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
import { px, hline, radialLight, fullScreenScanlines, circleRing } from '../art/pixel.js';
import { font } from '../art/font.js';
import { writeSave } from '../core/save.js';
import { FLAVOR, EVIDENCE, ASSIGNMENT, LINES, HINT_TIERS } from '../data/script.js';
import {
  LOCATION_BY_ID,
  isLocationUnlocked,
  addResearch,
  syncAchievements,
  levelFor,
} from '../data/network.js';
import { SURVEY_POINTS, transmissionFor } from '../data/investigations.js';

import { Menu } from './menu.js';
import {
  currentMission,
  objectiveFor,
  isDoorOpen,
  doorLockLine,
  missionCard,
  MISSIONS,
} from './missions.js';
import {
  CHALLENGES,
  CHALLENGE_ORDER,
  challengeForId,
  challengeMissions,
  challengeProgressFor,
  isChallengeUnlocked,
  isChallengeComplete,
  isMissionUnlocked,
  nextLockedChallenge,
  nextMissionAfter,
  missionSummary,
  totalChallengeMissions,
  totalChallengeStars,
  challengeCompletionBonus,
  challengeStarTotal,
  totalMissionCount,
  computeSudoBreakdown,
  computeSudoReward,
  computeStars,
} from './challenges.js';
import { ShopScene } from './screens/shop.js';
import { ChallengeScene } from './screens/challenges.js';

export class GameScene {
  constructor(app, opts = {}) {
    this.app = app;
    this.save = opts.save;
    this.fresh = !!opts.fresh;
    this.time = 0;
    this.mode = 'play';
    this.dialogue = new Dialogue();
    this.dialogue.voice = app.speech;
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
    this.hintLevels = {};
    this.resonance = null;
    this.ambientTimer = 6;
    this.lastInteractPan = 0;
    this.triggered = new Set();
    this.finishtable = null;
    this.started = false;
    // NEW: Notes system (floating notes above PIP / on-screen notes)
    this.notes = []; // { text, x, y, t, life, color, mood }
    this.noteTimer = 0;
    // NEW: Gem spawning
    this.gemTimer = 0;
    this.gems = []; // { x, y, t, life, collected }
    // NEW: Challenge mission state
    this.challengeMode = false;
    this.activeChallenge = null;
    this.activeChallengeMission = null;
    this.challengeStartTime = 0;
    // NEW: Shop
    this.shop = null;
    this.challengeHub = null;
    this.pendingOpen = opts.open || null;
    this.pendingOpenT = this.pendingOpen ? 0.5 : 0;
    this.chain = null;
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
    this.pip.setSkin(this.save.selectedPipSkin || 'default');
    this.player.setOutfit(outfitFor(this.save.selectedSkin, this.save.selectedCharacter));
    this.gemTimer = Number(this.save.gemSpawnTimers?.[roomId]) || 0;
    this.save.player.room = roomId;
    this.save.flags['visited_' + roomId] = true;
    this._snapCamera();
    app.audio.unlock();
    app.audio.setTheme(this.room.ambience);
    app.audio.setAmbience(this._ambienceProfile());
    this.ambientTimer = 5 + Math.random() * 5;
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
      if (!this.save.gemSpawnTimers) this.save.gemSpawnTimers = {};
      this.save.gemSpawnTimers[this.room.id] = Math.max(0, Math.round(this.gemTimer || 0));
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

    if (this.pendingOpen) {
      this.pendingOpenT -= dt;
      const clear = !this.dialogue.open && !this.discovery && !this.puzzle && !this.roomFade && !this.resonance;
      if (this.pendingOpenT <= 0 && clear) {
        const which = this.pendingOpen;
        this.pendingOpen = null;
        if (which === 'challenges') this._openChallengeHub();
        else if (which === 'shop') this._openShop();
        if (this.challengeHub || this.shop) return;
      }
    }

    if (this.roomFade) {
      this._updateRoomFade(dt);
      return;
    }
    if (this.resonance) {
      this._updateResonance(dt);
      return;
    }
    if (this.discovery) {
      this.discovery.update(dt, app.input, app.audio);
      return;
    }
    if (this.challengeHub) {
      const result = this.challengeHub.update(dt, app.input, app.audio);
      if (result?.close) this._closeChallengeHub();
      else if (result?.launch) {
        const { challengeId, missionNum } = result.launch;
        this._closeChallengeHub(true);
        this._startChallengeMission(challengeId, missionNum);
      }
      return;
    }
    if (this.shop) {
      const result = this.shop.update(dt, app.input, app.audio);
      if (result?.close) this._closeShop();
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
    if (this.chain) {
      this.chain.t -= dt;
      if (this.chain.t <= 0) {
        const next = this.chain;
        this.chain = null;
        this._startChallengeMission(next.challengeId, next.missionNum);
        return;
      }
    }
    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 8 + Math.random() * 11;
      app.audio.ambientEvent();
    }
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
    if (app.input.wasPressed('hint')) {
      this._hint();
      return;
    }
    if (app.input.wasPressed('interact')) {
      if (this.promptTarget) this._interact(this.promptTarget);
      return;
    }
    this._checkDoors();
    this._updatePrompt();
    this._updateNotes(dt);
    this._updateGems(dt);
  }

  // ---- challenge hub interaction ----------------------------------------
  _interact(target) {
    const id = target.id;
    const pan = Math.max(-0.7, Math.min(0.7, (target.x - this.player.x) / 160));
    this.lastInteractPan = pan;
    this.app.audio.sfx('ui_confirm', { volume: 0.5, pan });
    if (id === 'survey_node') return this._startContractPuzzle();
    if (id === 'net_uplink') return this._openJournal(3);
    if (id === 'bio2_specimen') return this._readRecord('E08');
    if (id === 'obs_lens') return this._readRecord('E09');
    if (id === 'sig_terminal') return this._missionTerminal('m1', 'pulse', LINES.m1Warm, 'TERMINAL 1');
    if (id === 'bio_terminal') return this._missionTerminal('m2', 'compare', LINES.m2Warm, 'TERMINAL 2');
    if (id === 'arch_reader') return this._missionTerminal('m3', 'rhythm', LINES.m3Warm, 'TERMINAL 3');
    if (id === 'core_terminal') return this._coreTerminal();
    if (id === 'ops_power') return this._powerPanel();
    if (id === 'arch_shelf_a') return this._readRecord('E04');
    if (id === 'arch_shelf_b') return this._readRecord('E05');
    if (id === 'arch_shelf_c') return this._readRecord('E06');
    if (id === 'challenge_hub') return this._openChallengeHub();
    if (id === 'shop_terminal') return this._openShop();
    const pages = FLAVOR[id];
    if (pages) {
      this._seq([{ dialogue: pages }]);
      return;
    }
    this._seq([{ dialogue: [{ text: 'Nothing here responds.', mood: 'idle' }] }]);
  }

  _ambientMood() {
    if (this.room.id === 'reactor') return 'worry';
    if (this.room.id === 'observatory') return 'think';
    if (this.room.id === 'biosphere') return 'curious';
    if (this.save.flags.rhythm_restored) return 'think';
    return 'idle';
  }

  _wakeRoomLights() {
    this.room.lights = this.room.lights.map((l) => ({
      ...l,
      alpha: Math.min(0.3, (l.alpha ?? 0.1) + 0.022),
    }));
  }

  _ambienceProfile() {
    const map = {
      ops: 'station',
      lab: 'lab',
      bio: 'bio',
      archive: 'archive',
      observatory: 'observatory',
      reactor: 'reactor',
    };
    const base = map[this.room.ambience] || 'station';
    return this.save.flags.pulse_restored ? `${base}_awake` : base;
  }

  _updatePrompt() {
    const near = this.room.nearestInteractable(this.player.x, this.player.y, 30);
    const point = this._contractSurveyPoint();
    let target = near;
    if (point) {
      const d = Math.hypot(this.player.x - point.x, this.player.y - point.y);
      const nearD = near ? Math.hypot(this.player.x - near.x, this.player.y - near.y) : Infinity;
      if (d < 30 && d < nearD) {
        target = { id: 'survey_node', x: point.x, y: point.y, label: 'DEPLOY SURVEY TERMINAL', radius: 30 };
      }
    }
    this.promptTarget = target;
    this.hud.prompt = target ? target.label : null;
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
      const pan = Math.max(-0.6, Math.min(0.6, ((door.x || 0) + (door.w || 0) / 2 - this.player.x) / 180));
      this.app.audio.sfx('locked', { pan });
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
    const pan = door.side === 'west' ? -0.55 : door.side === 'east' ? 0.55 : 0;
    this.app.audio.sfx('door', { pan });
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
    if (this.save.flags.pulse_restored) this._wakeRoomLights();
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
    this.app.audio.setAmbience(this._ambienceProfile());
    this.doorCooldown = 1.1;
    this.gems = [];
    this.gemTimer = Number(this.save.gemSpawnTimers?.[door.to]) || 0;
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
    if (id === 'biosphere' && !flags.biosphere_arrived) {
      flags.biosphere_arrived = true;
      this._checkAchievements();
      this._seq([
        {
          dialogue: [
            {
              text: 'The greenhouse is still breathing. Whatever happened here, the plants were never told to stop. The Lumen phrase is in their growth rings.',
              mood: 'curious',
            },
          ],
          title: 'PIP · BIOSPHERE',
        },
      ]);
      return;
    }
    if (id === 'observatory' && !flags.observatory_arrived) {
      flags.observatory_arrived = true;
      this._checkAchievements();
      this._seq([
        {
          dialogue: [
            {
              text: 'The array is tracking something that is not on the chart. It has been moving for seventeen years, and it is still moving.',
              mood: 'worry',
            },
          ],
          title: 'PIP · OBSERVATORY',
        },
      ]);
      return;
    }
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
    if (id === 'ops' && flags.pulse_restored && !flags.ops_pulse_line) {
      flags.ops_pulse_line = true;
      this._seq([
        {
          dialogue: [
            {
              text: 'Listen. The deck is humming the phrase you restored. The station is answering you.',
              mood: 'surprise',
            },
          ],
          title: 'PIP · OBSERVATION',
        },
      ]);
      return;
    }
    if (id === 'ops' && !flags.ops_arrived) {
      flags.ops_arrived = true;
    }
    if (id === 'ops' && !flags.ops_terminals_seen) {
      flags.ops_terminals_seen = true;
      this.hud.toast('CHALLENGE HUB + REQUISITIONS ONLINE ON THIS DECK', { accent: C.cyan, life: 6 });
      this.addNote('CHALLENGE HUB · DECK 2', this.player.x, this.player.y - 40, 3.2, C.cyanBright, 'curious');
    }
  }

  // ---- sequences --------------------------------------------------------
  _startResonance(opts) {
    this.resonance = {
      t: 0,
      dur: opts.dur || 3,
      x: opts.x ?? 192,
      y: opts.y ?? 110,
      color: opts.color || C.cyan,
      label: opts.label || 'RESONANCE',
      transmission: opts.transmission || null,
      onDone: () => this._nextSequence(),
    };
    this.hud.prompt = null;
    this.promptTarget = null;
    this.pip.setMood('surprise', 6);
    this.app.audio.sfx('restore', { pan: this.lastInteractPan || 0 });
    this.app.audio.sfx('resonance', { delay: 0.35, volume: 0.9 });
    this.app.audio.sfx('wake', { delay: 0.1, volume: 0.55 });
    if (this.resonance.transmission) {
      this.app.audio.sfx('terminal', { delay: 1.55, volume: 0.55 });
      this.app.audio.sfx('data', { delay: 1.82, volume: 0.35 });
    }
    this._shake(2.4);
  }

  _updateResonance(dt) {
    const r = this.resonance;
    r.t += dt;
    this.pip.update(dt, this.player, { speaking: false, defaultMood: 'surprise' });
    this._updateCamera(dt);
    this.shake = Math.max(0, this.shake - dt * 1.4);
    if (r.t >= r.dur) {
      this.resonance = null;
      this.mode = 'play';
      r.onDone?.();
    }
  }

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
    if (step.resonance) {
      this.mode = 'resonance';
      this._startResonance(step.resonance);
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
    this.app.audio.sfx('terminal', { pan: this.lastInteractPan });
    this.app.audio.sfx('scan', { pan: this.lastInteractPan, delay: 0.08, volume: 0.7 });
    this.player.vx = 0;
    this.player.vy = 0;
  }

  _closePuzzle() {
    this.puzzle = null;
    this.mode = 'play';
    this.doorCooldown = 0.4;
    this.challengeMode = false;
    this.activeChallenge = null;
    this.activeChallengeMission = null;
    this.chain = null;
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
    if (kind === 'pulse') this._wakeRoomLights();
    this.save.mission = this.mission?.id || 'm4';
    const ev = EVIDENCE[map.evidence];
    if (!this.save.evidence.includes(map.evidence)) this.save.evidence.push(map.evidence);
    this._awardResearch(60, 2, 'campaign_' + map.flag);
    this._checkAchievements();
    this._shake(3);
    const resonanceFx = {
      pulse: { x: 121, y: 96, color: C.cyan, label: 'THE FIRST RESONANCE' },
      compare: { x: 216, y: 96, color: C.greenLite, label: 'RESONANCE' },
      rhythm: { x: 175, y: 126, color: C.violetLite, label: 'RESONANCE' },
    }[kind] || { x: this.player.x, y: this.player.y, color: C.cyan, label: 'RESONANCE' };
    const transmission =
      kind === 'pulse'
        ? {
            source: 'UNKNOWN',
            date: '17 YEARS AGO',
            status: 'UNEXPECTED RESPONSE',
            message: 'WE HEARD YOU.',
          }
        : null;
    this._seq([
      { resonance: { ...resonanceFx, dur: 3.1, transmission } },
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
        this.hud.toast('SIGNAL MEMORY UPDATED · [TAB]', { accent: C.teal, life: 4 });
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
    const key = {
      E04: 'arch_shelf_a',
      E05: 'arch_shelf_b',
      E06: 'arch_shelf_c',
      E08: 'bio2_specimen',
      E09: 'obs_lens',
    }[id];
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

  // ---- field research and the Lumen Network -----------------------------
  get activeContract() {
    return this.save.contracts?.active || null;
  }

  _awardResearch(xp, credits, key = '') {
    if (key) {
      const guard = 'xp_' + key;
      if (this.save.flags[guard]) return null;
      this.save.flags[guard] = true;
    }
    const before = levelFor(this.save.research?.xp || 0);
    const reward = addResearch(this.save, xp, credits);
    if (reward.level > before) {
      this.hud.toast(`RESEARCH LEVEL ${reward.level} · ${reward.level >= 3 ? 'SENIOR ACCESS' : 'FIELD CLEARANCE'}`, {
        accent: C.cyan,
        life: 5,
      });
      this.app.audio.sfx('discovery', { volume: 0.65 });
    }
    this._autosave();
    return reward;
  }

  _checkAchievements() {
    const unlocked = syncAchievements(this.save);
    if (!unlocked.length) return;
    for (const achievement of unlocked.slice(0, 2)) {
      this.hud.toast(`ACHIEVEMENT · ${achievement.name}`, { accent: C.amber, life: 5 });
    }
    this.app.audio.sfx('discovery', { volume: 0.55 });
    this._autosave();
  }

  acceptContract(offer) {
    if (!offer || this.activeContract || !isLocationUnlocked(this.save, offer.room)) return false;
    this.save.contracts.active = { ...offer };
    this.journal = null;
    this.mode = 'play';
    this._autosave();
    this.app.audio.sfx('terminal');
    const loc = LOCATION_BY_ID[offer.room];
    this.hud.toast(`INVESTIGATION ACCEPTED · ${loc.name}`, { accent: C.cyan, life: 5 });
    this._seq([
      {
        dialogue: [
          {
            text: `Field investigation logged: ${offer.title}. ${offer.objective} The survey point is in ${loc.name}. I have marked it on the network map.`,
            mood: 'curious',
          },
        ],
        title: 'PIP · INVESTIGATION BOARD',
      },
    ]);
    return true;
  }

  travelTo(roomId) {
    const loc = LOCATION_BY_ID[roomId];
    if (!loc || roomId === this.room?.id) return false;
    if (!isLocationUnlocked(this.save, roomId)) {
      this.app.audio.sfx('locked');
      this.hud.toast(`ACCESS SEALED · ${loc.hint || 'COMPLETE THE INVESTIGATION'}`, { accent: C.rose, life: 4 });
      return false;
    }
    this.journal = null;
    this.mode = 'play';
    this.app.audio.sfx('terminal', { volume: 0.45 });
    this._beginRoomFade({ side: 'north', to: roomId, spawn: loc.spawn });
    return true;
  }

  buyScanner() {
    if (this.save.upgrades.includes('scanner')) return false;
    if ((this.save.research?.credits || 0) < 3) {
      this.app.audio.sfx('deny');
      return false;
    }
    this.save.research.credits -= 3;
    this.save.upgrades.push('scanner');
    this._autosave();
    this.hud.toast('SIGNAL SCANNER CALIBRATED · SURVEYS START FILTERED', { accent: C.cyan, life: 5 });
    this.app.audio.sfx('power');
    return true;
  }

  _contractSurveyPoint() {
    const active = this.activeContract;
    if (!active || active.room !== this.room?.id) return null;
    return SURVEY_POINTS[this.room.id] || null;
  }

  _startContractPuzzle() {
    const active = this.activeContract;
    if (!active || active.room !== this.room?.id) return;
    const loc = LOCATION_BY_ID[active.room];
    this.mode = 'puzzle';
    this.puzzleKind = 'contract';
    this.puzzle = new PulsePuzzle(this.app, {
      title: `FIELD SURVEY · ${loc.code}`,
      subtitle: `${active.category} · ${active.title}`,
      help: '[←→] SWEEP   [SPACE] FILTER   [E] LOCK   [R] CLEAR',
      hintText: 'The survey carrier hides a repeating burst. Sweep the gate, filter the noise, and lock three peaks with equal spacing.',
      hintText2: 'Each burst has a strong centre. Space filters the carrier; E locks the peak under the gate.',
      hintText3: 'Lock the first three bursts. If the spacing mismatches, press R and realign. The scanner upgrade starts this survey with the filter engaged.',
      seed: active.seed,
      period: active.period,
      bursts: 3,
      first: 24,
      targetLocks: 3,
      filter: this.save.upgrades.includes('scanner'),
    });
    this.puzzle.onFinish = () => this._contractSolved();
    this.pip.setMood('think');
    this.app.audio.sfx('terminal', { pan: this.lastInteractPan });
    this.app.audio.sfx('scan', { pan: this.lastInteractPan, delay: 0.08, volume: 0.7 });
    this.player.vx = 0;
    this.player.vy = 0;
  }

  _contractSolved() {
    const active = this.activeContract;
    if (!active) {
      this.puzzle = null;
      this.mode = 'play';
      return;
    }
    this.puzzle = null;
    this.mode = 'play';
    if (!this.save.contracts.done.includes(active.id)) {
      this.save.contracts.done.push(active.id);
      this.save.contracts.active = null;
      const loc = LOCATION_BY_ID[active.room];
      const reward = this._awardResearch(active.xp, active.credits, 'contract_' + active.id.replace(/[^a-z0-9_]/gi, '_'));
      const tx = transmissionFor(active);
      if (!this.save.transmissions.some((t) => t.id === tx.id)) this.save.transmissions.push(tx);
      this._autosave();
      this.app.audio.sfx('solve');
      this._seq([
        {
          discovery: {
            kind: 'investigation',
            title: active.title,
            subtitle: `${active.category} · ${loc.name}`,
            tag: tx.id,
            body: `Field survey complete. Transmission fragment recovered: "${active.message}"`,
            accent: C.cyan,
          },
        },
        {
          dialogue: [
            {
              text: `Investigation complete. ${reward ? `+${reward.xp} research XP and +${reward.credits} credits.` : ''} The fragment is in the network archive.`,
              mood: 'happy',
            },
          ],
          title: 'PIP · FIELD REPORT',
        },
        () => {
          this.hud.toast(`SURVEY COMPLETE · +${active.xp} XP · +${active.credits} CR`, { accent: C.greenLite, life: 5 });
          this._checkAchievements();
        },
      ]);
      return;
    }
    this._autosave();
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
    this.chain = null;
    this.mode = 'pause';
    this.pause = true;
    this.pausePage = 'root';
    this.app.audio.sfx('ui_back');
    this.pauseMenu = new Menu(
      [
        { label: 'RESUME INVESTIGATION', action: () => this._closePause() },
        { label: 'FIELD JOURNAL', action: () => { this._closePause(); this._openJournal(); } },
        { label: 'CHALLENGE ARCHIVE', action: () => { this._closePause(); this._openChallengeHub(); } },
        { label: 'REQUISITIONS', action: () => { this._closePause(); this._openShop(); } },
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

  _openJournal(tab = 0) {
    this.journal = new JournalOverlay(this.app, this);
    this.journal.tab = tab;
    this.journal.onClose = () => {
      this.journal = null;
      this.mode = 'play';
    };
    this.app.audio.sfx('terminal', { volume: 0.6 });
  }

  _hint() {
    if (this.puzzle) {
      this.puzzle.showHint?.();
      return;
    }
    const mission = this.mission;
    if (!mission) {
      this.app.audio.sfx('hint');
      this._seq([
        { dialogue: [{ text: 'The investigation is finished. The rest is record-keeping.', mood: 'idle' }], title: 'PIP · HINT' },
      ]);
      return;
    }
    const level = Math.min(3, (this.hintLevels[mission.id] || 0) + 1);
    this.hintLevels[mission.id] = level;
    const pages = HINT_TIERS[mission.id]?.[level - 1] || LINES.m1Warm;
    this.app.audio.sfx('hint');
    this._seq([{ dialogue: pages, title: `PIP · HINT ${level}/3` }]);
  }
  // ---- notes system -----------------------------------------------------
  addNote(text, x, y, life = 2.5, color = C.cyan, mood = 'talk') {
    this.notes.push({ text, x, y, t: 0, life, color, mood });
    if (!this.app.speech?.enabled) {
      this.app.audio.pipVoice(mood, { step: this.notes.length, volume: 0.6 });
    }
    this.pip.setMood(mood, 1.5);
  }

  _updateNotes(dt) {
    for (const n of this.notes) {
      n.t += dt;
      n.y -= dt * 20;
    }
    this.notes = this.notes.filter((n) => n.t < n.life);
  }

  _drawNotes(ctx, cam) {
    if (this.notes.length === 0) return;
    for (const n of this.notes) {
      const a = Math.min(1, n.t * 4) * Math.min(1, (n.life - n.t) * 3);
      if (a <= 0) continue;
      const bx = Math.round(n.x - cam.x);
      const by = Math.round(n.y - cam.y);
      const w = font.measure(n.text) + 10;
      const x = Math.max(4, Math.min(384 - w - 4, bx - w / 2));
      const y = Math.max(24, by - 24);
      ctx.globalAlpha = a;
      px(ctx, x + 1, y + 1, w, 12, withAlpha(C.ink, 0.5));
      px(ctx, x, y, w, 12, C.ink);
      px(ctx, x, y, w, 1, withAlpha(n.color, 0.8));
      px(ctx, x, y, 2, 12, withAlpha(n.color, 0.9));
      font.draw(ctx, n.text, x + 6, y + 3, { color: C.bone });
      ctx.globalAlpha = 1;
    }
  }

  // ---- drawing ----------------------------------------------------------
// ---- gem system -------------------------------------------------------
  _spawnGemInRoom() {
    const room = this.room;
    if (!room) return;
    const tries = 8;
    for (let i = 0; i < tries; i++) {
      const gx = 40 + Math.random() * (room.width - 80);
      const gy = room.wallH + 40 + Math.random() * (room.height - room.wallH - 80);
      if (room.isSolidAt(gx, gy, 6, 6)) continue;
      const nearPlayer = Math.hypot(gx - this.player.x, gy - this.player.y) < 40;
      if (nearPlayer) continue;
      this.gems.push({
        x: gx, y: gy, t: 0, life: 45,
        color: Math.random() < 0.15 ? C.amberLite : C.cyanBright,
        rare: Math.random() < 0.15,
      });
      break;
    }
  }

  _updateGems(dt) {
    this.gemTimer += dt;
    const gap = this.hasUpgrade('gem_finder') ? 11 + Math.random() * 10 : 24 + Math.random() * 20;
    if (this.gemTimer > gap && this.gems.length < 3) {
      this._spawnGemInRoom();
      this.gemTimer = 0;
    }
    for (const g of this.gems) g.t += dt;
    this.gems = this.gems.filter((g) => g.t < g.life);
    for (const g of this.gems) {
      const d = Math.hypot(this.player.x - g.x, this.player.y - g.y);
      if (d < 20) {
        const amount = g.rare ? 3 : 1;
        this.save.gems = (this.save.gems || 0) + amount;
        this.save.totalGemsFound = (this.save.totalGemsFound || 0) + amount;
        this.save.statistics = this.save.statistics || {};
        this.save.statistics.totalInteractions++;
        this.addNote(g.rare ? 'RARE GEM FOUND! +3' : 'GEM FOUND! +1', g.x, g.y, 2,
          g.rare ? C.amberLite : C.cyanBright, g.rare ? 'surprise' : 'curious');
        this.app.audio.sfx('discovery', { volume: 0.5 });
        g.collected = true;
      }
    }
    this.gems = this.gems.filter((g) => !g.collected);
  }

  _drawGems(ctx, cam) {
    for (const g of this.gems) {
      if (g.collected) continue;
      const p = (this.time * 4) % 1;
      const sx = Math.round(g.x - cam.x);
      const sy = Math.round(g.y - cam.y - Math.sin(this.time * 3) * 2);
      const a = 0.6 + 0.4 * Math.sin(this.time * 6);
      const r = Math.round(3 + p * 4);
      ctx.globalAlpha = a;
      circleRing(ctx, sx, sy, r, withAlpha(g.color, 0.5));
      px(ctx, sx, sy, 2, 2, g.color);
      ctx.globalAlpha = 1;
    }
  }

  // ---- SUDO points ------------------------------------------------------
  hasUpgrade(id) {
    return (this.save.upgrades || []).includes(id);
  }

  awardSudo(amount, reason = '', opts = {}) {
    const boost = this.hasUpgrade('sudo_boost') ? 1.25 : 1;
    const total = Math.max(0, Math.round(amount * boost));
    this.save.sudoPoints = (this.save.sudoPoints || 0) + total;
    this.save.totalSudoEarned = (this.save.totalSudoEarned || 0) + total;
    if (opts.note !== false) {
      this.addNote(`SUDO +${total}`, this.player.x, this.player.y - 30, 2, C.amber, 'proud');
    }
    if (!opts.silent) this.app.audio.sfx('objective');
    this._checkAchievements();
    return total;
  }

  // ---- challenge missions -----------------------------------------------
  _openChallengeHub() {
    if (this.challengeHub) return;
    this.chain = null;
    this.challengeHub = new ChallengeScene(this.app, this);
    this.mode = 'challenge';
    this.pip.setMood('curious', 3);
    this.addNote('CHALLENGE ARCHIVE ONLINE', this.player.x, this.player.y - 34, 2.4, C.cyanBright, 'curious');
    this.app.audio.sfx('terminal', { volume: 0.6 });
  }

  _closeChallengeHub(silent = false) {
    this.challengeHub = null;
    this.mode = 'play';
    this.doorCooldown = 0.5;
    if (!silent) this.app.audio.sfx('ui_back');
  }

  _startChallengeMission(challengeId, missionNum) {
    this.chain = null;
    const challenge = challengeForId(challengeId);
    if (!challenge) return;
    const missions = challengeMissions(challengeId);
    const mission = missions.find((m) => m.missionNum === missionNum);
    if (!mission) return;
    if (!isChallengeUnlocked(this.save, challengeId) || !isMissionUnlocked(this.save, challengeId, missionNum)) {
      this.app.audio.sfx('locked');
      this.hud.toast('SIMULATION SEALED · CLEAR THE PREVIOUS RUN', { accent: C.rose, life: 4 });
      this._openChallengeHub();
      return;
    }
    this.challengeMode = true;
    this.activeChallenge = challenge;
    this.activeChallengeMission = mission;
    this.challengeStartTime = this.time;
    this.mode = 'puzzle';
    this.puzzleKind = 'challenge';
    const Klass = { pulse: PulsePuzzle, compare: ComparePuzzle, rhythm: RhythmPuzzle }[mission.kind];
    if (!Klass) return;
    this.puzzle = new Klass(this.app, {
      title: `CHALLENGE ${CHALLENGE_ORDER.indexOf(challengeId) + 1}/30 · ${challenge.title}`,
      subtitle: `M${mission.missionNum} · ${mission.name} · ${missionSummary(mission)}`,
      help: mission.help,
      ...(mission.params || {}),
      filter: false,
    });
    this.puzzle.onFinish = () => this._challengeMissionSolved();
    this.pip.setMood('excited', 3);
    this.addNote(`${challenge.title} · M${missionNum}`, this.player.x, this.player.y - 34, 2.4, C.cyanBright, 'excited');
    this.app.audio.sfx('terminal', { pan: this.lastInteractPan });
    this.app.audio.sfx('scan', { pan: this.lastInteractPan, delay: 0.08, volume: 0.7 });
    this.player.vx = 0; this.player.vy = 0;
  }

  _challengeMissionSolved() {
    const mission = this.activeChallengeMission;
    const challenge = this.activeChallenge;
    if (!mission || !challenge) {
      this.puzzle = null;
      this.mode = 'play';
      this.challengeMode = false;
      return;
    }
    const missions = challengeMissions(challenge.id);
    const timeSpent = Math.max(0, this.time - this.challengeStartTime - 1.3);
    const stars = computeStars(timeSpent, false, mission.difficulty);
    const perfect = stars >= 3;
    const cpBefore = challengeProgressFor(this.save, challenge.id);
    const firstClear = !cpBefore.completedMissions.includes(mission.id);
    const wasComplete = cpBefore.completedMissions.length >= missions.length;
    const nextMission = nextMissionAfter(challenge.id, mission.missionNum);
    const breakdown = computeSudoBreakdown(mission, timeSpent, perfect, { stars, firstClear });

    let gemAward = 0;
    if (Math.random() < mission.gemChance) {
      gemAward = mission.difficulty >= 4 ? 3 : mission.difficulty >= 3 ? 2 : 1;
    }
    if (!this.save.challengeProgress) this.save.challengeProgress = {};
    const cp = this.save.challengeProgress[challenge.id] || {
      currentMission: 0,
      completedMissions: [],
      unlocked: challenge.id === 'c1',
      stars: 0,
    };
    if (!cp.completedMissions.includes(mission.id)) cp.completedMissions.push(mission.id);
    cp.stars = Math.max(cp.stars || 0, stars);
    if (cp.currentMission < mission.missionNum) cp.currentMission = mission.missionNum;
    this.save.challengeProgress[challenge.id] = cp;

    let challengeBonus = 0;
    let deckCleared = false;
    let nextChallenge = null;
    if (!wasComplete && cp.completedMissions.length >= missions.length) {
      deckCleared = true;
      challengeBonus = challengeCompletionBonus(challenge, missions.length);
      gemAward += 3 + challenge.difficulty;
      const nextId = CHALLENGE_ORDER[CHALLENGE_ORDER.indexOf(challenge.id) + 1];
      if (nextId) {
        nextChallenge = challengeForId(nextId);
        const nextCp = this.save.challengeProgress[nextId] || {
          currentMission: 0,
          completedMissions: [],
          unlocked: false,
          stars: 0,
        };
        nextCp.unlocked = true;
        this.save.challengeProgress[nextId] = nextCp;
      }
    }

    const statKey = mission.id;
    if (!this.save.missionStats) this.save.missionStats = {};
    const prevStat = this.save.missionStats[statKey] || {};
    this.save.missionStats[statKey] = {
      completions: (prevStat.completions || 0) + 1,
      bestTime: prevStat.bestTime ? Math.min(prevStat.bestTime, Math.floor(timeSpent)) : Math.floor(timeSpent),
      perfectRuns: (prevStat.perfectRuns || 0) + (perfect ? 1 : 0),
      sudoEarned: (prevStat.sudoEarned || 0) + breakdown.total + challengeBonus,
      gemsFound: (prevStat.gemsFound || 0) + gemAward,
      stars: Math.max(prevStat.stars || 0, stars),
    };

    const paid = this.awardSudo(breakdown.total + challengeBonus, `challenge_${mission.id}`, { note: false });
    if (gemAward > 0) {
      this.save.gems = (this.save.gems || 0) + gemAward;
      this.save.totalGemsFound = (this.save.totalGemsFound || 0) + gemAward;
    }
    this.save.statistics = this.save.statistics || {};
    this.save.statistics.totalMissionsCompleted = (this.save.statistics.totalMissionsCompleted || 0) + 1;
    this.save.statistics.totalPuzzlesSolved = (this.save.statistics.totalPuzzlesSolved || 0) + 1;
    this.save.statistics.perfectPuzzles = (this.save.statistics.perfectPuzzles || 0) + (perfect ? 1 : 0);

    this.app.audio.sfx('solve');
    this.pip.setMood(deckCleared ? 'proud' : 'happy', 4);
    this._autosave();
    this._checkAchievements();

    this.puzzle = null;
    this.mode = 'play';
    this.challengeMode = false;
    this.activeChallenge = null;
    this.activeChallengeMission = null;

    const msg = perfect ? 'PERFECT RUN!' : stars >= 2 ? 'EXCELLENT!' : stars >= 1 ? 'GOOD.' : 'COMPLETE.';
    const starText = `${stars}/3 STARS`;
    const parts = [
      `${msg} ${starText} in ${Math.round(timeSpent)}s.`,
      `SUDO +${paid} (base ${breakdown.base}, speed ${breakdown.timeBonus}, stars ${breakdown.starBonus}${firstClear ? `, first clear ${breakdown.firstClear}` : ''}).`,
    ];
    if (deckCleared) {
      parts.push(`DECK CLEARED: +${challengeBonus} SUDO, +${gemAward} GEMS.${nextChallenge ? ` ${nextChallenge.title} UNLOCKED.` : ' ALL DECKS CLEARED.'}`);
    } else if (gemAward > 0) {
      parts.push(`Gems recovered: +${gemAward}.`);
    }
    const body = parts.join(' ');

    this._seq([
      {
        discovery: {
          kind: 'brief',
          title: deckCleared ? 'DECK CLEARED' : 'MISSION COMPLETE',
          subtitle: `${challenge.title} · M${mission.missionNum}`,
          tag: mission.id,
          body,
          accent: deckCleared ? C.amber : C.cyan,
        },
      },
      () => {
        this.hud.toast(`SUDO +${paid}${gemAward > 0 ? ` · GEM +${gemAward}` : ''}`, { accent: C.amber, life: 5 });
        this.addNote(`SUDO +${paid}`, this.player.x, this.player.y - 34, 2.6, C.amber, 'proud');
        if (gemAward > 0) this.addNote(`GEM +${gemAward}`, this.player.x, this.player.y - 48, 3, C.violetLite, 'surprise');
        if (deckCleared) {
          this.hud.toast('CHALLENGE HUB UPDATED · NEW DECK AVAILABLE', { accent: C.cyan, life: 5 });
          this.app.audio.sfx('discovery', { volume: 0.7 });
        }
        if (nextMission) {
          const nextChallenge = challengeForId(nextMission.challengeId);
          this.chain = { ...nextMission, t: 1.5 };
          this.hud.toast(`CHAINING · ${nextChallenge.title} M${nextMission.missionNum}`, {
            accent: C.cyan,
            life: 4,
          });
          this.addNote('NEXT RUN LOADING', this.player.x, this.player.y - 62, 1.2, C.cyanBright, 'excited');
        } else {
          this.hud.toast('ALL 30 CHALLENGES CLEAR', { accent: C.greenLite, life: 6 });
        }
        this.hud.flashObjective();
      },
    ]);
  }

  // ---- shop -------------------------------------------------------------
  _openShop() {
    this.chain = null;
    this.shop = new ShopScene(this.app, this.save);
    this.shop.onPurchase = (item) => {
      this.hud.toast(`${item.name} ACQUIRED`, { accent: C.greenLite, life: 4 });
      this.pip.setSkin(this.save.selectedPipSkin || 'default');
      this.player.setOutfit(outfitFor(this.save.selectedSkin, this.save.selectedCharacter));
      this.pip.setMood('happy', 3);
      this.addNote(`${item.name} ONLINE`, this.player.x, this.player.y - 34, 2.4, C.greenLite, 'happy');
    };
    this.mode = 'shop';
    this.pip.setMood('curious', 2);
    this.app.audio.sfx('terminal');
  }

  _closeShop() {
    this.shop = null;
    this.mode = 'play';
    this.pip.setSkin(this.save.selectedPipSkin || 'default');
    this.player.setOutfit(outfitFor(this.save.selectedSkin, this.save.selectedCharacter));
    this.app.audio.sfx('ui_back');
    this._autosave();
  }

  // ---- drawing ----------------------------------------------------------
  draw(ctx, app) {
    const shakeX = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 2 : 0;
    const shakeY = this.shake > 0 ? (Math.random() - 0.5) * this.shake * 2 : 0;
    const cam = { x: Math.round(this.camera.x + shakeX), y: Math.round(this.camera.y + shakeY) };

    this.room.drawBase(ctx, cam, this.time, { doorStates: this._doorStates() });
    this._drawEntities(ctx, cam);
    if (this.resonance) this._drawResonanceLights(ctx, cam);
    this.room.drawAir(ctx, cam, this.time);
    this.room.drawAbove(ctx, cam, this.time);
    this._drawAtmosphere(ctx, app);
    this._drawGems(ctx, cam);
    const overlayOpen = !!(this.discovery || this.puzzle || this.journal || this.pause || this.resonance || this.shop || this.challengeHub);
    if (!overlayOpen) this._drawHud(ctx, app);

    if (this.resonance) this._drawResonance(ctx);
    if (this.discovery) this.discovery.draw(ctx, app);
    if (this.puzzle) {
      this.puzzle.draw(ctx);
      this.puzzle.drawHint?.(ctx);
    }
    if (this.dialogue.open) this.dialogue.draw(ctx, this);
    this._drawNotes(ctx, cam);
    if (this.journal) this.journal.draw(ctx, app);
    if (this.pause) this._drawPause(ctx, app);
    if (this.shop) this.shop.draw(ctx, this);
    if (this.challengeHub) this.challengeHub.draw(ctx, app);
    if (this.banner && !overlayOpen) this._drawBanner(ctx);
    if (this.roomCard && !this.banner && !overlayOpen) this._drawRoomCard(ctx);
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
    items.push({
      y: this.player.y,
      draw: () => this.player.draw(ctx, cam, outfitFor(this.save.selectedSkin, this.save.selectedCharacter)),
      shadow: null,
    });
    items.push({ y: this.pip.y + 4, draw: () => this.pip.draw(ctx, cam, this.app.settings.reducedMotion), shadow: null });
    const survey = this._contractSurveyPoint();
    if (survey) {
      items.push({
        y: survey.y,
        shadow: null,
        draw: () => {
          const sx = Math.round(survey.x - cam.x);
          const sy = Math.round(survey.y - cam.y);
          const p = (t % 1.7) / 1.7;
          circleRing(ctx, sx, sy, Math.round(7 + p * 22), withAlpha(C.cyan, 0.45 * (1 - p)));
          circleRing(ctx, sx, sy, 5, withAlpha(C.cyanBright, 0.55));
          px(ctx, sx - 1, sy - 9, 3, 8, C.ink);
          px(ctx, sx, sy - 8, 1, 6, C.cyanBright);
          px(ctx, sx - 3, sy - 1, 7, 2, C.cyan);
          px(ctx, sx - 1, sy - 2, 3, 4, C.cyanBright);
          px(ctx, sx - 1, sy + 5, 3, 1, withAlpha(C.cyan, 0.5));
        },
      });
    }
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
    this._drawPipThought(ctx, cam);
  }

  _drawPipThought(ctx, cam) {
    const mood = this.pip.mood;
    const visible = this.dialogue.open || this.pip.moodTime > 0 || this.pip.speaking;
    if (!visible || this.puzzle || this.journal || this.pause || this.discovery || this.banner || this.roomCard) return;
    const labels = {
      idle: 'IDLE',
      curious: 'CURIOUS',
      think: 'THINKING',
      talk: 'SPEAKING',
      surprise: 'SURPRISED',
      worry: 'CONCERNED',
      happy: 'DELIGHTED',
      sleep: 'LOW POWER',
      proud: 'PROUD',
      alert: 'ALERT',
      sad: 'DEJECTED',
      excited: 'THRILLED',
    };
    const label = `PIP · ${labels[mood] || 'ONLINE'}`;
    const bw = Math.min(150, font.measure(label) + 20);
    const bx = Math.round(this.pip.x - cam.x);
    const by = Math.round(this.pip.y - cam.y);
    const x = Math.max(4, Math.min(380 - bw, Math.round(bx - bw / 2)));
    const y = Math.max(24, by - 37);
    px(ctx, x + 1, y + 1, bw, 13, withAlpha(C.ink, 0.5));
    px(ctx, x, y, bw, 13, withAlpha(C.ink, 0.9));
    px(ctx, x, y, bw, 1, withAlpha(mood === 'worry' ? C.violet : mood === 'happy' ? C.greenLite : C.cyan, 0.75));
    px(ctx, x, y, 2, 13, withAlpha(mood === 'worry' ? C.violet : mood === 'happy' ? C.greenLite : C.cyan, 0.8));
    font.draw(ctx, label, x + 6, y + 3, { color: mood === 'worry' ? C.violetLite : C.mist });
    // speech tail
    px(ctx, bx - 2, y + 13, 2, 1, withAlpha(C.ink, 0.8));
    px(ctx, bx, y + 16, 1, 1, withAlpha(C.ink, 0.65));
    // speaking waveform
    if (this.pip.speaking) {
      for (let i = 0; i < 3; i++) {
        const h = 2 + Math.round((Math.sin(this.time * 14 + i) + 1) * 2);
        px(ctx, x + bw - 12 + i * 3, y + 10 - h, 2, h, withAlpha(C.cyanBright, 0.8));
      }
    }
    if (this.app.settings.reducedMotion) return;
    const float = (this.time * 5) % 12;
    if (mood === 'happy') {
      for (let i = 0; i < 2; i++) {
        const gx = bx - 7 + i * 16 + Math.sin(this.time * 2 + i) * 2;
        const gy = y - 5 - ((float + i * 6) % 12);
        this._drawPipNote(ctx, Math.round(gx), Math.round(gy), C.amberLite, 0.75);
      }
    } else if (mood === 'curious' || mood === 'surprise') {
      const glyph = mood === 'curious' ? '?' : '!';
      const glyphX = bx + 9;
      const glyphY = y - 5 - Math.round(Math.abs(Math.sin(this.time * 2.2)) * 4);
      font.draw(ctx, glyph, glyphX, glyphY, { color: mood === 'curious' ? C.cyanBright : C.amberLite });
    } else if (mood === 'worry') {
      for (let i = 0; i < 3; i++) px(ctx, bx + 8 + i * 3, y - 4 - (i % 2), 1, 1, withAlpha(C.violetLite, 0.6));
    }
  }

  _drawPipNote(ctx, x, y, color, alpha) {
    px(ctx, x, y + 3, 3, 2, withAlpha(color, alpha));
    px(ctx, x + 2, y - 2, 1, 5, withAlpha(color, alpha));
    px(ctx, x + 3, y - 2, 2, 1, withAlpha(color, alpha));
    px(ctx, x + 4, y - 1, 1, 1, withAlpha(color, alpha * 0.7));
  }

  _drawResonanceLights(ctx, cam) {
    const r = this.resonance;
    const p = Math.min(1, r.t / r.dur);
    const e = Math.sin(Math.PI * p);
    for (const l of this.room.lights) {
      const color = l.color || r.color;
      radialLight(ctx, l.x - cam.x, l.y - cam.y, (l.r || 70) * 0.8, color, 0.1 * e);
    }
    ctx.fillStyle = withAlpha(r.color, 0.05 * e);
    ctx.fillRect(0, 0, 384, 216);
  }

  _drawResonance(ctx) {
    const r = this.resonance;
    const p = Math.max(0, Math.min(1, r.t / r.dur));
    const e = Math.sin(Math.PI * p);
    const sx = Math.round(r.x - this.camera.x);
    const sy = Math.round(r.y - this.camera.y);

    ctx.globalAlpha = 0.08 * e;
    px(ctx, 0, 0, 384, 216, r.color);
    ctx.globalAlpha = 1;

    radialLight(ctx, sx, sy, 150, r.color, 0.22 * e);
    for (let i = 0; i < 5; i++) {
      const rr = Math.round(6 + (((p * 1.15 + i * 0.2) % 1) * 170));
      circleRing(ctx, sx, sy, rr, withAlpha(r.color, 0.42 * (1 - p)));
    }
    for (let i = 0; i < 30; i++) {
      const a = i * 2.399 + r.t * 0.7;
      const dist = 28 + (1 - p) * 120 + (i % 4) * 5;
      const x = sx + Math.cos(a) * dist;
      const y = sy + Math.sin(a) * dist * 0.55;
      px(ctx, Math.round(x), Math.round(y), 1, 1, withAlpha(i % 3 === 0 ? C.white : r.color, 0.5 * e));
    }
    const sweep = Math.floor((p * 280) % 216);
    hline(ctx, 0, sweep, 384, withAlpha(r.color, 0.12 * e));
    hline(ctx, sx - 60, sy, 120, withAlpha(C.white, 0.22 * e));
    if (p < 0.14) {
      ctx.globalAlpha = (1 - p / 0.14) * 0.22;
      px(ctx, 0, 0, 384, 216, C.white);
      ctx.globalAlpha = 1;
    }
    const bar = Math.round(18 * Math.min(1, p * 2.4) * Math.min(1, (1 - p) * 3));
    px(ctx, 0, 0, 384, bar, C.ink);
    px(ctx, 0, 216 - bar, 384, bar, C.ink);
    if (bar > 10) {
      font.draw(ctx, r.label, 192, 5, { color: withAlpha(r.color, Math.min(1, (bar - 10) / 8)), align: 'center' });
    }
    if (r.transmission) {
      const reveal = Math.max(0, Math.min(1, (p - 0.18) / 0.06));
      if (reveal > 0) {
        const tw = 236;
        const th = 56;
        const tx = 74;
        const ty = 132;
        ctx.globalAlpha = reveal;
        px(ctx, tx, ty, tw, th, C.ink);
        px(ctx, tx + 1, ty + 1, tw - 2, th - 2, withAlpha(C.deep, 0.98));
        px(ctx, tx, ty, tw, 1, withAlpha(r.color, 0.8));
        px(ctx, tx, ty, 2, th, withAlpha(r.color, 0.7));
        font.draw(ctx, 'INCOMING TRANSMISSION', tx + 7, ty + 5, { color: r.color });
        font.draw(ctx, `SOURCE: ${r.transmission.source}`, tx + 7, ty + 15, { color: C.mist });
        font.draw(ctx, `TRANSMISSION DATE: ${r.transmission.date}`, tx + 7, ty + 24, { color: C.steelLite });
        font.draw(ctx, `STATUS: ${r.transmission.status}`, tx + 7, ty + 33, { color: C.amberLite });
        if (p > 0.24) {
          const msg = r.transmission.message;
          const chars = Math.floor(Math.min(1, (p - 0.24) / 0.05) * msg.length);
          font.draw(ctx, msg.slice(0, chars), tx + tw / 2, ty + 45, { color: C.white, align: 'center' });
        }
        ctx.globalAlpha = 1;
      }
    }
    for (const [x, y, dx, dy] of [
      [14, 26, 1, 1],
      [370, 26, -1, 1],
      [14, 190, 1, -1],
      [370, 190, -1, -1],
    ]) {
      px(ctx, dx > 0 ? x : x - 8, y, 9, 1, withAlpha(r.color, 0.5 * e));
      px(ctx, x, dy > 0 ? y : y - 8, 1, 9, withAlpha(r.color, 0.5 * e));
    }
  }

  _drawAtmosphere(ctx, app) {
    const g = ctx.createRadialGradient(192, 112, 90, 192, 108, 250);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(4,8,12,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 384, 216);
    if (this.save.flags.rhythm_restored) radialLight(ctx, 192, 210, 120, C.violet, 0.05);
    if (this.save.flags.pulse_restored && !this.resonance) {
      const p = (this.time % 2.8) / 2.8;
      circleRing(ctx, 192, 122, Math.round(24 + p * 160), withAlpha(C.cyan, 0.05 * (1 - p)));
    }
  }

  _drawHud(ctx, app) {
    const mission = this.mission;
    const objective = objectiveFor(this.save, this.room.id);
    this.hud.drawChip(ctx, mission || { code: '✓' }, mission ? objective : 'Investigation complete', { time: this.time });
    const active = this.activeContract;
    if (active) {
      const loc = LOCATION_BY_ID[active.room];
      const here = active.room === this.room.id;
      const line = here ? 'INVESTIGATION · SURVEY POINT NEARBY' : `INVESTIGATION · ${loc?.name || 'REMOTE FACILITY'}`;
      px(ctx, 8, 20, Math.min(270, font.measure(line) + 10), 9, withAlpha(C.ink, 0.55));
      font.draw(ctx, line, 12, 21, { color: here ? C.cyanBright : C.tealLite });
    }
    const level = levelFor(this.save.research?.xp || 0);
    font.draw(ctx, `LV ${level} · ${this.save.research?.credits || 0} CR`, 8, 207, {
      color: C.steelLite,
    });
    font.draw(ctx, `${this.save.gems || 0} GEM · ${this.save.sudoPoints || 0} SUDO`, 8, 196, {
      color: C.amberLite,
    });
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
      font.draw(ctx, `${this.save.evidence.length}/${Object.keys(EVIDENCE).length} EVIDENCE`, rx + 6, y + 80, { color: C.mist });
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
