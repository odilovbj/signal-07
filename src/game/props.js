// Station furniture and equipment, drawn procedurally in one consistent style:
// 1px dark outlines, top-left light source, cool metal with warm accents.
// Every prop is anchored at its base (x = left, y = bottom) so it sorts
// correctly against the player.
import { C, mix, withAlpha } from '../art/palette.js';
import { px, hline, vline, bevel, screws, circleFill, circleRing, dashedHLine, dither, hazardStripes, radialLight } from '../art/pixel.js';
import { font } from '../art/font.js';

export const PROP_SPECS = {
  signal_desk: { w: 66, h: 44 },
  terminal: { w: 22, h: 34 },
  console: { w: 30, h: 38 },
  server: { w: 18, h: 54 },
  tank: { w: 26, h: 58 },
  crate: { w: 20, h: 18 },
  plant: { w: 18, h: 26 },
  bench: { w: 54, h: 30 },
  microscope: { w: 14, h: 18 },
  shelf: { w: 56, h: 58 },
  reader: { w: 30, h: 36 },
  core: { w: 96, h: 108 },
  power_panel: { w: 24, h: 32 },
  chair: { w: 12, h: 18 },
  window: { w: 78, h: 40 },
  locker: { w: 18, h: 34 },
  cot: { w: 34, h: 16 },
  spool: { w: 16, h: 14 },
  lamp: { w: 10, h: 8 },
  board: { w: 40, h: 28 },
  vent: { w: 18, h: 10 },
  table: { w: 44, h: 24 },
  jar: { w: 10, h: 12 },
  pod: { w: 30, h: 42 },
  doorplate: { w: 26, h: 9 },
  arch: { w: 56, h: 54 },
  suit: { w: 12, h: 28 },
  hatch: { w: 44, h: 20 },
  holo: { w: 64, h: 58 },
  challenge_hub: { w: 32, h: 36 },
  shop_terminal: { w: 24, h: 32 },
};

const screen = (ctx, x, y, w, h, color = C.tealDeep) => {
  px(ctx, x, y, w, h, C.ink);
  px(ctx, x + 1, y + 1, w - 2, h - 2, color);
};

function waveLine(ctx, x, y, w, h, t, color, amp = 3, speed = 2.4, seed = 0) {
  for (let i = 0; i < w; i++) {
    const v = Math.sin(i * 0.42 + t * speed + seed) * amp + Math.sin(i * 0.17 - t * 1.3) * amp * 0.5;
    px(ctx, x + i, Math.round(y + h / 2 + v), 1, 1, color);
  }
}

export function drawProp(ctx, type, x, y, t, o = {}) {
  const fn = PAINTERS[type];
  if (!fn) return;
  fn(ctx, Math.round(x), Math.round(y), t, o);
}

