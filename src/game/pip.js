// PIP — the station's surviving companion intelligence. Drawn as a tiny
// hovering survey drone whose eye, fins and antennae express its mood.
import { C, withAlpha } from '../art/palette.js';
import { px, circleFill } from '../art/pixel.js';

const MOODS = {
  idle: { eye: C.cyan, glow: C.cyan, ring: C.teal, bob: 1.4 },
  curious: { eye: C.cyanBright, glow: C.cyan, ring: C.tealLite, bob: 2.2 },
  think: { eye: C.amber, glow: C.amberDark, ring: C.steel, bob: 0.6 },
  talk: { eye: C.cyanBright, glow: C.cyan, ring: C.tealLite, bob: 1.0 },
  surprise: { eye: C.amberLite, glow: C.amber, ring: C.amberDeep, bob: 3.0 },
  worry: { eye: C.violetLite, glow: C.violet, ring: C.violetDark, bob: 0.5 },
  happy: { eye: C.greenLite, glow: C.green, ring: C.moss, bob: 2.4 },
  sleep: { eye: C.slate2, glow: C.tealDark, ring: C.slate, bob: 0.4 },
  proud: { eye: C.greenLite, glow: C.green, ring: C.moss, bob: 2.6 },
  alert: { eye: C.amberLite, glow: C.amber, ring: C.amberDeep, bob: 2.8 },
  sad: { eye: C.violetLite, glow: C.violet, ring: C.violetDark, bob: 0.3 },
  excited: { eye: C.cyanBright, glow: C.cyan, ring: C.tealLite, bob: 3.2 },
};

// Chassis skins. Mood still drives the eye and glow; the skin changes the
// hull, fins and accent so shop purchases are visible in the world.
export const PIP_SKINS = {
  default: { fin: C.steel, hull: C.slate, hullLite: C.steel, hullTop: C.steelLite, hullEdge: C.mist, glow: C.cyan, trim: C.tealLite },
  golden: { fin: C.amberDeep, hull: C.amberDark, hullLite: C.amberDeep, hullTop: C.amberLite, hullEdge: C.amberLite, glow: C.amber, trim: C.amberLite },
  prototype: { fin: C.tealDeep, hull: C.tealDark, hullLite: C.teal, hullTop: C.tealLite, hullEdge: C.cyan, glow: C.tealLite, trim: C.cyan },
  corrupted: { fin: C.violetDark, hull: C.violetDark, hullLite: C.violet, hullTop: C.violetLite, hullEdge: C.roseLite, glow: C.violet, trim: C.rose },
  prime: { fin: C.steel, hull: C.ink, hullLite: C.slate2, hullTop: C.white, hullEdge: C.cyanBright, glow: C.cyanBright, trim: C.white },
};

export class Pip {
  constructor(x = 120, y = 140) {
    this.x = x;
    this.skinId = 'default';
    this.skin = PIP_SKINS.default;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.home = { x, y };
    this.mood = 'idle';
    this.moodTime = 0;
    this.phase = Math.random() * 6;
    this.visible = true;
    this.speaking = false;
    this.focus = null;
    this.orbit = 0;
    this.blink = 0;
    this.nextBlink = 2 + Math.random() * 3;
  }

  setSkin(id) {
    this.skinId = PIP_SKINS[id] ? id : 'default';
    this.skin = PIP_SKINS[this.skinId];
  }

  setMood(mood, seconds = 0) {
    if (!MOODS[mood]) return;
    if (this.mood === mood && seconds === 0) return;
    this.mood = mood;
    this.moodTime = seconds;
  }

  snapTo(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.home = { x, y };
  }

