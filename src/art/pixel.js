// Pixel drawing primitives shared by every visual system. All coordinates are
// integers inside the 384x216 render surface; nothing here anti-aliases.
import { C, withAlpha, mix } from './palette.js';
import { mulberry32 } from '../core/rng.js';

export function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function rect(ctx, x, y, w, h, color, thickness = 1) {
  px(ctx, x, y, w, thickness, color);
  px(ctx, x, y + h - thickness, w, thickness, color);
  px(ctx, x, y, thickness, h, color);
  px(ctx, x + w - thickness, y, thickness, h, color);
}

export function hline(ctx, x, y, w, color) {
  px(ctx, x, y, w, 1, color);
}

export function vline(ctx, x, y, h, color) {
  px(ctx, x, y, 1, h, color);
}

export function bevel(ctx, x, y, w, h, opts = {}) {
  const {
    fill = C.slate,
    light = mix(C.slate, C.mist, 0.35),
    dark = mix(C.slate, C.ink, 0.55),
    outline = C.ink,
    thickness = 1,
  } = opts;
  px(ctx, x, y, w, h, fill);
  px(ctx, x, y, w, thickness, light);
  px(ctx, x, y, thickness, h, light);
  px(ctx, x, y + h - thickness, w, thickness, dark);
  px(ctx, x + w - thickness, y, thickness, h, dark);
  if (outline) rect(ctx, x, y, w, h, outline, 1);
}

export function cutCorner(ctx, x, y, w, h, color, size = 2) {
  for (let i = 0; i < size; i++) {
    px(ctx, x + i, y + i, 1, 1, color);
    px(ctx, x + w - 1 - i, y + i, 1, 1, color);
    px(ctx, x + i, y + h - 1 - i, 1, 1, color);
    px(ctx, x + w - 1 - i, y + h - 1 - i, 1, 1, color);
  }
}

export function rivet(ctx, x, y, color = C.steel) {
  px(ctx, x, y, 2, 2, color);
  px(ctx, x, y, 1, 1, mix(color, C.white, 0.35));
}

export function circleFill(ctx, cx, cy, r, color) {
  const rr = Math.round(r);
  for (let y = -rr; y <= rr; y++) {
    const span = Math.floor(Math.sqrt(Math.max(0, rr * rr - y * y)));
    px(ctx, cx - span, cy + y, span * 2 + 1, 1, color);
  }
}

export function circleRing(ctx, cx, cy, r, color, thickness = 1) {
  let x = r;
  let y = 0;
  let err = 1 - r;
  while (x >= y) {
    const pts = [
      [cx + x, cy + y], [cx + y, cy + x], [cx - y, cy + x], [cx - x, cy + y],
      [cx - x, cy - y], [cx - y, cy - x], [cx + y, cy - x], [cx + x, cy - y],
    ];
    for (const [pX, pY] of pts) px(ctx, pX, pY, thickness, thickness, color);
    y += 1;
    if (err < 0) err += 2 * y + 1;
    else {
      x -= 1;
      err += 2 * (y - x) + 1;
    }
  }
}

export function dashedHLine(ctx, x, y, w, color, dash = 2, gap = 2) {
  for (let i = 0; i < w; i += dash + gap) px(ctx, x + i, y, Math.min(dash, w - i), 1, color);
}

export function dither(ctx, x, y, w, h, color, density = 0.25, seed = 1) {
  const rand = mulberry32(seed >>> 0);
  for (let yy = 0; yy < h; yy++) {
    for (let xx = 0; xx < w; xx++) {
      if (rand() < density) px(ctx, x + xx, y + yy, 1, 1, color);
    }
  }
}

export function verticalGradient(ctx, x, y, w, h, top, bottom, steps = 8) {
  for (let i = 0; i < steps; i++) {
    const t = i / Math.max(1, steps - 1);
    px(ctx, x, y + Math.floor((i * h) / steps), w, Math.ceil(h / steps), mix(top, bottom, t));
  }
}

