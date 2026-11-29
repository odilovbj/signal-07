// TRANSMISSION MODE — a six-scene, ~3-minute in-engine presentation built from
// real SIGNAL 07 captures and the game's own terminal language. It never reads
// or writes story saves and returns to the title screen unchanged.
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, vline, circleRing, radialLight } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import { Pip } from '../pip.js';
import { PulsePuzzle } from '../puzzles/pulse.js';

const SCENES = [
  {
    id: 'incoming',
    duration: 20,
    title: 'INCOMING TRANSMISSION',
    cue: 'static',
    script: [
      'OPENING · 0:00–0:20',
      'Say: "Imagine entering an abandoned research station where communication has suddenly stopped."',
      'Let the terminal resolve. Do not rush the title.',
      'Action: none. Let the signal establish the atmosphere.',
    ],
  },
  {
    id: 'why',
    duration: 25,
    title: 'THE OPPORTUNITY',
    cue: 'scan',
    script: [
      'WHY · 0:20–0:45',
      'Say: "Scientific concepts can be difficult to explore through static explanations alone. We wanted to turn curiosity into something people could actively experience."',
      'Point to the waveform becoming interactive. Do not claim learning-outcome research.',
    ],
  },
  {
    id: 'network',
    duration: 25,
    title: 'ENTER THE LUMEN NETWORK',
    cue: 'terminal',
    script: [
      'WORLD · 0:45–1:10',
      'Say: "Players explore a mysterious research network, investigate abandoned facilities, and uncover fragments of a larger story. Along the way they are accompanied by PIP, an AI-inspired research companion."',
      'Cycle through Station 07, the Biosphere and the Observatory.',
    ],
  },
  {
    id: 'gameplay',
    duration: 55,
    title: 'EXPLORE. INVESTIGATE. DISCOVER.',
    cue: 'pulse',
    script: [
      'DEMO · 1:10–2:05',
      'Say: "Players do not simply read about mysterious signals. They investigate them, identify patterns, recover information, and interact with the research environment."',
      'Show movement, a real interaction, the L-07 pulse survey, PIP guidance, and the First Resonance transmission.',
      'Press E in this scene to launch the live playable signal demo.',
      'If you have a prepared save, continue live. Otherwise this capture sequence is the reliable fallback.',
    ],
  },
  {
    id: 'world',
    duration: 35,
    title: 'MORE THAN A SINGLE MYSTERY',
    cue: 'data',
    script: [
      'REPLAYABILITY · 2:05–2:40',
      'Say: "Beyond the central mystery, SIGNAL 07 is built around exploration and discovery: network travel, field investigations, research progression, scanner upgrades, achievements and recovered transmissions."',
      'Show NETWORK, JOBS and SIGNALS. Only claim what is visible in the build.',
    ],
  },
  {
    id: 'final',
    duration: 20,
    title: 'THE NETWORK IS WAITING',
    cue: 'resonance',
    script: [
      'CLOSE · 2:40–3:00',
      'Say: "We built SIGNAL 07 to make scientific exploration feel like an adventure. There is always another signal, another discovery, and another mystery waiting."',
      'Thank the judges. Point to the live URL. Press ESC to return to the title screen.',
    ],
  },
];

const MEDIA = {
  ops: 'docs/media/ops.png',
  biosphere: 'docs/media/biosphere.png',
  observatory: 'docs/media/observatory.png',
  pulse: 'docs/media/pulse.png',
  hint: 'docs/media/hint.png',
  resonance: 'docs/media/transmission.png',
  network: 'docs/media/network.png',
  jobs: 'docs/media/jobs.png',
  signals: 'docs/media/signals.png',
  ending: 'docs/media/ending.png',
};

export class TransmissionScene {
  constructor(app) {
    this.app = app;
    this.index = 0;
    this.sceneT = 0;
    this.total = 0;
    this.auto = true;
    this.notes = false;
    this.muted = false;
    this.leaving = false;
    this.images = {};
    this.demo = null;
    this.pip = new Pip(0, 0);
    this.pip.setMood('curious');
    this.nextRect = { x: 286, y: 198, w: 44, h: 13 };
    this.prevRect = { x: 240, y: 198, w: 42, h: 13 };
    this.exitRect = { x: 338, y: 198, w: 38, h: 13 };
    this.notesRect = { x: 198, y: 198, w: 38, h: 13 };
    for (const [key, src] of Object.entries(MEDIA)) {
      const img = new Image();
      img.src = src;
      this.images[key] = img;
    }
  }