  update(dt, player, opts = {}) {
    this.phase += dt;
    if (this.moodTime > 0) {
      this.moodTime -= dt;
      if (this.moodTime <= 0) this.setMood(opts.defaultMood || 'idle');
    }
    this.nextBlink -= dt;
    if (this.nextBlink <= 0) {
      this.blink = 0.13;
      this.nextBlink = 2.2 + Math.random() * 3.4;
    }
    if (this.blink > 0) this.blink -= dt;

    const target = this.focus
      ? { x: this.focus.x + (this.focus.dx ?? 0), y: this.focus.y + (this.focus.dy ?? 0) }
      : opts.hide
        ? this.home
        : this._followTarget(player);

    this.vx += (target.x - this.x) * 9 * dt;
    this.vy += (target.y - this.y) * 9 * dt;
    this.vx *= Math.max(0, 1 - 6.5 * dt);
    this.vy *= Math.max(0, 1 - 6.5 * dt);
    const maxV = this.focus ? 120 : 230;
    const sp = Math.hypot(this.vx, this.vy);
    if (sp > maxV) {
      this.vx = (this.vx / sp) * maxV;
      this.vy = (this.vy / sp) * maxV;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.speaking = !!opts.speaking;
  }

  _followTarget(player) {
    if (!player) return this.home;
    const side = player.facing === 'left' ? 1 : -1;
    this.orbit += 0.011;
    const sway = Math.sin(this.orbit * 2.2) * 4;
    return {
      x: player.x + side * 17 + sway * 0.4,
      y: player.y - 26 + Math.sin(this.orbit) * 2,
    };
  }

  draw(ctx, cam, reducedMotion = false) {
    if (!this.visible) return;
    const m = MOODS[this.mood] || MOODS.idle;
    const sk = this.skin || PIP_SKINS.default;
    const tilt = reducedMotion ? 0 : this.mood === 'curious' ? 1 : this.mood === 'worry' ? -1 : 0;
    const bx = Math.round(this.x - cam.x + tilt);
    const bob = reducedMotion ? 0 : Math.sin(this.phase * m.bob * 1.8) * 1.5;
    const by = Math.round(this.y - cam.y + bob);

    // floor shadow when near the ground
    ctx.fillStyle = withAlpha(C.ink, 0.18);
    ctx.beginPath();
    ctx.ellipse(bx, by + 34, 5, 1.6, 0, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createRadialGradient(bx, by, 0, bx, by, 20);
    g.addColorStop(0, withAlpha(sk.glow || m.glow, 0.26));
    g.addColorStop(1, withAlpha(sk.glow || m.glow, 0));
    ctx.fillStyle = g;
    ctx.fillRect(bx - 20, by - 20, 40, 40);

    px(ctx, bx, by - 12, 1, 4, sk.fin);
    px(ctx, bx, by - 13, 1, 1, Math.sin(this.phase * 3.1) > 0.1 ? m.eye : C.slate2);

    for (const s of [-1, 1]) {
      const flap = reducedMotion ? 0 : Math.round(Math.sin(this.phase * (this.speaking ? 8 : 4) + (s > 0 ? 0 : 1.4)) * 1);
      px(ctx, bx + s * 9, by - 1 + flap, 2, 4, sk.fin);
      px(ctx, bx + s * 9, by - 1 + flap, 1, 1, sk.hullTop);
      px(ctx, bx + s * 8, by + 2 + flap, 1, 1, sk.trim || m.ring);
    }

    circleFill(ctx, bx, by, 7, C.ink);
    circleFill(ctx, bx, by, 6, sk.hull);
    circleFill(ctx, bx, by - 1, 5, sk.hullLite);
    circleFill(ctx, bx - 1, by - 2, 3, sk.hullTop);
    px(ctx, bx - 3, by - 5, 5, 1, sk.hullEdge);
    px(ctx, bx - 6, by - 1, 1, 2, C.navy2);

    px(ctx, bx - 4, by - 2, 9, 5, C.ink);
    px(ctx, bx - 4, by - 2, 9, 1, withAlpha(m.ring, 0.55));

    const blink = this.blink > 0;
    const eyeColor = this.speaking && Math.sin(this.phase * 18) > 0.2 ? C.white : m.eye;
    if (this.mood === 'happy') {
      px(ctx, bx - 3, by, 1, 1, eyeColor);
      px(ctx, bx - 2, by - 1, 1, 1, eyeColor);
      px(ctx, bx - 1, by - 1, 2, 1, eyeColor);
      px(ctx, bx + 1, by - 1, 1, 1, eyeColor);
      px(ctx, bx + 2, by, 1, 1, eyeColor);
      px(ctx, bx - 4, by + 3, 1, 1, withAlpha(C.greenLite, 0.7));
      px(ctx, bx + 4, by + 2, 1, 1, withAlpha(C.greenLite, 0.6));
    } else if (this.mood === 'worry') {
      px(ctx, bx - 3, by - 1, 2, 1, eyeColor);
      px(ctx, bx + 2, by - 1, 2, 1, eyeColor);
      px(ctx, bx - 5, by - 3, 2, 1, withAlpha(C.violetLite, 0.65));
      px(ctx, bx + 4, by - 3, 2, 1, withAlpha(C.violetLite, 0.65));
      px(ctx, bx + 5, by + 3, 1, 2, withAlpha(C.cyan, 0.45));
    } else if (this.mood === 'surprise') {
      px(ctx, bx - 4, by - 2, 8, 4, C.ink);
      px(ctx, bx - 3, by - 1, 6, 3, eyeColor);
      px(ctx, bx - 2, by - 1, 2, 2, C.white);
      px(ctx, bx + 2, by - 1, 1, 1, withAlpha(C.white, 0.7));
      px(ctx, bx - 5, by - 4, 3, 1, withAlpha(C.amber, 0.65));
      px(ctx, bx + 3, by - 4, 3, 1, withAlpha(C.amber, 0.65));
    } else if (this.mood === 'think') {
      px(ctx, bx - 3, by, 6, 2, m.eye);
      px(ctx, bx - 3, by - 1, 6, 1, C.ink);
      px(ctx, bx - 2, by, 1, 1, C.white);
    } else if (blink) {
      px(ctx, bx - 3, by, 6, 1, m.eye);
    } else if (this.mood === 'curious') {
      px(ctx, bx - 3, by - 1, 3, 3, m.eye);
      px(ctx, bx + 1, by, 2, 2, m.eye);
      px(ctx, bx - 2, by - 1, 1, 1, C.white);
      px(ctx, bx + 2, by, 1, 1, withAlpha(C.white, 0.7));
    } else {
      px(ctx, bx - 3, by - 1, 6, 3, m.eye);
      px(ctx, bx - 2, by - 1, 2, 1, C.white);
      px(ctx, bx + 1, by + 1, 1, 1, withAlpha(C.white, 0.6));
    }

    if (this.speaking && !reducedMotion) {
      const pulse = Math.sin(this.phase * 14);
      for (let i = 0; i < 3; i++) {
        const yy = by - 1 + i * 2;
        const len = 2 + Math.round((Math.sin(this.phase * 14 + i) + 1) * 1.5);
        px(ctx, bx + 11, yy, len, 1, withAlpha(i === 1 && pulse > 0 ? C.white : m.eye, 0.45));
      }
    }

    if (!reducedMotion) {
      const t = (this.phase * 3) % 1;
      px(ctx, bx - 1, by + 8, 2, 1, withAlpha(C.cyan, 0.5 * (1 - t)));
      if (t > 0.5) px(ctx, bx, by + 9, 1, 1, withAlpha(C.cyanBright, 0.6 * (1 - t)));
    }

    if (this.mood === 'surprise' && !reducedMotion) {
      const a = Math.sin(this.phase * 8) > 0 ? 1 : 0.4;
      px(ctx, bx - 11, by - 7, 1, 1, withAlpha(C.amber, a));
      px(ctx, bx + 11, by - 6, 1, 1, withAlpha(C.amber, a));
      px(ctx, bx + 9, by - 11, 1, 1, withAlpha(C.amberLite, a));
    }
    if (this.mood === 'think' && !reducedMotion) {
      for (let i = 0; i < 3; i++) {
        const yy = by - 9 - ((this.phase * 6 + i * 3) % 9);
        px(ctx, bx - 7 + i * 4, yy, 1, 1, withAlpha(C.amber, 0.5 - i * 0.1));
      }
    }
    if (this.mood === 'proud' && !reducedMotion) {
      const pulse = Math.sin(this.phase * 10) > 0;
      px(ctx, bx - 4, by - 8, 8, 2, withAlpha(C.greenLite, 0.7));
      px(ctx, bx - 4, by - 8, pulse ? 8 : 4, 1, C.white);
      px(ctx, bx - 2, by - 10, 1, 2, C.white);
      px(ctx, bx + 1, by - 10, 1, 2, C.white);
    }
    if (this.mood === 'alert' && !reducedMotion) {
      const blink = Math.sin(this.phase * 16) > 0.5;
      px(ctx, bx - 6, by - 6, 2, 2, withAlpha(C.amberLite, blink ? 1 : 0.3));
      px(ctx, bx + 4, by - 6, 2, 2, withAlpha(C.amberLite, blink ? 1 : 0.3));
      px(ctx, bx - 1, by - 8, 2, 1, C.amberLite);
    }
    if (this.mood === 'sad' && !reducedMotion) {
      px(ctx, bx - 3, by + 1, 6, 1, withAlpha(C.violetLite, 0.5));
      px(ctx, bx - 2, by + 2, 1, 1, withAlpha(C.violetLite, 0.5));
      px(ctx, bx + 1, by + 2, 1, 1, withAlpha(C.violetLite, 0.5));
      const tear = Math.floor(this.phase * 4) % 3;
      if (tear === 0) px(ctx, bx + 2, by + 2, 1, 1, C.cyanBright);
      if (tear === 1) px(ctx, bx + 2, by + 3, 1, 1, C.cyanBright);
      if (tear === 2) px(ctx, bx + 2, by + 4, 1, 1, C.cyanBright);
    }
    if (this.mood === 'excited' && !reducedMotion) {
      for (let i = 0; i < 4; i++) {
        const a = (this.phase * 10 + i * 1.5) % 6.28;
        const px0 = bx + Math.cos(a) * (10 + i);
        const py0 = by + Math.sin(a) * (10 + i) * 0.5;
        px(ctx, Math.round(px0), Math.round(py0), 1, 1, withAlpha(C.cyanBright, 0.5 + 0.5 * Math.sin(this.phase * 8)));
      }
    }
  }

  drawPortrait(ctx, x, y, scale = 2) {
    const m = MOODS[this.mood] || MOODS.idle;
    const sk = this.skin || PIP_SKINS.default;
    const s = scale;
    circleFill(ctx, x, y, 6 * s, C.ink);
    circleFill(ctx, x, y, 5 * s, sk.hull);
    circleFill(ctx, x, y - s, 5 * s, sk.hullLite);
    px(ctx, x - 2 * s, y - 5 * s, 4 * s, s, sk.hullTop);
    px(ctx, x - 4 * s, y - 2 * s, 8 * s, 4 * s, C.ink);
    if (this.mood === 'happy') {
      px(ctx, x - 2 * s, y, s, s, m.eye);
      px(ctx, x - s, y - s, s, s, m.eye);
      px(ctx, x + s, y, s, s, m.eye);
    } else if (this.mood === 'proud') {
      px(ctx, x - 2 * s, y, s, s, m.eye);
      px(ctx, x - s, y - s, s, s, C.white);
      px(ctx, x + s, y, s, s, m.eye);
    } else if (this.mood === 'alert') {
      px(ctx, x - 2 * s, y - s, 2 * s, s, m.eye);
      px(ctx, x, y - s, 2 * s, s, m.eye);
      px(ctx, x - s, y, s, s, C.white);
    } else if (this.mood === 'sad') {
      px(ctx, x - 2 * s, y - s, 4 * s, 1, m.eye);
      px(ctx, x - s, y + s, 2 * s, s, m.eye);
    } else if (this.mood === 'excited') {
      px(ctx, x - 2 * s, y, s, s, m.eye);
      px(ctx, x - s, y - s, s, s, C.white);
      px(ctx, x + s, y, s, s, m.eye);
      px(ctx, x, y - 2 * s, s, s, C.white);
    } else {
      px(ctx, x - 2 * s, y - s, 4 * s, 2 * s, m.eye);
      px(ctx, x - s, y - s, 2 * s, s, C.white);
    }
    px(ctx, x, y - 9 * s, s, 2 * s, sk.fin);
    px(ctx, x, y - 10 * s, s, s, Math.sin(this.phase * 3) > 0 ? m.eye : C.slate2);
    px(ctx, x - 7 * s, y - s, s, 2 * s, sk.fin);
    px(ctx, x + 7 * s, y - s, s, 2 * s, sk.fin);
  }
}

export const PIP_MOODS = Object.keys(MOODS);