const PAINTERS = {
  signal_desk(ctx, x, y, t, o) {
    const w = 66;
    bevel(ctx, x, y - 14, w, 14, { fill: C.slate, light: C.steelLite, dark: C.navy });
    px(ctx, x + 4, y - 12, w - 8, 3, C.navy2);
    px(ctx, x + 3, y - 1, 3, 1, C.ink);
    px(ctx, x + w - 6, y - 1, 3, 1, C.ink);
    const mx = x + 4;
    const my = y - 42;
    bevel(ctx, mx, my, 38, 26, { fill: C.navy2, light: C.steel, dark: C.ink });
    const sx = mx + 3;
    const sy = my + 3;
    screen(ctx, sx, sy, 32, 18, o.online === false ? C.tealDark : C.tealDeep);
    if (o.online === false) {
      px(ctx, sx + 14, sy + 7, 4, 4, C.slate2);
      dashedHLine(ctx, sx + 4, sy + 12, 24, withAlpha(C.slate2, 0.6), 2, 3);
    } else {
      for (let i = 0; i < 3; i++) {
        waveLine(ctx, sx, sy + 3 + i * 5, 32, 5, t, [C.cyan, C.tealLite, C.cyanDim][i], 1.6, 2 + i * 0.4, i * 2);
      }
      px(ctx, sx, sy + 1, 32, 1, withAlpha(C.cyan, 0.25));
      for (let i = 0; i < 6; i++) px(ctx, sx + 2 + i * 5, sy + 16, 1, 1, withAlpha(C.cyanBright, 0.5));
      const cx = sx + Math.floor((t * 9) % 32);
      px(ctx, cx, sy, 1, 18, withAlpha(C.cyanBright, 0.16));
    }
    bevel(ctx, x + 46, my + 4, 18, 20, { fill: C.navy2, light: C.steel, dark: C.ink });
    screen(ctx, x + 48, my + 6, 14, 14, o.online === false ? C.tealDark : C.tealDeep);
    if (o.online !== false) {
      for (let i = 0; i < 4; i++) {
        const bw = 3 + Math.round(Math.abs(Math.sin(t * 1.3 + i)) * 9);
        px(ctx, x + 50, my + 8 + i * 3, bw, 1, i === 0 ? C.amber : C.tealLite);
      }
    }
    bevel(ctx, x + 10, y - 17, 26, 4, { fill: C.navy, light: C.steel, dark: C.ink });
    for (let i = 0; i < 8; i++) px(ctx, x + 12 + i * 3, y - 16, 2, 1, C.steelLite);
    px(ctx, x + 51, y - 19, 4, 4, C.bone);
    px(ctx, x + 55, y - 18, 1, 2, C.bone);
    px(ctx, x + 52, y - 19, 2, 1, C.amberDark);
    if (Math.sin(t * 1.5) > 0.6) px(ctx, x + 53, y - 21, 1, 1, withAlpha(C.bone, 0.25));
    if (o.online !== false) {
      const g = ctx.createRadialGradient(x + 23, y - 26, 1, x + 23, y - 26, 34);
      g.addColorStop(0, withAlpha(C.cyan, 0.13));
      g.addColorStop(1, withAlpha(C.cyan, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - 12, y - 60, 70, 54);
    }
    screws(ctx, x, y - 14, 66, 14, C.steel);
  },

  terminal(ctx, x, y, t, o) {
    const w = 22;
    bevel(ctx, x + 6, y - 6, 10, 6, { fill: C.navy, light: C.steel, dark: C.ink });
    px(ctx, x + 10, y - 16, 2, 10, C.steel);
    bevel(ctx, x, y - 34, w, 20, { fill: C.navy2, light: C.steel, dark: C.ink });
    screen(ctx, x + 2, y - 32, w - 4, 14, o.online === false ? C.tealDark : C.tealDeep);
    if (o.online === false) {
      px(ctx, x + 9, y - 27, 4, 4, C.slate2);
    } else {
      for (let i = 0; i < 5; i++) {
        const len = 3 + ((Math.sin(t * 1.7 + i * 1.3) + 1) / 2) * 13;
        px(ctx, x + 4, y - 30 + i * 2, Math.round(len), 1, i === 1 ? C.amber : C.tealLite);
      }
    }
    px(ctx, x + 3, y - 16, 16, 1, C.steel);
    for (let i = 0; i < 5; i++) px(ctx, x + 5 + i * 3, y - 15, 2, 1, C.slate);
    const blink = Math.sin(t * 2.2 + x) > 0;
    px(ctx, x + w - 4, y - 34, 1, 1, blink && o.online !== false ? C.amber : C.amberDark);
    screws(ctx, x, y - 34, w, 20, C.steel);
  },

  console(ctx, x, y, t, o) {
    const w = 30;
    bevel(ctx, x, y - 12, w, 12, { fill: C.slate, light: C.steelLite, dark: C.navy });
    bevel(ctx, x + 3, y - 38, w - 6, 26, { fill: C.navy2, light: C.steel, dark: C.ink });
    screen(ctx, x + 5, y - 36, w - 10, 18, o.online === false ? C.tealDark : C.tealDeep);
    if (o.online !== false) {
      for (let i = 0; i < 7; i++) {
        const bh = 2 + Math.round((Math.sin(t * 1.6 + i * 0.9) + 1) * 4);
        px(ctx, x + 7 + i * 3, y - 20 - bh, 2, bh, i === 3 ? C.amber : C.tealLite);
      }
      const dx = x + 7 + Math.floor((t * 6) % (w - 16));
      px(ctx, dx, y - 34, 1, 2, C.cyanBright);
    }
    for (let i = 0; i < 3; i++) {
      const cx = x + 8 + i * 7;
      circleFill(ctx, cx, y - 13, 2, C.slate);
      const a = t * 0.6 + i;
      px(ctx, cx + Math.round(Math.cos(a) * 1.6), y - 13 + Math.round(Math.sin(a) * 1.6), 1, 1, C.amber);
    }
    px(ctx, x + 3, y - 6, w - 6, 1, C.navy);
    screws(ctx, x, y - 12, w, 12, C.steel);
  },

  server(ctx, x, y, t, o) {
    const w = 18;
    bevel(ctx, x, y - 54, w, 54, { fill: C.navy2, light: C.steel, dark: C.ink });
    for (let r = 0; r < 6; r++) {
      const ry = y - 51 + r * 8;
      px(ctx, x + 2, ry, w - 4, 6, C.navy);
      px(ctx, x + 3, ry + 1, w - 6, 1, C.slate);
      // status leds
      const on = Math.sin(t * 1.4 + r * 1.7 + x * 0.3) > 0;
      px(ctx, x + 3, ry + 3, 1, 1, on ? (r % 3 === 0 ? C.amber : C.cyan) : C.tealDeep);
      px(ctx, x + 5, ry + 3, 1, 1, on && r % 2 === 0 ? C.green : C.tealDeep);
      // vents
      for (let i = 0; i < 4; i++) px(ctx, x + 8 + i * 2, ry + 3, 1, 2, C.slate2);
    }
    px(ctx, x + 2, y - 6, w - 4, 3, C.slate);
    for (let i = 0; i < 4; i++) px(ctx, x + 4 + i * 3, y - 5, 2, 1, C.navy);
    screws(ctx, x, y - 54, w, 54, C.steel);
    if (o.online !== false) {
      const g = ctx.createRadialGradient(x + 9, y - 30, 2, x + 9, y - 30, 26);
      g.addColorStop(0, withAlpha(C.cyan, 0.08));
      g.addColorStop(1, withAlpha(C.cyan, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - 16, y - 58, 50, 62);
    }
  },

  tank(ctx, x, y, t, o) {
    const cx = x + 13;
    // base
    bevel(ctx, x + 1, y - 8, 24, 8, { fill: C.slate, light: C.steel, dark: C.ink });
    px(ctx, x + 3, y - 6, 20, 2, C.navy);
    // glass cylinder
    const top = y - 54;
    const h = 46;
    px(ctx, x + 3, top, 20, h, C.ink);
    px(ctx, x + 4, top + 1, 18, h - 2, withAlpha(C.tealDark, 0.55));
    // fluid
    const fluidLevel = o.fluid ?? Math.sin(t * 0.8) * 1.5;
    const fy = top + 12 + Math.round(fluidLevel);
    px(ctx, x + 5, fy, 16, y - 10 - fy, withAlpha(C.moss, 0.55));
    px(ctx, x + 5, fy, 16, 2, withAlpha(C.greenLite, 0.45));
    px(ctx, x + 5, fy + 2, 16, 1, withAlpha(C.green, 0.3));
    // bubbles
    for (let i = 0; i < 5; i++) {
      const bx = x + 7 + ((i * 5 + Math.floor(t * 4)) % 13);
      const by = y - 12 - ((t * (7 + i * 2) + i * 11) % (y - 14 - fy));
      if (by > fy) px(ctx, bx, by, 1, 1, withAlpha(C.greenLite, 0.5));
    }
    // specimen silhouette
    const pulse = 1 + Math.sin(t * 1.4) * 0.4;
    if (o.specimen !== false) {
      circleFill(ctx, cx, y - 26 + Math.round(Math.sin(t * 0.7) * 2), Math.round(4 * pulse), withAlpha(C.teal, 0.55));
      px(ctx, cx - 1, y - 30, 3, 1, withAlpha(C.greenLite, 0.5));
      for (let i = 0; i < 4; i++) {
        const a = t * 0.6 + i * 1.57;
        px(ctx, cx + Math.round(Math.cos(a) * 5), y - 26 + Math.round(Math.sin(a) * 4), 1, 1, withAlpha(C.greenLite, 0.4));
      }
    }
    // glass highlights
    px(ctx, x + 6, top + 2, 1, h - 4, withAlpha(C.white, 0.16));
    px(ctx, x + 19, top + 3, 1, h - 6, withAlpha(C.white, 0.08));
    // rim + top cap
    px(ctx, x + 2, top - 3, 22, 4, C.steel);
    px(ctx, x + 3, top - 3, 20, 1, C.steelLite);
    px(ctx, x + 2, y - 11, 22, 2, C.steel);
    // pipes
    px(ctx, x + 8, top - 8, 2, 5, C.steel);
    px(ctx, x + 14, top - 6, 2, 3, C.steel);
    // label
    px(ctx, x + 5, top + 4, 6, 3, C.bone);
    px(ctx, x + 6, top + 5, 4, 1, C.ink);
    // glow
    const g = ctx.createRadialGradient(cx, y - 30, 2, cx, y - 30, 28);
    g.addColorStop(0, withAlpha(C.green, 0.1));
    g.addColorStop(1, withAlpha(C.green, 0));
    ctx.fillStyle = g;
    ctx.fillRect(cx - 28, y - 60, 56, 60);
  },

  crate(ctx, x, y, t, o) {
    bevel(ctx, x, y - 18, 20, 18, { fill: C.slate, light: C.steel, dark: C.navy });
    px(ctx, x + 2, y - 16, 16, 2, C.navy2);
    px(ctx, x + 2, y - 8, 16, 1, C.navy);
    hazardStripes(ctx, x + 3, y - 6, 8, 3, C.amberDeep, C.ink);
    px(ctx, x + 13, y - 6, 4, 3, C.bone);
    px(ctx, x + 14, y - 5, 2, 1, C.ink);
    px(ctx, x + 1, y - 17, 18, 1, withAlpha(C.white, 0.06));
  },

  plant(ctx, x, y, t, o) {
    // planter
    bevel(ctx, x + 2, y - 7, 14, 7, { fill: C.rust, light: C.sand, dark: C.ink });
    px(ctx, x + 3, y - 6, 12, 1, mix(C.rust, C.amber, 0.3));
    // fronds
    const sway = Math.sin(t * 0.9 + x) * 1;
    const stems = [
      [-5, -15, -7, -22], [-2, -16, -1, -25], [2, -16, 4, -24], [5, -14, 8, -20], [0, -16, 0, -27],
    ];
    for (const [x1, y1, x2, y2] of stems) {
      for (let i = 0; i < 9; i++) {
        const p = i / 8;
        px(ctx, x + 9 + x1 + (x2 - x1) * p + sway * p, y + y1 + (y2 - y1) * p, 1, 1, i > 5 ? C.greenLite : C.moss);
      }
      px(ctx, x + 9 + x2 + sway, y + y2 - 1, 2, 2, o.dry ? C.sand : C.green);
      px(ctx, x + 9 + x2 + sway, y + y2 - 1, 1, 1, o.dry ? C.amber : C.greenLite);
    }
    px(ctx, x + 8, y - 9, 3, 2, C.greenDark);
  },

  bench(ctx, x, y, t, o) {
    const w = 54;
    bevel(ctx, x, y - 12, w, 12, { fill: C.slate, light: C.steelLite, dark: C.navy });
    px(ctx, x + 2, y - 10, w - 4, 1, C.navy2);
    // back shelf riser
    bevel(ctx, x + 2, y - 22, w - 4, 10, { fill: C.navy2, light: C.steel, dark: C.ink });
    for (let i = 0; i < 4; i++) {
      const jx = x + 6 + i * 12;
      px(ctx, jx, y - 20, 7, 7, withAlpha(C.tealLite, 0.18));
      px(ctx, jx, y - 20, 7, 1, C.steel);
      px(ctx, jx, y - 20, 1, 7, withAlpha(C.white, 0.2));
      const jy = y - 19 + (i % 2);
      px(ctx, jx + 2, jy + 1, 3, 4, withAlpha(i % 2 ? C.green : C.cyan, 0.5));
    }
    // instruments on top
    // microscope
    px(ctx, x + 34, y - 16, 5, 2, C.ink);
    px(ctx, x + 35, y - 16, 3, 1, C.steelLite);
    px(ctx, x + 36, y - 24, 1, 8, C.steel);
    px(ctx, x + 36, y - 25, 3, 2, C.steelLite);
    px(ctx, x + 34, y - 21, 2, 1, C.steel);
    // centrifuge
    circleFill(ctx, x + 46, y - 17, 4, C.slate);
    circleRing(ctx, x + 46, y - 17, 4, C.steelLite);
    const a = t * 3;
    px(ctx, x + 46 + Math.round(Math.cos(a) * 2), y - 17 + Math.round(Math.sin(a) * 2), 1, 1, C.amber);
    // notes
    px(ctx, x + 3, y - 4, 10, 3, withAlpha(C.bone, 0.35));
    for (let i = 0; i < 3; i++) px(ctx, x + 4, y - 3 + i, 7, 1, withAlpha(C.ink, 0.4));
    screws(ctx, x, y - 12, w, 12, C.steel);
  },

  shelf(ctx, x, y, t, o) {
    const w = 56;
    bevel(ctx, x, y - 58, w, 58, { fill: C.navy2, light: C.steel, dark: C.ink });
    for (let r = 0; r < 3; r++) {
      const ry = y - 54 + r * 18;
      px(ctx, x + 2, ry, w - 4, 15, C.navy);
      px(ctx, x + 2, ry + 15, w - 4, 1, C.steel);
      const count = 4 + (r % 2);
      for (let i = 0; i < count; i++) {
        const bx = x + 5 + i * 12;
        const bw = 8;
        const bh = 9 + ((i * 5 + r * 3) % 5);
        px(ctx, bx, ry + 15 - bh, bw, bh, [C.steel, C.slate2, C.tealDeep, C.navy2][(i + r) % 4]);
        px(ctx, bx, ry + 15 - bh, bw, 1, C.steelLite);
        px(ctx, bx + 1, ry + 17 - bh, 6, 1, withAlpha(C.bone, 0.25));
        px(ctx, bx + 1, ry + 19 - bh, 4, 1, withAlpha(C.bone, 0.14));
        px(ctx, bx + bw - 2, ry + 16 - bh, 1, 1, Math.sin(t * 1.2 + i + r) > 0.3 ? C.amber : C.amberDark);
      }
    }
    px(ctx, x + 2, y - 4, w - 4, 2, C.slate);
    screws(ctx, x, y - 58, w, 58, C.steel);
    if (o.highlight) {
      dashedHLine(ctx, x, y - 59, w, C.amber, 2, 2);
    }
  },

  reader(ctx, x, y, t, o) {
    const w = 30;
    bevel(ctx, x + 2, y - 10, w - 4, 10, { fill: C.slate, light: C.steelLite, dark: C.navy });
    // angled screen
    bevel(ctx, x + 1, y - 34, w - 2, 24, { fill: C.navy2, light: C.steel, dark: C.ink });
    screen(ctx, x + 4, y - 31, w - 8, 16, o.online === false ? C.tealDark : C.tealDeep);
    if (o.online !== false) {
      for (let i = 0; i < 6; i++) {
        const lw = 4 + ((i * 7 + Math.floor(t * 6)) % 12);
        px(ctx, x + 6, y - 29 + i * 2, Math.min(lw, w - 12), 1, i % 3 === 0 ? C.amber : withAlpha(C.cyan, 0.7));
      }
      px(ctx, x + 6, y - 15, w - 12, 1, withAlpha(C.tealLite, 0.5));
    }
    // slot for tapes
    px(ctx, x + 8, y - 18, 14, 2, C.ink);
    px(ctx, x + 9, y - 17, 12, 1, C.slate);
    screws(ctx, x + 1, y - 34, w - 2, 24, C.steel);
    if (o.highlight) circleRing(ctx, x + w / 2, y - 20, 18, withAlpha(C.amber, 0.35));
  },

  core(ctx, x, y, t, o) {
    const cx = x + 48;
    const lit = o.lit !== false;
    // containment base
    bevel(ctx, x + 6, y - 14, 84, 14, { fill: C.slate, light: C.steelLite, dark: C.ink });
    hazardStripes(ctx, x + 8, y - 11, 80, 4, C.amberDeep, C.ink);
    bevel(ctx, x + 14, y - 22, 68, 8, { fill: C.navy2, light: C.steel, dark: C.ink });
    // pylons
    for (const pxo of [10, 80]) {
      bevel(ctx, x + pxo, y - 92, 10, 78, { fill: C.navy2, light: C.steel, dark: C.ink });
      px(ctx, x + pxo + 2, y - 88, 6, 2, C.steelLite);
      for (let i = 0; i < 6; i++) px(ctx, x + pxo + 3, y - 82 + i * 10, 4, 2, lit ? withAlpha(C.cyan, 0.35 + 0.15 * Math.sin(t * 2 + i)) : C.slate2);
    }
    // central column
    px(ctx, cx - 22, y - 96, 44, 76, C.ink);
    px(ctx, cx - 20, y - 94, 40, 72, C.deep);
    // inner light column
    const glowRamp = lit ? [C.tealDark, C.teal, C.cyanDim, C.cyan, C.cyanBright] : [C.slate, C.slate2, C.steel, C.mist, C.mist];
    for (let i = 0; i < 5; i++) {
      const wgl = 8 + i * 6;
      px(ctx, cx - wgl / 2, y - 88, wgl, 60, withAlpha(glowRamp[i], 0.12 + i * 0.05));
    }
    const pulse = lit ? (Math.sin(t * 0.9) + 1) / 2 : 0.1;
    px(ctx, cx - 2, y - 86, 4, 56, withAlpha(C.cyanBright, 0.25 + pulse * 0.4));
    px(ctx, cx - 1, y - 84, 2, 52, withAlpha(C.white, 0.25 + pulse * 0.35));
    // rings
    for (let i = 0; i < 4; i++) {
      const ry = y - 82 + i * 15;
      const wob = Math.round(Math.sin(t * 0.8 + i) * 1);
      px(ctx, cx - 24 + wob, ry, 48 - wob * 2, 3, C.steel);
      px(ctx, cx - 24 + wob, ry, 48 - wob * 2, 1, C.steelLite);
      px(ctx, cx - 20, ry + 1, 40, 1, lit ? withAlpha(C.cyan, 0.3) : withAlpha(C.mist, 0.12));
    }
    // top emitter
    bevel(ctx, cx - 16, y - 108, 32, 14, { fill: C.navy2, light: C.steel, dark: C.ink });
    px(ctx, cx - 10, y - 105, 20, 4, lit ? C.tealDeep : C.navy);
    for (let i = 0; i < 5; i++) {
      const bx = cx - 9 + i * 4;
      px(ctx, bx, y - 104, 2, 2, lit ? (Math.sin(t * 3 + i) > -0.2 ? C.cyan : C.teal) : C.slate2);
    }
    // ambient glow
    if (lit) {
      const g = ctx.createRadialGradient(cx, y - 62, 4, cx, y - 62, 66);
      g.addColorStop(0, withAlpha(C.cyan, 0.22));
      g.addColorStop(0.5, withAlpha(C.teal, 0.1));
      g.addColorStop(1, withAlpha(C.cyan, 0));
      ctx.fillStyle = g;
      ctx.fillRect(cx - 70, y - 130, 140, 130);
    }
    screws(ctx, x + 6, y - 14, 84, 14, C.steel);
  },

  power_panel(ctx, x, y, t, o) {
    const w = 24;
    bevel(ctx, x, y - 32, w, 32, { fill: C.navy2, light: C.steel, dark: C.ink });
    px(ctx, x + 2, y - 30, w - 4, 10, C.navy);
    px(ctx, x + 3, y - 29, w - 6, 1, C.slate);
    // breaker switches
    for (let i = 0; i < 4; i++) {
      const on = o.powered !== false ? true : i % 2 === 0;
      px(ctx, x + 4 + i * 4, y - 17, 3, 6, C.ink);
      px(ctx, x + 5 + i * 4, on ? y - 16 : y - 13, 1, 3, on ? C.amber : C.slate2);
    }
    // gauge
    circleFill(ctx, x + 8, y - 25, 3, C.slate);
    circleRing(ctx, x + 8, y - 25, 3, C.steelLite);
    const a = -0.9 + (o.powered !== false ? 1.1 : 0);
    px(ctx, x + 8 + Math.round(Math.cos(a) * 2), y - 25 + Math.round(Math.sin(a) * 2), 1, 1, C.rose);
    // labels
    for (let i = 0; i < 3; i++) px(ctx, x + 15, y - 28 + i * 2, 6, 1, withAlpha(C.bone, 0.3));
    if (o.highlight) dashedHLine(ctx, x - 1, y - 33, w + 2, C.amber, 2, 2);
  },

  chair(ctx, x, y, t, o) {
    px(ctx, x + 2, y - 1, 8, 1, withAlpha(C.ink, 0.5));
    // wheels
    px(ctx, x + 2, y - 3, 2, 2, C.ink);
    px(ctx, x + 8, y - 3, 2, 2, C.ink);
    px(ctx, x + 5, y - 8, 2, 5, C.steel);
    px(ctx, x + 1, y - 10, 10, 3, C.slate);
    px(ctx, x + 1, y - 10, 10, 1, C.steelLite);
    px(ctx, x + 1, y - 20, 10, 10, C.slate2);
    px(ctx, x + 1, y - 20, 10, 2, C.steel);
    px(ctx, x + 4, y - 16, 4, 2, C.navy);
    if (o.swivel) px(ctx, x + 2, y - 18, 8, 1, withAlpha(C.amber, 0.4));
  },

  window(ctx, x, y, t, o) {
    const w = 78;
    const h = 40;
    // frame
    px(ctx, x, y - h, w, h, C.ink);
    px(ctx, x + 2, y - h + 2, w - 4, h - 4, C.navy);
    // exterior: dark water/space with drifting motes
    px(ctx, x + 3, y - h + 3, w - 6, h - 6, C.deep);
    for (let i = 0; i < 26; i++) {
      const seed = i * 37;
      const wx = x + 4 + ((seed * 13) % (w - 8));
      const wy = y - h + 4 + ((seed * 29) % (h - 10));
      const drift = Math.sin(t * 0.4 + i) * 1.5;
      const depth = (i % 3) + 1;
      px(ctx, wx + Math.round(drift), wy, depth > 2 ? 2 : 1, 1, withAlpha(i % 5 === 0 ? C.cyan : C.mist, 0.12 + depth * 0.06));
    }
    // distant structure light
    const beam = o.beam !== false ? 0.5 + Math.sin(t * 0.7) * 0.2 : 0;
    if (beam) {
      px(ctx, x + 16, y - h + 12, 3, 14, withAlpha(C.teal, 0.2 * beam));
      px(ctx, x + 18, y - h + 18, 24, 2, withAlpha(C.cyan, 0.1 * beam));
    }
    // glass reflection
    for (let i = 0; i < 4; i++) {
      px(ctx, x + 8 + i * 4, y - h + 5 + i, w - 30 - i * 6, 1, withAlpha(C.white, 0.03));
    }
    // mullions
    const bays = o.bays ?? 3;
    for (let i = 1; i < bays; i++) {
      px(ctx, x + Math.round((w / bays) * i), y - h + 2, 2, h - 4, C.slate);
      px(ctx, x + Math.round((w / bays) * i), y - h + 2, 1, h - 4, C.steel);
    }
    px(ctx, x + 2, y - 2, w - 4, 2, C.slate);
    px(ctx, x + 2, y - 2, w - 4, 1, C.steelLite);
    // grime
    dither(ctx, x + 3, y - h + h - 12, w - 6, 9, withAlpha(C.ink, 0.4), 0.25, 7);
  },

  locker(ctx, x, y, t, o) {
    bevel(ctx, x, y - 34, 18, 34, { fill: C.slate, light: C.steelLite, dark: C.navy });
    px(ctx, x + 1, y - 33, 16, 32, C.navy2);
    px(ctx, x + 2, y - 32, 14, 30, C.slate);
    // vents
    for (let i = 0; i < 4; i++) px(ctx, x + 4, y - 30 + i * 2, 10, 1, C.navy);
    // handle
    px(ctx, x + 13, y - 20, 1, 5, C.steelLite);
    px(ctx, x + 12, y - 19, 3, 1, C.steel);
    // label
    px(ctx, x + 4, y - 18, 5, 3, C.bone);
    px(ctx, x + 5, y - 17, 3, 1, C.ink);
    if (o.open) {
      px(ctx, x + 15, y - 33, 10, 32, C.navy);
      px(ctx, x + 16, y - 32, 8, 30, C.deep);
      px(ctx, x + 17, y - 30, 6, 2, C.slate2);
    }
    screws(ctx, x, y - 34, 18, 34, C.steel);
  },

  cot(ctx, x, y, t, o) {
    bevel(ctx, x, y - 8, 34, 8, { fill: C.slate, light: C.steel, dark: C.ink });
    px(ctx, x + 1, y - 14, 32, 6, C.bone);
    px(ctx, x + 1, y - 14, 32, 1, C.white);
    px(ctx, x + 1, y - 9, 32, 1, C.mist);
    px(ctx, x + 2, y - 17, 8, 3, C.slate2);
    px(ctx, x + 2, y - 16, 8, 1, C.steel);
    dither(ctx, x + 14, y - 14, 16, 5, withAlpha(C.mist, 0.35), 0.18, 3);
  },

  spool(ctx, x, y, t, o) {
    circleFill(ctx, x + 8, y - 8, 7, C.ink);
    circleFill(ctx, x + 8, y - 8, 6, C.steel);
    circleRing(ctx, x + 8, y - 8, 6, C.steelLite);
    circleFill(ctx, x + 8, y - 8, 3, C.deep);
    circleFill(ctx, x + 8, y - 8, 2, C.tealDeep);
    px(ctx, x + 15, y - 8, 1, 1, C.amber);
    if (!o.still) {
      const a = t * 0.4;
      px(ctx, x + 8 + Math.round(Math.cos(a) * 4), y - 8 + Math.round(Math.sin(a) * 4), 1, 1, C.cyanDim);
    }
  },

  board(ctx, x, y, t, o) {
    bevel(ctx, x, y - 28, 40, 28, { fill: C.navy2, light: C.steel, dark: C.ink });
    px(ctx, x + 2, y - 26, 36, 24, C.deep);
    // pinned notes
    const notes = [
      [4, 4, 9, 7, C.bone], [15, 3, 11, 8, C.amberLite], [28, 5, 8, 6, C.bone],
      [6, 14, 10, 7, C.cyan], [19, 13, 9, 8, C.bone], [30, 15, 8, 6, C.amberLite],
    ];
    notes.forEach(([nx, ny, nw, nh, col], i) => {
      const wob = o.flicker && Math.sin(t * 1.1 + i) > 0.85 ? 1 : 0;
      px(ctx, x + nx, y - 26 + ny + wob, nw, nh, col);
      for (let l = 0; l < 3; l++) {
        px(ctx, x + nx + 1, y - 24 + ny + l * 2 + wob, Math.max(2, nw - 3 - l), 1, withAlpha(C.ink, 0.45));
      }
      px(ctx, x + nx + Math.floor(nw / 2), y - 26 + ny + wob, 1, 1, C.rose);
    });
    screws(ctx, x, y - 28, 40, 28, C.steel);
  },

  vent(ctx, x, y, t, o) {
    bevel(ctx, x, y - 10, 18, 10, { fill: C.slate, light: C.steel, dark: C.ink });
    for (let i = 0; i < 4; i++) px(ctx, x + 2, y - 9 + i * 2, 14, 1, C.navy);
    if (Math.sin(t * 0.7 + x) > 0.4) px(ctx, x + 4, y - 15, 1, 1, withAlpha(C.mist, 0.25));
  },

  table(ctx, x, y, t, o) {
    const w = 44;
    bevel(ctx, x, y - 16, w, 6, { fill: C.slate, light: C.steelLite, dark: C.navy });
    px(ctx, x + 3, y - 10, 3, 10, C.steel);
    px(ctx, x + w - 6, y - 10, 3, 10, C.steel);
    px(ctx, x + 3, y - 16, w - 6, 1, C.steelLite);
    // papers + tray
    px(ctx, x + 6, y - 20, 12, 4, C.bone);
    px(ctx, x + 7, y - 19, 9, 1, C.mist);
    px(ctx, x + 8, y - 18, 7, 1, C.mist);
    px(ctx, x + 22, y - 19, 8, 3, C.amberLite);
    px(ctx, x + 23, y - 18, 6, 1, C.amberDark);
    // beaker
    px(ctx, x + 34, y - 24, 6, 8, withAlpha(C.cyan, 0.25));
    px(ctx, x + 34, y - 24, 1, 8, withAlpha(C.white, 0.3));
    px(ctx, x + 35, y - 19, 4, 3, withAlpha(C.tealLite, 0.5));
    px(ctx, x + 34, y - 24, 6, 1, C.white);
  },

  jar(ctx, x, y, t, o) {
    px(ctx, x + 1, y - 10, 8, 10, withAlpha(C.tealLite, 0.2));
    px(ctx, x + 1, y - 10, 1, 10, withAlpha(C.white, 0.3));
    px(ctx, x + 2, y - 6, 6, 5, withAlpha(o.color || C.green, 0.45));
    px(ctx, x, y - 12, 10, 2, C.steel);
    px(ctx, x + 1, y - 12, 8, 1, C.steelLite);
    if (!o.still) px(ctx, x + 4, y - 8 - ((t * 3) % 3), 1, 1, withAlpha(C.white, 0.35));
  },

  pod(ctx, x, y, t, o) {
    // stasis / growth pod
    bevel(ctx, x + 1, y - 8, 28, 8, { fill: C.slate, light: C.steelLite, dark: C.ink });
    px(ctx, x + 4, y - 40, 22, 32, C.ink);
    px(ctx, x + 5, y - 39, 20, 30, withAlpha(C.tealDeep, 0.7));
    const lit = o.lit !== false;
    const bodyY = y - 22 + Math.round(Math.sin(t * 0.9) * 1);
    if (lit) {
      px(ctx, x + 9, bodyY - 6, 12, 14, withAlpha(C.cyan, 0.12));
      circleFill(ctx, x + 15, bodyY - 8, 4, withAlpha(C.green, 0.5));
      px(ctx, x + 11, bodyY - 2, 8, 8, withAlpha(C.green, 0.35));
      px(ctx, x + 14, bodyY - 10, 2, 2, withAlpha(C.greenLite, 0.6));
    }
    for (let i = 0; i < 3; i++) px(ctx, x + 7, y - 38 + i * 10, 1, 6, withAlpha(C.white, 0.12));
    px(ctx, x + 3, y - 42, 24, 3, C.steel);
    px(ctx, x + 4, y - 42, 22, 1, C.steelLite);
    px(ctx, x + 3, y - 10, 24, 2, C.steel);
    // readout
    px(ctx, x + 6, y - 47, 18, 4, C.ink);
    for (let i = 0; i < 5; i++) px(ctx, x + 7 + i * 3, y - 46, 2, 2, lit && Math.sin(t * 2 + i) > 0 ? C.cyan : C.slate2);
    px(ctx, x + 13, y - 51, 4, 4, C.navy2);
    px(ctx, x + 14, y - 50, 2, 2, lit ? C.amber : C.amberDark);
    if (lit) {
      const g = ctx.createRadialGradient(x + 15, y - 28, 2, x + 15, y - 28, 26);
      g.addColorStop(0, withAlpha(C.green, 0.12));
      g.addColorStop(1, withAlpha(C.green, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - 12, y - 54, 54, 54);
    }
  },

  doorplate(ctx, x, y, t, o) {
    px(ctx, x, y - 9, 26, 9, C.ink);
    px(ctx, x + 1, y - 8, 24, 7, o.color || C.navy2);
    px(ctx, x + 2, y - 7, 22, 1, withAlpha(o.trim || C.teal, 0.7));
    if (o.label) {
      // tiny 3x5 letters are drawn by the room label renderer instead
      px(ctx, x + 4, y - 5, 18, 1, withAlpha(C.bone, 0.4));
    }
  },

  lamp(ctx, x, y, t, o) {
    // ceiling fixture hanging into frame
    px(ctx, x + 4, y - 8, 1, 4, C.steel);
    bevel(ctx, x, y - 5, 10, 4, { fill: C.navy2, light: C.steel, dark: C.ink });
    const on = o.on !== false;
    const flicker = on && (o.flicker ? Math.sin(t * 17 + x) > -0.85 : true);
    if (flicker) {
      px(ctx, x + 2, y - 2, 6, 1, C.cyanBright);
      const g = ctx.createRadialGradient(x + 5, y - 2, 1, x + 5, y - 2, 26);
      g.addColorStop(0, withAlpha(C.cyan, 0.12));
      g.addColorStop(1, withAlpha(C.cyan, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - 22, y - 24, 54, 48);
    } else {
      px(ctx, x + 2, y - 2, 6, 1, C.slate);
    }
  },

  arch(ctx, x, y, t, o) {
    const w = 56;
    // posts
    for (const pxo of [0, w - 7]) {
      bevel(ctx, x + pxo, y - 46, 7, 46, { fill: C.slate, light: C.steelLite, dark: C.ink });
      px(ctx, x + pxo + 2, y - 42, 3, 34, C.navy);
      for (let i = 0; i < 5; i++) {
        const on = Math.sin(t * 2.4 + i + pxo) > 0;
        px(ctx, x + pxo + 3, y - 40 + i * 7, 1, 2, on ? C.cyan : C.tealDeep);
      }
    }
    // lintel
    bevel(ctx, x, y - 54, w, 9, { fill: C.navy2, light: C.steelLite, dark: C.ink });
    for (let i = 0; i < 5; i++) {
      const nx = x + 7 + i * 10;
      px(ctx, nx, y - 52, 4, 4, C.steel);
      const spray = 0.25 + 0.2 * Math.sin(t * 3 + i);
      px(ctx, nx + 1, y - 48, 2, 3, withAlpha(C.cyan, spray));
    }
    // status lamp
    const ok = Math.sin(t * 1.6) > -0.4;
    px(ctx, x + w / 2 - 3, y - 51, 6, 2, ok ? C.cyan : C.tealDeep);
    // mist
    for (let i = 0; i < 4; i++) {
      const my = y - 6 - i * 7;
      const mw = 36 - i * 6;
      px(ctx, x + (w - mw) / 2, my, mw, 1, withAlpha(C.cyan, 0.06 + i * 0.01));
    }
  },

  suit(ctx, x, y, t, o) {
    // helmet
    px(ctx, x + 2, y - 28, 8, 7, C.bone);
    px(ctx, x + 3, y - 27, 6, 4, C.tealDeep);
    px(ctx, x + 4, y - 26, 4, 2, withAlpha(C.cyan, 0.6));
    // body
    px(ctx, x + 1, y - 21, 10, 15, C.amberDeep);
    px(ctx, x + 2, y - 20, 8, 13, C.amber);
    px(ctx, x + 2, y - 20, 8, 1, C.amberLite);
    px(ctx, x + 8, y - 20, 2, 13, C.amberDeep);
    // arms + legs
    px(ctx, x - 1, y - 19, 2, 9, C.amberDark);
    px(ctx, x + 11, y - 19, 2, 9, C.amberDark);
    px(ctx, x + 2, y - 6, 3, 6, C.slate);
    px(ctx, x + 7, y - 6, 3, 6, C.slate);
    px(ctx, x + 2, y - 1, 3, 1, C.ink);
    px(ctx, x + 7, y - 1, 3, 1, C.ink);
    // reflective bands
    px(ctx, x + 2, y - 12, 8, 1, C.bone);
    px(ctx, x + 2, y - 9, 8, 1, withAlpha(C.cyan, 0.5));
    // hanging hook
    px(ctx, x + 5, y - 33, 2, 5, C.steel);
    const sway = Math.sin(t * 0.7 + x) * 0.4;
    px(ctx, x + 5 + Math.round(sway), y - 34, 2, 1, C.steelLite);
    // nametag
    px(ctx, x + 3, y - 17, 3, 2, C.navy);
  },

  hatch(ctx, x, y, t, o) {
    const cx = x + 22;
    // recessed frame
    px(ctx, x, y - 16, 44, 16, C.ink);
    px(ctx, x + 1, y - 15, 42, 14, C.navy2);
    px(ctx, x + 2, y - 14, 40, 12, C.deep);
    // circular hatch
    const cy = y - 9;
    for (let i = 0; i < 12; i++) {
      px(ctx, x + 5, y - 14 + i, 34, 1, mix(C.slate, C.ink, i / 12));
    }
    circleFill(ctx, cx, cy, 8, C.slate);
    circleFill(ctx, cx, cy, 6, C.navy);
    circleRing(ctx, cx, cy, 8, C.steelLite);
    // locking wheel
    circleRing(ctx, cx, cy, 4, C.steel);
    px(ctx, cx - 4, cy, 9, 1, C.steelLite);
    px(ctx, cx, cy - 4, 1, 9, C.steelLite);
    px(ctx, cx - 1, cy - 1, 2, 2, C.amberDeep);
    // status
    const locked = o.sealed !== false;
    const blink = Math.sin(t * 2.4) > 0;
    px(ctx, x + 3, y - 15, 2, 2, locked ? (blink ? C.rose : C.roseDark) : C.cyan);
    px(ctx, x + 39, y - 15, 2, 2, locked ? C.amberDark : C.cyan);
    // hazard band
    hazardStripes(ctx, x, y - 2, 44, 3, C.amberDeep, C.ink);
  },

  holo(ctx, x, y, t, o) {
    const cx = x + 32;
    // projector console
    bevel(ctx, x + 4, y - 16, 56, 10, { fill: C.slate, light: C.steelLite, dark: C.ink });
    px(ctx, x + 8, y - 8, 3, 8, C.steel);
    px(ctx, x + 53, y - 8, 3, 8, C.steel);
    px(ctx, x + 8, y - 15, 48, 1, C.navy);
    circleFill(ctx, cx, y - 16, 9, C.steel);
    circleFill(ctx, cx, y - 16, 7, C.tealDeep);
    circleRing(ctx, cx, y - 16, 9, C.steelLite);
    circleFill(ctx, cx, y - 16, 4, withAlpha(C.cyan, 0.8));
    for (let i = 0; i < 18; i++) {
      const w = 30 - i * 1.3;
      px(ctx, cx - w / 2, y - 22 - i * 3, w, 2, withAlpha(C.cyan, 0.05 + i * 0.0025));
    }
    const a = t * 0.5;
    const nodes = [
      [0, -46, 0],
      [Math.round(Math.cos(a) * 24), -32, 1],
      [Math.round(Math.cos(a + 2.1) * 24), -32, 2],
      [Math.round(Math.cos(a + 4.2) * 24), -32, 3],
      [Math.round(Math.cos(a) * 12), -58, 4],
    ];
    for (let i = 1; i < 4; i++) {
      const n = nodes[i];
      const m = nodes[i === 3 ? 1 : i + 1];
      for (let s = 0; s <= 14; s++) {
        px(ctx, cx + n[0] + ((m[0] - n[0]) * s) / 14, n[1] + ((m[1] - n[1]) * s) / 14, 1, 1, withAlpha(C.cyan, 0.28));
      }
      for (let s = 0; s <= 9; s++) {
        px(ctx, cx + (n[0] * s) / 9, n[1] + ((nodes[0][1] - n[1]) * s) / 9, 1, 1, withAlpha(C.teal, 0.32));
      }
    }
    for (const [nx, ny, id] of nodes) {
      const blink = id === 0 || Math.sin(t * 2 + id * 1.7) > -0.3;
      px(ctx, cx + nx - 3, y + ny - 3, 7, 7, withAlpha(blink ? C.cyan : C.teal, 0.7));
      px(ctx, cx + nx - 2, y + ny - 2, 5, 5, blink ? C.white : C.cyanBright);
      if (id === 0) circleRing(ctx, cx + nx, y + ny, 6, withAlpha(C.cyan, 0.35));
      if (id === 4 && Math.sin(t * 3) > 0) {
        px(ctx, cx + nx - 6, y + ny - 5, 12, 1, withAlpha(C.amber, 0.6));
        px(ctx, cx + nx - 1, y + ny - 9, 1, 6, withAlpha(C.amber, 0.6));
      }
    }
    // orbit rings
    for (let k = 0; k < 2; k++) {
      const rr = 26 + k * 8;
      const ry = y - 34 + Math.sin(t * 0.7 + k) * 4;
      for (let i = 0; i < 18; i++) {
        const ang = (i / 18) * Math.PI * 2;
        px(ctx, cx + Math.round(Math.cos(ang) * rr), ry + Math.round(Math.sin(ang) * 6), 1, 1, withAlpha(C.cyan, 0.16));
      }
    }
    const g = ctx.createRadialGradient(cx, y - 40, 2, cx, y - 40, 50);
    g.addColorStop(0, withAlpha(C.cyan, 0.16));
    g.addColorStop(1, withAlpha(C.cyan, 0));
    ctx.fillStyle = g;
    ctx.fillRect(cx - 50, y - 92, 100, 92);
  },

  challenge_hub(ctx, x, y, t) {
    // Central challenge hub - circular platform with data pillars
    const cx = x + 16;
    const cy = y + 18;
    // Base platform
    bevel(ctx, x, cy, 32, 8, { fill: C.slate, light: C.steelLite, dark: C.ink });
    px(ctx, x + 2, cy + 2, 28, 4, C.navy2);
    // Four data pillars
    for (let i = 0; i < 4; i++) {
      const px0 = cx + Math.cos(i * 1.57) * 14;
      const py0 = cy - 28;
      bevel(ctx, px0 - 4, py0, 8, 28, { fill: C.navy2, light: C.steel, dark: C.ink });
      // Pulsing data lines
      for (let j = 0; j < 4; j++) {
        const blink = Math.sin(t * 3 + i * 1.2 + j * 0.8) > 0;
        px(ctx, px0 - 3 + j * 2, py0 + 2 + j * 6, 1, 1, blink ? C.cyanBright : C.teal);
      }
      // Top light
      const topBlink = Math.sin(t * 4 + i) > 0;
      px(ctx, px0 - 2, py0 - 2, 4, 2, topBlink ? C.amber : C.amberDark);
    }
    // Central hologram
    const pulse = 0.3 + 0.7 * Math.sin(t * 2.5);
    radialLight(ctx, cx, cy - 10, 20, C.cyan, 0.08 * pulse);
    for (let r = 4; r < 18; r += 4) {
      circleRing(ctx, cx, cy - 10, r, withAlpha(C.cyan, 0.15 * pulse));
    }
    // Mission indicator
    px(ctx, cx - 10, cy + 6, 20, 10, C.ink);
    px(ctx, cx - 9, cy + 7, 18, 8, C.navy2);
    for (let i = 0; i < 3; i++) {
      const col = Math.sin(t * 2 + i) > 0 ? C.cyan : C.teal;
      px(ctx, cx - 8 + i * 6, cy + 8, 4, 4, col);
    }
    // Label
    px(ctx, cx - 24, y - 4, 48, 1, withAlpha(C.cyan, 0.4));
  },

  shop_terminal(ctx, x, y, t) {
    // Requisition terminal
    const cx = x + 12;
    // Terminal body
    bevel(ctx, x, y, 24, 32, { fill: C.slate, light: C.steelLite, dark: C.ink });
    px(ctx, x + 2, y + 2, 20, 28, C.navy2);
    // Screen
    screen(ctx, x + 4, y + 4, 16, 18, C.tealDeep);
    // Scrolling text on screen
    for (let i = 0; i < 6; i++) {
      const scroll = Math.floor((t * 2 + i) % 8);
      px(ctx, x + 6, y + 6 + i * 3, 12 - scroll, 1, C.tealLite);
    }
    // Buttons
    for (let i = 0; i < 4; i++) {
      const by = y + 24 + i * 2;
      const blink = Math.sin(t * 3 + i) > 0.5;
      px(ctx, x + 4, by, 8, 1, blink ? C.amber : C.amberDark);
      px(ctx, x + 12, by, 8, 1, blink ? C.cyan : C.teal);
    }
    // Card reader
    bevel(ctx, x + 6, y - 6, 12, 6, { fill: C.navy, light: C.steel, dark: C.ink });
    px(ctx, x + 8, y - 4, 8, 2, C.teal);
    // Price display
    px(ctx, x - 2, y + 32, 28, 8, C.ink);
    px(ctx, x, y + 33, 24, 6, C.navy2);
    const gems = Math.floor(t * 3) % 4;
    const sudo = Math.floor(t * 1.5) % 3;
    font.draw(ctx, `${gems}G + ${sudo}S`, cx, y + 36, { color: C.amberLite, align: 'center', scale: 1 });
  },
};