  enter(app) {
    app.audio.setTheme?.('title');
    app.audio.setAmbience?.('station');
    this._cue(app);
  }

  _cue(app) {
    const scene = SCENES[this.index];
    app.audio.sfx(scene.cue, { volume: 0.55 });
    if (scene.id === 'incoming') app.audio.sfx('sonar', { delay: 0.4, volume: 0.35 });
    if (scene.id === 'gameplay') app.audio.sfx('lock', { delay: 0.5, volume: 0.35 });
  }

  go(delta, app) {
    if (this.index + delta < 0) return;
    if (this.index + delta >= SCENES.length) {
      this.back();
      return;
    }
    this.index += delta;
    this.sceneT = 0;
    this._cue(app);
  }

  async back() {
    if (this.leaving) return;
    this.leaving = true;
    this.app.audio.setMuted(false);
    const { TitleScene } = await import('./title.js');
    this.app.changeScene(() => new TitleScene(this.app), { type: 'pixel', sound: 'ui_back' });
  }

  toggleMute() {
    this.muted = !this.muted;
    this.app.audio.setMuted(this.muted);
  }

  toggleFullscreen() {
    this.app.applyFullscreen(!document.fullscreenElement);
  }

  _startDemo(app) {
    this.demo = new PulsePuzzle(app, {
      title: 'TRANSMISSION MODE · LIVE DEMO',
      subtitle: 'REAL GAME MECHANIC · L-07 SIGNAL SURVEY',
      help: '[←→] SWEEP   [SPACE] FILTER   [E] LOCK   [R] CLEAR',
      hintText: 'Sweep the gate onto a burst, then lock three peaks with equal spacing. This is the actual L-07 survey mechanic.',
      hintText2: 'Space engages the noise filter. Each burst has a stable centre; E locks the peak under the gate.',
      hintText3: 'The bursts are evenly spaced. Lock three, and the presentation will show the restored pattern.',
      seed: 0x5eed07,
      period: 44,
      bursts: 4,
      first: 30,
      targetLocks: 3,
      filter: true,
    });
    app.audio.sfx('terminal');
    app.audio.sfx('scan', { delay: 0.08, volume: 0.6 });
  }

