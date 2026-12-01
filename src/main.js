// SIGNAL 07 — application shell: canvas scaling, scene changes, settings,
// input, audio and the fixed-step loop. Game rules live in the GameScene.
import { createLoop } from './core/loop.js';
import { Input } from './core/input.js';
import { AudioEngine } from './core/audio.js';
import { RoboVoice } from './core/speech.js';
import { loadSettings, persistSettings, sanitizeSettings } from './core/settings.js';
import { loadSave, newSave } from './core/save.js';
import { C } from './art/palette.js';
import { fullScreenScanlines, px } from './art/pixel.js';
import { font } from './art/font.js';
import { TitleScene } from './game/screens/title.js';

const W = 384;
const H = 216;
const VERSION = '4.1.0';






class App {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.ctx.imageSmoothingEnabled = false;
    this.width = W;
    this.height = H;
    this.version = VERSION;
    this.settings = loadSettings();
    this.audio = new AudioEngine(this.settings);
    this.speech = new RoboVoice(this);
    this.input = new Input(canvas);
    this.scene = null;
    this.time = 0;
    this.transition = null;
    this.lastSaveError = null;
    this.qa = typeof location !== 'undefined' && new URLSearchParams(location.search).has('qa');
    this._pixelBlocks = [];
    for (let i = 0; i < (W / 8) * (H / 8); i++) this._pixelBlocks.push(Math.random());
    this._loop = createLoop({
      update: (dt) => this.update(dt),
      render: () => this.render(),
    });
    this._onResize = () => this.resize();
    this._onVisibility = () => {
      if (!this.audio.ctx) return;
      if (document.hidden) this.audio.ctx.suspend().catch(() => {});
      else this.audio.ctx.resume().catch(() => {});
    };
  }

  boot() {
    this.resize();
    window.addEventListener('resize', this._onResize);
    document.addEventListener('visibilitychange', this._onVisibility);
    document.addEventListener('fullscreenchange', () => {
      const isFs = !!document.fullscreenElement;
      if (this.settings.fullscreen !== isFs) this.updateSettings({ fullscreen: isFs });
    });
    if (this.settings.fullscreen && !document.fullscreenElement) this.settings.fullscreen = false;
    document.getElementById('boot-note')?.classList.add('hidden');
    this.setScene(new TitleScene(this), true);
    this._loop.start();
    this._loopRunning = true;
  }

  resize() {
    const availW = Math.max(240, window.innerWidth);
    const availH = Math.max(135, window.innerHeight);
    let scale = Math.min(availW / this.width, availH / this.height);
    if (scale >= 2) scale = Math.floor(scale);
    scale = Math.max(0.4, scale);
    this.canvas.style.width = `${Math.round(this.width * scale)}px`;
    this.canvas.style.height = `${Math.round(this.height * scale)}px`;
    this.displayScale = scale;
  }

  setScene(scene, immediate = false) {
    this.speech?.stop();
    this.scene?.exit?.();
    this.scene = scene;
    this.scene?.enter?.(this);
    if (immediate) this.transition = null;
  }

  changeScene(factory, opts = {}) {
    if (this.transition) return;
    const type = opts.type || 'fade';
    const out = opts.out ?? (type === 'pixel' ? 0.34 : 0.28);
    const inn = opts.in ?? (type === 'pixel' ? 0.5 : 0.36);
    this.audio.sfx(opts.sound || (type === 'pixel' ? 'static' : 'ui_confirm'), { volume: 0.6 });
    this.transition = { type, phase: 'out', t: 0, out, inn, factory };
    this.scene?.onTransitionStart?.();
  }

  quitToTitle() {
    this.changeScene(() => new TitleScene(this), { type: 'fade' });
  }

  async startGame(save = null, { fresh = false, open = null } = {}) {
    const data = save || newSave();
    this.audio.unlock();
    try {
      const mod = await import('./game/game.js');
      this.changeScene(() => new mod.GameScene(this, { save: data, fresh, open }), {
        type: 'pixel',
        sound: 'power',
        out: 0.4,
        in: 0.7,
      });
    } catch (err) {
      console.error('[SIGNAL 07] could not load station', err);
      this.lastSaveError = 'Could not initialize Station 07.';
    }
  }

  continueGame() {
    const { save, error } = loadSave();
    if (error) {
      this.lastSaveError = 'The save record is damaged and could not be read.';
      return;
    }
    if (!save) {
      this.lastSaveError = 'No investigation record found.';
      return;
    }
    this.startGame(save, { fresh: false });
  }

  updateSettings(patch) {
    this.settings = sanitizeSettings({ ...this.settings, ...patch });
    persistSettings(this.settings);
    this.audio.setSettings(this.settings);
    if (!this.settings.pipVoice) this.speech?.stop();
    this.scene?.onSettingsChanged?.(this.settings);
  }

  applyFullscreen(want) {
    try {
      if (want && !document.fullscreenElement) {
        document.documentElement.requestFullscreen?.().catch(() => {
          this.updateSettings({ fullscreen: false });
        });
      } else if (!want && document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      this.updateSettings({ fullscreen: false });
    }
  }

  update(dt) {
    this.time += dt;
    if (this.transition) {
      const tr = this.transition;
      tr.t += dt;
      if (tr.phase === 'out' && tr.t >= tr.out) {
        const next = tr.factory();
        this.setScene(next, true);
        tr.phase = 'in';
        tr.t = 0;
      } else if (tr.phase === 'in' && tr.t >= tr.inn) {
        this.transition = null;
      }
    }
    const blocked = !!this.transition;
    this.scene?.update?.(dt, this, blocked);
    this.input.endFrame(dt);
  }

  render() {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    this.scene?.draw?.(ctx, this);
    if (!this.settings.reducedMotion) fullScreenScanlines(ctx, W, H, 0.035);
    this._drawTransition(ctx);
    this._drawCursor(ctx);
  }

  _drawTransition(ctx) {
    const tr = this.transition;
    if (!tr) return;
    let p;
    if (tr.phase === 'out') p = Math.min(1, tr.t / tr.out);
    else p = 1 - Math.min(1, tr.t / tr.inn);
    p = Math.max(0, Math.min(1, p));
    if (tr.type === 'pixel') {
      const cols = W / 8;
      const blocks = this._pixelBlocks;
      for (let i = 0; i < blocks.length; i++) {
        if (blocks[i] > p) continue;
        const bx = (i % cols) * 8;
        const by = Math.floor(i / cols) * 8;
        px(ctx, bx, by, 8, 8, blocks[i] < 0.08 ? C.tealDeep : C.ink);
      }
    } else {
      ctx.globalAlpha = p;
      px(ctx, 0, 0, W, H, C.ink);
      ctx.globalAlpha = 1;
    }
  }

  _drawCursor(ctx) {
    const input = this.input;
    if (!input.pointer.inside || input.lastDevice !== 'mouse') return;
    if (this.scene?.cursor === false) return;
    const x = Math.floor(input.pointer.x);
    const y = Math.floor(input.pointer.y);
    const shape = ['X.....', 'XX....', 'X.X...', 'X..X..', 'X...X.', 'X....X', 'X...X.', 'X..X..', 'XX....'];
    for (let row = 0; row < shape.length; row++) {
      for (let col = 0; col < 6; col++) {
        if (shape[row][col] === 'X') px(ctx, x + col, y + row, 1, 1, row === 0 || col === 0 ? C.ink : C.bone);
      }
    }
    px(ctx, x + 1, y + 1, 1, 1, C.amber);
  }

  drawFatal(ctx, message) {
    px(ctx, 0, 0, W, H, C.ink);
    font.draw(ctx, 'STATION LINK FAILURE', W / 2, 64, { color: C.rose, align: 'center', scale: 2 });
    font.drawWrapped(ctx, message, W / 2, 96, 280, { color: C.bone, align: 'center' });
    font.draw(ctx, 'Reload the page to re-establish the uplink.', W / 2, 140, { color: C.mist, align: 'center' });
  }
}