export function glow(ctx, cx, cy, radius, color, alpha = 0.5) {
  const steps = Math.max(3, Math.round(radius / 3));
  for (let i = steps; i > 0; i--) {
    const t = i / steps;
    const a = alpha * (1 - t) * 0.5;
    ctx.fillStyle = withAlpha(color, a);
    const r = radius * t;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function radialLight(ctx, cx, cy, radius, color, alpha = 0.22) {
  const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  g.addColorStop(0, withAlpha(color, alpha));
  g.addColorStop(0.55, withAlpha(color, alpha * 0.45));
  g.addColorStop(1, withAlpha(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
}

export function hazardStripes(ctx, x, y, w, h, a = C.amberDark, b = C.ink) {
  px(ctx, x, y, w, h, a);
  for (let i = -h; i < w; i += 6) {
    for (let yy = 0; yy < h; yy++) {
      const xx = x + i + yy;
      if (xx >= x && xx < x + w) px(ctx, xx, y + yy, 3, 1, b);
    }
  }
}

export function screws(ctx, x, y, w, h, color = C.steel) {
  rivet(ctx, x + 2, y + 2, color);
  rivet(ctx, x + w - 4, y + 2, color);
  rivet(ctx, x + 2, y + h - 4, color);
  rivet(ctx, x + w - 4, y + h - 4, color);
}

// In-world UI frame: notched corners, double border, optional header.
export function framePanel(ctx, x, y, w, h, opts = {}) {
  const {
    fill = withAlpha(C.navy, 0.96),
    edge = C.teal,
    inner = C.slate,
    accent = C.amber,
    title = '',
    cut = 3,
    scanlines = true,
    compact = false,
  } = opts;
  px(ctx, x + 2, y + 3, w, h, withAlpha(C.ink, 0.55));
  px(ctx, x, y, w, h, C.ink);
  px(ctx, x, y, cut, cut, C.ink);
  px(ctx, x + w - cut, y, cut, cut, C.ink);
  px(ctx, x, y + h - cut, cut, cut, C.ink);
  px(ctx, x + w - cut, y + h - cut, cut, cut, C.ink);
  px(ctx, x + 1, y + 1, w - 2, h - 2, inner);
  px(ctx, x + 2, y + 2, w - 4, h - 4, fill);
  hline(ctx, x + cut, y + 1, w - cut * 2, edge);
  hline(ctx, x + 1, y + 2, w - 2, withAlpha(edge, 0.35));
  hline(ctx, x + cut, y + h - 2, w - cut * 2, mix(edge, C.ink, 0.65));
  const L = compact ? 4 : 7;
  for (const [bx, by, dx, dy] of [
    [x + 2, y + 2, 1, 1],
    [x + w - 3, y + 2, -1, 1],
    [x + 2, y + h - 3, 1, -1],
    [x + w - 3, y + h - 3, -1, -1],
  ]) {
    px(ctx, dx > 0 ? bx : bx - L + 1, by, L, 1, accent);
    px(ctx, bx, dy > 0 ? by : by - L + 1, 1, L, accent);
  }
  if (title) {
    px(ctx, x + 8, y + 7, w - 16, 1, withAlpha(C.slate2, 0.8));
    const tw = title.length * 6;
    px(ctx, x + 8, y + 1, tw + 8, 11, fill);
    ctx.fillStyle = fill;
    ctx.fillRect(x + 8, y + 7, tw + 8, 6);
    hline(ctx, x + 10, y + 11, tw + 2, withAlpha(edge, 0.6));
  }
  if (scanlines) {
    ctx.fillStyle = withAlpha(C.ink, 0.16);
    for (let sy = y + 3; sy < y + h - 3; sy += 3) ctx.fillRect(x + 3, sy, w - 6, 1);
  }
  return { x: x + 6, y: y + (title ? 16 : 8), w: w - 12, h: h - (title ? 22 : 14) };
}

let scanlineCanvas = null;
export function fullScreenScanlines(ctx, w, h, alpha = 0.07) {
  if (!scanlineCanvas) {
    scanlineCanvas = document.createElement('canvas');
    scanlineCanvas.width = w;
    scanlineCanvas.height = h;
    const sctx = scanlineCanvas.getContext('2d');
    for (let y = 1; y < h; y += 2) {
      sctx.fillStyle = 'rgba(0,0,0,0.5)';
      sctx.fillRect(0, y, w, 1);
    }
  }
  ctx.globalAlpha = alpha;
  ctx.drawImage(scanlineCanvas, 0, 0);
  ctx.globalAlpha = 1;
}