  update(dt, app, blocked) {
    if (blocked) return;
    if (this.demo) {
      if (app.input.wasPressed('cancel')) {
        this.demo = null;
        app.audio.sfx('ui_back');
        return;
      }
      if (app.input.wasPressed('hint')) this.demo.showHint?.();
      this.demo.update(dt, app.input, app.audio, app.settings);
      if (this.demo?.solved && this.demo.solveT > 2.4) {
        this.demo = null;
        app.audio.sfx('discovery', { volume: 0.5 });
      }
      return;
    }
    this.total += dt;
    this.sceneT += dt;
    if (this.auto && this.sceneT >= SCENES[this.index].duration) {
      if (this.index < SCENES.length - 1) this.go(1, app);
      else this.auto = false;
    }
    if (app.input.wasPressed('cancel')) return this.back();
    if (this.index === 3 && app.input.wasPressed('interact')) {
      this._startDemo(app);
      return;
    }
    if (app.input.wasPressed('right') || app.input.wasPressed('advance')) this.go(1, app);
    if (app.input.wasPressed('left')) this.go(-1, app);
    if (app.input.wasPressed('notes')) this.notes = !this.notes;
    if (app.input.wasPressed('auto')) this.auto = !this.auto;
    if (app.input.wasPressed('map')) this.toggleMute();
    if (app.input.wasPressed('fullscreen')) this.toggleFullscreen();
    if (app.input.wasPressed('reset')) {
      this.index = 0;
      this.sceneT = 0;
      this.auto = true;
      this._cue(app);
    }

    const p = app.input.pointer;
    if (p.clicked) {
      const hit = (r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
      if (hit(this.exitRect)) return this.back();
      if (hit(this.nextRect)) return this.go(1, app);
      if (hit(this.prevRect)) return this.go(-1, app);
      if (hit(this.notesRect)) this.notes = !this.notes;
    }
  }

  draw(ctx, app) {
    if (this.demo) {
      this.demo.draw(ctx);
      this.demo.drawHint?.(ctx);
      px(ctx, 0, 0, 384, 12, withAlpha(C.ink, 0.86));
      font.draw(ctx, 'LIVE PLAYABLE DEMO · ACTUAL GAME MECHANIC', 12, 2, { color: C.cyanBright });
      font.draw(ctx, 'ESC · EXIT DEMO', 372, 2, { color: C.amberLite, align: 'right' });
      return;
    }
    const scene = SCENES[this.index];
    this._drawBackdrop(ctx);
    if (scene.id === 'incoming') this._drawIncoming(ctx);
    else if (scene.id === 'why') this._drawWhy(ctx);
    else if (scene.id === 'network') this._drawWorld(ctx);
    else if (scene.id === 'gameplay') this._drawGameplay(ctx);
    else if (scene.id === 'world') this._drawMore(ctx);
    else this._drawFinal(ctx);
    this._drawChrome(ctx, app);
    if (this.notes) this._drawNotes(ctx);
  }

  _drawBackdrop(ctx) {
    px(ctx, 0, 0, 384, 216, C.ink);
    ctx.strokeStyle = withAlpha(C.teal, 0.055);
    ctx.lineWidth = 1;
    for (let x = 0; x < 384; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, 216);
      ctx.stroke();
    }
    for (let y = 0; y < 216; y += 16) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(384, y + 0.5);
      ctx.stroke();
    }
  }

  _drawImage(ctx, key, alpha = 1) {
    const img = this.images[key];
    if (img?.complete && img.naturalWidth) {
      ctx.globalAlpha = alpha;
      ctx.drawImage(img, 0, 0, 384, 216);
      ctx.globalAlpha = 1;
      return true;
    }
    px(ctx, 0, 0, 384, 216, withAlpha(C.deep, 0.9));
    font.draw(ctx, 'CAPTURE UNAVAILABLE', 192, 104, { color: C.slate2, align: 'center' });
    return false;
  }

  _panel(ctx, x, y, w, h, accent = C.cyan) {
    px(ctx, x + 1, y + 1, w, h, withAlpha(C.ink, 0.45));
    px(ctx, x, y, w, h, withAlpha(C.ink, 0.82));
    px(ctx, x, y, w, 1, withAlpha(accent, 0.75));
    px(ctx, x, y, 2, h, withAlpha(accent, 0.7));
  }

  _drawChrome(ctx, app) {
    px(ctx, 0, 0, 384, 20, withAlpha(C.ink, 0.88));
    hline(ctx, 0, 20, 384, withAlpha(C.teal, 0.35));
    font.draw(ctx, 'TRANSMISSION MODE', 16, 6, { color: C.cyan });
    font.draw(ctx, `SCENE 0${this.index + 1} / 06`, 368, 6, { color: C.steelLite, align: 'right' });

    px(ctx, 0, 196, 384, 20, withAlpha(C.ink, 0.9));
    hline(ctx, 0, 196, 384, withAlpha(C.teal, 0.28));
    for (let i = 0; i < SCENES.length; i++) {
      const active = i === this.index;
      px(ctx, 16 + i * 14, 202, 10, 2, active ? C.cyanBright : withAlpha(C.slate, 0.7));
    }
    font.draw(ctx, this.auto ? 'AUTO' : 'MANUAL', 112, 200, { color: this.auto ? C.tealLite : C.slate2 });
    font.draw(ctx, this.muted ? 'MUTED' : 'AUDIO', 154, 200, { color: this.muted ? C.rose : C.slate2 });
    font.draw(ctx, 'PREV', 250, 200, { color: this.index > 0 ? C.mist : C.slate2, align: 'center' });
    font.draw(ctx, 'NOTES', 217, 200, { color: this.notes ? C.amberLite : C.steelLite, align: 'center' });
    font.draw(ctx, 'NEXT', 308, 200, { color: C.mist, align: 'center' });
    font.draw(ctx, 'EXIT', 357, 200, { color: C.amberLite, align: 'center' });
    font.draw(ctx, '←→ SCENES   O AUTO   N NOTES   M MUTE   R RESTART   ESC EXIT', 192, 207, {
      color: C.slate2,
      align: 'center',
    });
  }

  _drawIncoming(ctx) {
    const t = this.sceneT;
    for (let i = 0; i < 26; i++) {
      const x = (i * 73 + t * (4 + (i % 4))) % 384;
      const y = (i * 41 + t * (6 + (i % 3))) % 196;
      px(ctx, Math.round(x), Math.round(y + 10), 1, 1, withAlpha(i % 5 === 0 ? C.cyanBright : C.teal, 0.3));
    }
    this._panel(ctx, 30, 34, 324, 58, C.cyan);
    const lines = ['INCOMING TRANSMISSION...', 'SOURCE: STATION 07', 'CONNECTION: UNSTABLE'];
    lines.forEach((line, i) => {
      const chars = Math.max(0, Math.min(line.length, Math.floor((t - i * 0.35) * 40)));
      if (chars > 0) font.draw(ctx, line.slice(0, chars), 40, 43 + i * 12, { color: i === 2 ? C.amberLite : C.mist });
    });
    if (Math.sin(t * 13) > 0.92) px(ctx, 40, 43, 280, 36, withAlpha(C.cyan, 0.07));

    if (t > 6) {
      font.draw(ctx, 'SIGNAL 07', 192, 100, { color: C.bone, scale: 3, align: 'center', shadow: C.ink, shadowOffset: 2 });
      font.draw(ctx, 'THE LUMEN MYSTERY', 192, 134, { color: C.amber, align: 'center' });
      font.draw(ctx, 'EVERY SIGNAL HAS A STORY.', 192, 148, { color: C.steelLite, align: 'center' });
    } else {
      font.draw(ctx, 'ESTABLISHING UPLINK…', 192, 116, { color: C.slate2, align: 'center' });
    }
    // waveform
    hline(ctx, 30, 180, 324, withAlpha(C.teal, 0.25));
    for (let i = 0; i < 324; i++) {
      const v = Math.sin(i * 0.17 + t * 3) * 5 + Math.sin(i * 0.043 - t * 1.3) * 3;
      px(ctx, 30 + i, 180 - Math.round(v), 1, 1, withAlpha(v > 2 ? C.cyanBright : C.teal, 0.75));
    }
    if (t < 2) px(ctx, 0, 0, 384, 216, withAlpha(C.white, 0.08 * (1 - t / 2)));
  }

  _drawWhy(ctx) {
    this._drawImage(ctx, 'pulse', 0.32);
    px(ctx, 0, 20, 384, 176, withAlpha(C.ink, 0.56));
    px(ctx, 12, 26, 228, 146, withAlpha(C.ink, 0.94));
    const g = ctx.createLinearGradient(0, 0, 230, 0);
    g.addColorStop(0, withAlpha(C.ink, 0.96));
    g.addColorStop(1, withAlpha(C.ink, 0.15));
    ctx.fillStyle = g;
    ctx.fillRect(0, 20, 240, 176);
    font.draw(ctx, 'SCIENCE SHOULD BE', 22, 40, { color: C.cyan, scale: 2 });
    font.draw(ctx, 'SOMETHING WE', 22, 58, { color: C.cyan, scale: 2 });
    font.draw(ctx, 'EXPERIENCE.', 22, 76, { color: C.amber, scale: 2 });
    font.drawWrapped(
      ctx,
      'Biological signals, neural rhythms and signal processing are abstract on a static page. Here, they become something you can touch, hear and restore.',
      22,
      102,
      190,
      { color: C.mist, lineHeight: 10, maxLines: 5 }
    );
    this._panel(ctx, 248, 44, 112, 82, C.teal);
    font.draw(ctx, 'STATIC DATA', 258, 52, { color: C.slate2 });
    font.draw(ctx, '↓', 304, 66, { color: C.amber, align: 'center' });
    font.draw(ctx, 'LIVE SIGNAL', 258, 82, { color: C.cyanBright });
    for (let i = 0; i < 92; i++) {
      const v = Math.sin(i * 0.28 + this.sceneT * 4) * 12 + Math.sin(i * 0.11 - this.sceneT) * 4;
      px(ctx, 258 + i, 108 - Math.round(v * 0.55), 1, 1, withAlpha(i % 3 === 0 ? C.cyanBright : C.cyan, 0.8));
    }
    font.draw(ctx, 'GAME VISUAL · L-07', 304, 136, { color: C.slate2, align: 'center' });
  }

  _drawWorld(ctx) {
    const reel = ['ops', 'biosphere', 'observatory'];
    const frame = reel[Math.floor(this.sceneT / 5) % reel.length];
    this._drawImage(ctx, frame, 0.68);
    px(ctx, 0, 20, 384, 176, withAlpha(C.ink, 0.48));
    px(ctx, 12, 26, 240, 154, withAlpha(C.ink, 0.94));
    px(ctx, 0, 150, 384, 46, withAlpha(C.ink, 0.86));
    const g = ctx.createLinearGradient(0, 20, 230, 20);
    g.addColorStop(0, withAlpha(C.ink, 0.97));
    g.addColorStop(1, withAlpha(C.ink, 0.12));
    ctx.fillStyle = g;
    ctx.fillRect(0, 20, 244, 176);
    font.draw(ctx, 'A MYSTERY WAITING', 22, 38, { color: C.cyan, scale: 2 });
    font.draw(ctx, 'TO BE DISCOVERED.', 22, 56, { color: C.amber, scale: 2 });
    font.drawWrapped(
      ctx,
      'A 2D pixel-art science-fiction mystery across the abandoned Lumen Network. Explore, restore signals, recover records and uncover what silenced the stations.',
      22,
      80,
      196,
      { color: C.mist, lineHeight: 10, maxLines: 5 }
    );
    this.pip.drawPortrait(ctx, 48, 154, 2);
    font.draw(ctx, 'PIP', 70, 144, { color: C.cyanBright });
    font.drawWrapped(ctx, 'AI-inspired research companion. Curious, literal, quietly frightened of the dark.', 70, 154, 150, {
      color: C.steelLite,
      lineHeight: 9,
      maxLines: 3,
    });
    const labels = { ops: 'STATION 07', biosphere: 'THE BIOSPHERE', observatory: 'THE OBSERVATORY' };
    font.draw(ctx, labels[frame], 360, 184, { color: C.amberLite, align: 'right' });
    font.draw(ctx, 'REAL IN-GAME LOCATION', 360, 174, { color: C.slate2, align: 'right' });
  }

  _drawGameplay(ctx) {
    const reel = [
      { key: 'pulse', label: 'SIGNAL SURVEY · SWEEP · FILTER · LOCK', sub: 'A real instrument, not a quiz.' },
      { key: 'hint', label: 'PIP GUIDANCE · OBSERVATION → DIRECTION → REASONING', sub: 'Optional, in-character guidance.' },
      { key: 'resonance', label: 'THE FIRST RESONANCE · THE STATION ANSWERS', sub: 'The world answers back.' },
    ];
    const frame = reel[Math.floor(this.sceneT / 18) % reel.length];
    this._drawImage(ctx, frame.key, 0.68);
    px(ctx, 0, 20, 384, 176, withAlpha(C.ink, 0.46));
    px(ctx, 12, 26, 236, 128, withAlpha(C.ink, 0.94));
    px(ctx, 0, 150, 384, 46, withAlpha(C.ink, 0.94));
    const g = ctx.createLinearGradient(0, 20, 240, 20);
    g.addColorStop(0, withAlpha(C.ink, 0.94));
    g.addColorStop(1, withAlpha(C.ink, 0.06));
    ctx.fillStyle = g;
    ctx.fillRect(0, 20, 250, 176);
    font.draw(ctx, 'EXPLORE.', 20, 34, { color: C.cyan, scale: 2 });
    font.draw(ctx, 'INVESTIGATE.', 20, 52, { color: C.cyanBright, scale: 2 });
    font.draw(ctx, 'DISCOVER.', 20, 70, { color: C.amber, scale: 2 });
    font.drawWrapped(ctx, 'Every signal is an interaction. Every restoration is a consequence.', 20, 94, 196, {
      color: C.mist,
      lineHeight: 10,
      maxLines: 3,
    });
    this._panel(ctx, 20, 156, 214, 28, C.teal);
    font.draw(ctx, frame.label, 28, 162, { color: C.cyanBright, maxWidth: 198 });
    font.draw(ctx, frame.sub, 28, 174, { color: C.steelLite, maxWidth: 198 });
    const promptPulse = 0.55 + 0.45 * Math.sin(this.sceneT * 4);
    px(ctx, 20, 134, 196, 16, withAlpha(C.ink, 0.86));
    px(ctx, 20, 134, 2, 16, withAlpha(C.amber, promptPulse));
    font.draw(ctx, 'E · PLAY LIVE SIGNAL DEMO', 27, 138, { color: C.amberLite });
    font.draw(ctx, 'ACTUAL GAME CAPTURE', 360, 184, { color: C.amberLite, align: 'right' });
    font.draw(ctx, 'NO SIMULATED FOOTAGE', 360, 174, { color: C.slate2, align: 'right' });
  }

  _drawMore(ctx) {
    const reel = ['network', 'jobs', 'signals'];
    const frame = reel[Math.floor(this.sceneT / 9) % reel.length];
    this._drawImage(ctx, frame, 0.6);
    px(ctx, 0, 20, 384, 176, withAlpha(C.ink, 0.52));
    px(ctx, 12, 26, 254, 148, withAlpha(C.ink, 0.94));
    px(ctx, 0, 150, 384, 46, withAlpha(C.ink, 0.86));
    const g = ctx.createLinearGradient(0, 20, 250, 20);
    g.addColorStop(0, withAlpha(C.ink, 0.97));
    g.addColorStop(1, withAlpha(C.ink, 0.1));
    ctx.fillStyle = g;
    ctx.fillRect(0, 20, 260, 176);
    font.draw(ctx, 'MORE THAN A', 20, 36, { color: C.cyan, scale: 2 });
    font.draw(ctx, 'SINGLE MYSTERY.', 20, 54, { color: C.amber, scale: 2 });
    const rows = [
      '8 FACILITIES · NETWORK TRAVEL',
      'REPEATABLE FIELD INVESTIGATIONS',
      'RESEARCH LEVELS · CREDITS · SCANNER',
      'SIGNAL MEMORY · TRANSMISSIONS',
      '5 ACHIEVEMENTS · HIDDEN RECORDS',
    ];
    rows.forEach((row, i) => {
      const y = 82 + i * 14;
      px(ctx, 22, y + 1, 4, 4, C.teal);
      font.draw(ctx, row, 32, y, { color: i < 3 ? C.bone : C.mist });
    });
    font.draw(ctx, 'THE WORLD CONTINUES AFTER THE CAMPAIGN', 20, 172, { color: C.cyanBright });
    const labels = { network: 'NETWORK MAP', jobs: 'INVESTIGATION BOARD', signals: 'SIGNAL MEMORY' };
    font.draw(ctx, labels[frame], 360, 184, { color: C.amberLite, align: 'right' });
  }

  _drawFinal(ctx) {
    this._drawImage(ctx, 'resonance', 0.18);
    px(ctx, 0, 20, 384, 176, withAlpha(C.ink, 0.58));
    px(ctx, 40, 132, 304, 62, withAlpha(C.ink, 0.9));
    const cx = 192;
    for (let i = 0; i < 4; i++) {
      const p = ((this.sceneT * 0.25 + i * 0.25) % 1);
      circleRing(ctx, cx, 78, Math.round(12 + p * 90), withAlpha(C.cyan, 0.28 * (1 - p)));
    }
    radialLight(ctx, cx, 78, 130, C.cyan, 0.08);
    this._panel(ctx, 62, 52, 260, 82, C.cyan);
    font.draw(ctx, 'SIGNAL RESTORED', 78, 60, { color: C.greenLite });
    font.draw(ctx, 'NETWORK STATUS: ONLINE', 78, 72, { color: C.mist });
    font.draw(ctx, 'SOURCE: UNKNOWN', 78, 84, { color: C.amberLite });
    font.draw(ctx, 'THE NETWORK IS WAITING.', cx, 102, { color: C.cyanBright, align: 'center' });
    font.draw(ctx, 'SIGNAL 07: THE LUMEN MYSTERY', cx, 142, { color: C.bone, align: 'center' });
    font.draw(ctx, 'https://odilovbj.github.io/signal-07/', cx, 156, { color: C.cyan, align: 'center' });
    font.draw(ctx, 'A STUDENT-BUILT, PROCEDURAL PIXEL MYSTERY', cx, 170, { color: C.slate2, align: 'center' });
    font.draw(ctx, 'THANK YOU FOR LISTENING', cx, 184, { color: C.amber, align: 'center' });
  }

  _drawNotes(ctx) {
    px(ctx, 16, 30, 352, 158, withAlpha(C.ink, 0.94));
    px(ctx, 16, 30, 3, 158, C.amber);
    font.draw(ctx, 'PRESENTER NOTES · HIDDEN FROM AUDIENCE', 24, 36, { color: C.amber });
    font.draw(ctx, 'N · HIDE', 360, 36, { color: C.slate2, align: 'right' });
    let y = 48;
    for (const line of SCENES[this.index].script) {
      const isLabel = /·/.test(line) && line.length < 30;
      font.drawWrapped(ctx, line, 24, y, 328, {
        color: isLabel ? C.cyanBright : C.mist,
        lineHeight: 9,
        maxLines: 3,
      });
      y += isLabel ? 12 : Math.max(18, Math.ceil(line.length / 52) * 9 + 4);
    }
  }
}