const canvas = document.getElementById('game');
const app = new App(canvas);

const baseUpdate = app.update.bind(app);
const baseRender = app.render.bind(app);
let fatal = null;
let fatalAt = 0;
const fatalNow = () => {
  fatalAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
};

app.update = (dt) => {
  try {
    baseUpdate(dt);
  } catch (err) {
    fatal = err;
    fatalNow();
    console.error(err);
  }
};
app.render = () => {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
  if (fatal && now - fatalAt < 4000) {
    app.drawFatal(app.ctx, fatal.message || String(fatal));
    return;
  }
  fatal = null;
  try {
    baseRender();
  } catch (err) {
    fatal = err;
    fatalNow();
    console.error(err);
  }
};

try {
  app.boot();
} catch (err) {
  console.error(err);
  app.drawFatal(app.ctx, err.message || String(err));
}

const debugApi = {
  room() {
    const s = app.scene;
    return s?.room ? { id: s.room.id, bounds: s.room.bounds, roomW: s.room.width, roomH: s.room.height } : null;
  },
  blocked(x, y) {
    const s = app.scene;
    if (!s?.room) return null;
    const px0 = x ?? s.player.x;
    const py0 = y ?? s.player.y;
    return {
      solid: s.room.isSolidAt(px0, py0, s.player.width, s.player.height),
      props: s.room.props
        .filter((p) => p.solidRect)
        .filter((p) => {
          const r = p.solidRect;
          return px0 + 4.5 > r.x && px0 - 4.5 < r.x + r.w && py0 > r.y && py0 - 6 < r.y + r.h;
        })
        .map((p) => ({ id: p.id, type: p.type, rect: p.solidRect })),
    };
  },
  teleport(x, y) {
    const s = app.scene;
    if (!s?.player) return false;
    s.player.setPosition(x, y, 'down');
    s._snapCamera?.();
    return true;
  },
  goRoom(id, x, y) {
    const s = app.scene;
    if (!s?._changeRoom) return false;
    s._changeRoom({ to: id, spawn: { x, y, facing: 'down' } });
    return true;
  },
  setFlag(name, value = true) {
    const s = app.scene;
    if (!s?.save) return false;
    s.save.flags[name] = value;
    return true;
  },
  addEvidence(id) {
    const s = app.scene;
    if (!s?.save) return false;
    if (!s.save.evidence.includes(id)) s.save.evidence.push(id);
    return true;
  },
  state() {
    const s = app.scene;
    if (!s?.room) return null;
    return {
      room: s.room.id,
      x: Math.round(s.player.x),
      y: Math.round(s.player.y),
      mode: s.mode,
      puzzle: s.puzzle ? s.puzzle.constructor.name : null,
      resonance: !!s.resonance,
      hintStage: s.puzzle?.hintStage ?? null,
      locks: s.puzzle?.locks ?? null,
      gate: s.puzzle?.gate ?? null,
      offset: s.puzzle?.offset ?? null,
      corr: s.puzzle?.correlation ? +s.puzzle.correlation().toFixed(3) : null,
      beats: s.puzzle?.beats ? [...s.puzzle.beats] : null,
      cursor: s.puzzle?.cursor ?? null,
      solved: s.puzzle?.solved ?? null,
      solveT: s.puzzle?.solveT ?? null,
      flags: Object.keys(s.save.flags).filter((k) => s.save.flags[k]),
      evidence: s.save.evidence,
    };
  },
};

window.__SIGNAL07__ = {
  app,
  version: VERSION,
  get scene() {
    return app.scene;
  },
  ...(app.qa ? { debug: debugApi } : {}),
};
