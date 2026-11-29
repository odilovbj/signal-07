// Room: parses an ASCII station deck into collision + layered pixel art.
// Floors, wall panelling, trim, doors and light pools are all generated from
// the same palette so every deck feels like one continuous structure.
import { C, mix, withAlpha } from '../art/palette.js';
import { px, hline, vline, bevel, rect, circleRing, dashedHLine, dither, hazardStripes } from '../art/pixel.js';
import { font } from '../art/font.js';
import { drawProp, PROP_SPECS } from './props.js';
import { mulberry32 } from '../core/rng.js';

export const TILE = 16;

export class Room {
  constructor(def) {
    this.def = def;
    this.id = def.id;
    this.name = def.name;
    this.sub = def.sub || '';
    this.cols = def.map[0].length;
    this.rows = def.map.length;
    this.width = this.cols * TILE;
    this.height = this.rows * TILE;
    this.wallRows = def.wallRows ?? 3;
    this.wallH = this.wallRows * TILE;
    this.bounds = { x: 0, y: this.wallH, w: this.width, h: this.height - this.wallH };
    this.grid = def.map.map((row) => row.split('').map((ch) => ch === '#' || ch === 'w'));
    this.floorChars = def.map.map((row) => row.split(''));
    this.seed = def.seed ?? 7;
    this.doors = (def.doors || []).map((d) => ({ ...d, w: d.w ?? 40 }));
    this.props = (def.props || []).map((p, i) => {
      const spec = PROP_SPECS[p.type] || { w: 16, h: 16 };
      const w = p.w ?? spec.w;
      const solid = p.solid === false ? null : (p.solidRect ?? { x: p.x, y: p.y - Math.min(12, spec.h), w, h: Math.min(12, spec.h) });
      return { ...p, index: i, w, h: spec.h, solidRect: solid };
    });
    this.lights = def.lights || [];
    this.labels = def.labels || [];
    this.decals = def.decals || [];
    this.acts = def.acts || [];
    this.ambience = def.ambience || 'ops';
    this.theme = def.theme || C.teal;
    this.dustSeed = mulberry32(this.seed * 71 + 13);
    this.motes = [];
    const count = def.motes ?? 26;
    for (let i = 0; i < count; i++) {
      this.motes.push({
        x: this.dustSeed() * this.width,
        y: this.wallH + this.dustSeed() * (this.height - this.wallH),
        sp: 3 + this.dustSeed() * 8,
        drift: (this.dustSeed() - 0.5) * 5,
        a: 0.05 + this.dustSeed() * 0.12,
        phase: this.dustSeed() * 6.28,
      });
    }
  }

  isWallTile(tx, ty) {
    if (tx < 0 || ty < 0 || tx >= this.cols || ty >= this.rows) return true;
    return this.grid[ty][tx];
  }

  isSolidAt(x, y, w = 9, h = 6, filter = null) {
    const left = x - w / 2;
    const right = x + w / 2;
    const top = y - h;
    const bottom = y;
    if (left < 4 || right > this.width - 4 || top < this.wallH + 2 || bottom > this.height - 2) return true;
    const x0 = Math.floor(left / TILE);
    const x1 = Math.floor((right - 0.01) / TILE);
    const y0 = Math.floor(top / TILE);
    const y1 = Math.floor((bottom - 0.01) / TILE);
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this.isWallTile(tx, ty)) return true;
      }
    }
    for (const p of this.props) {
      const r = p.solidRect;
      if (!r) continue;
      if (filter && filter(p) === false) continue;
      if (right > r.x && left < r.x + r.w && bottom > r.y && top < r.y + r.h) return true;
    }
    return false;
  }

  propAt(id) {
    return this.props.find((p) => p.id === id) || null;
  }

  doorForTrigger(x, y) {
    for (const d of this.doors) {
      const r = this.triggerRect(d);
      if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return d;
    }
    return null;
  }

  triggerRect(d) {
    if (d.side === 'north') return { x: d.x, y: this.wallH - 2, w: d.w, h: 20 };
    if (d.side === 'south') return { x: d.x, y: this.height - 22, w: d.w, h: 20 };
    if (d.side === 'west') return { x: 0, y: d.y, w: 26, h: 26 };
    return { x: this.width - 26, y: d.y, w: 26, h: 26 };
  }

  // ---- rendering --------------------------------------------------------

  drawBase(ctx, cam, t, opts = {}) {
    const ox = Math.round(cam.x);
    const oy = Math.round(cam.y);
    ctx.save();
    ctx.translate(-ox, -oy);
    this._drawVoid(ctx, t, opts);
    this._drawFloor(ctx, ox, oy, t, opts);
    this._drawWalls(ctx, t, opts);
    this._drawDoors(ctx, t, opts);
    this._drawLights(ctx, t, opts);
    this._drawLabels(ctx, opts);
    ctx.restore();
  }

  _drawVoid(ctx, t, opts) {
    px(ctx, 0, 0, this.width, this.wallH, C.deep);
  }

  _drawFloor(ctx, ox, oy, t, opts) {
    const theme = this.theme;
    const y0 = Math.max(this.wallRows, Math.floor(oy / TILE));
    const x0 = Math.max(0, Math.floor(ox / TILE));
    const x1 = Math.min(this.cols - 1, Math.ceil((ox + 384) / TILE));
    const y1 = Math.min(this.rows - 1, Math.ceil((oy + 216) / TILE));
    for (let ty = y0; ty <= y1; ty++) {
      for (let tx = x0; tx <= x1; tx++) {
        if (this.grid[ty][tx]) continue;
        const fx = tx * TILE;
        const fy = ty * TILE;
        const ch = this.floorChars[ty][tx];
        const hash = (tx * 73856093) ^ (ty * 19349663) ^ this.seed;
        const rnd = ((hash >>> 0) % 1000) / 1000;
        let base = C.navy;
        let line = C.navy2;
        if (ch === ',') { base = C.deep; line = C.slate; }
        else if (ch === ':') { base = C.navy; line = C.tealDark; }
        else if (ch === '~') { base = C.navy; line = C.navy2; }
        px(ctx, fx, fy, TILE, TILE, base);
        const majorX = tx % 2 === 0;
        const majorY = ty % 2 === 0;
        // plate seams: strong on a 32px bay grid, faint inside
        px(ctx, fx, fy, TILE, 1, majorY ? line : withAlpha(line, 0.4));
        px(ctx, fx, fy, 1, TILE, majorX ? line : withAlpha(line, 0.32));
        if (majorY) px(ctx, fx + 1, fy + 1, TILE - 1, 1, withAlpha(C.steel, 0.13));
        if (majorX) px(ctx, fx + 1, fy + 1, 1, TILE - 1, withAlpha(C.steel, 0.09));
        // subtle wear
        if (rnd > 0.86) {
          px(ctx, fx + 3 + Math.floor(rnd * 9), fy + 6, 2, 1, withAlpha(C.steel, 0.14));
          px(ctx, fx + 6, fy + 9 + Math.floor(rnd * 4), 1, 1, withAlpha(C.mist, 0.08));
        }
        if (ch === ',') {
          for (let g = 2; g < TILE - 1; g += 3) {
            px(ctx, fx + g, fy + 2, 1, TILE - 3, C.deep);
            px(ctx, fx + 2, fy + g, TILE - 3, 1, C.deep);
          }
        }
        if (ch === ':') {
          // cable run
          px(ctx, fx + 2, fy + 7, TILE - 4, 2, C.deep);
          px(ctx, fx + 2, fy + 7, TILE - 4, 1, C.tealDeep);
          if ((tx + ty) % 5 === 0) px(ctx, fx + 6, fy + 7, 3, 1, withAlpha(C.cyan, 0.2 + 0.1 * Math.sin(t * 2 + tx)));
        }
        if (ch === '~') {
          px(ctx, fx, fy + 5, TILE, 6, C.amberDeep);
          for (let i = 0; i < TILE; i += 4) px(ctx, fx + i, fy + 5, 2, 6, C.ink);
          px(ctx, fx, fy + 5, TILE, 1, C.amberDark);
        }
        // center rivet on structural plates
        if ((tx % 2 === 0 && ty % 2 === 0) || (tx % 2 === 1 && ty % 2 === 1)) {
          px(ctx, fx + 7, fy + 7, 2, 2, withAlpha(C.steel, 0.25));
          px(ctx, fx + 7, fy + 7, 1, 1, withAlpha(C.mist, 0.16));
        }
      }
    }
    // ambient occlusion under the wall band and room edges
    for (let i = 0; i < 10; i++) {
      px(ctx, 0, this.wallH + i, this.width, 1, withAlpha(C.ink, 0.3 * (1 - i / 10)));
    }
    px(ctx, 0, this.wallH, this.width, 2, withAlpha(C.ink, 0.35));
    // floor decals (stencils, guide lines)
    for (const d of this.decals) {
      if (d.kind === 'stencil') {
        font.draw(ctx, d.text, d.x, d.y, {
          color: withAlpha(d.color || C.teal, d.alpha ?? 0.16),
          scale: d.scale || 3,
          align: 'center',
        });
      } else if (d.kind === 'line') {
        dashedHLine(ctx, d.x, d.y, d.w || 40, withAlpha(d.color || C.amber, d.alpha ?? 0.2), 4, 4);
      } else if (d.kind === 'circle') {
        ctx.strokeStyle = withAlpha(d.color || C.teal, d.alpha ?? 0.18);
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, d.rx || 20, d.ry || 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // threshold strips in front of doors
    for (const d of this.doors) {
      if (d.side === 'north') {
        hazardStripes(ctx, d.x, this.wallH, d.w, 3, C.amberDeep, C.ink);
        px(ctx, d.x, this.wallH + 3, d.w, 1, C.ink);
      } else if (d.side === 'south') {
        hazardStripes(ctx, d.x, this.height - 6, d.w, 3, C.amberDeep, C.ink);
      }
    }
  }

  _drawWalls(ctx, t, opts) {
    const h = this.wallH;
    // back wall
    px(ctx, 0, 0, this.width, h, C.navy2);
    // upper structural band
    px(ctx, 0, 0, this.width, 10, C.deep);
    px(ctx, 0, 10, this.width, 1, C.ink);
    // pipes and cable tray
    px(ctx, 0, 3, this.width, 2, C.slate);
    px(ctx, 0, 3, this.width, 1, C.steelLite);
    for (let x = 8; x < this.width; x += 48) {
      px(ctx, x, 2, 6, 3, C.steel);
      px(ctx, x + 1, 2, 4, 1, C.steelLite);
    }
    px(ctx, 0, 7, this.width, 2, C.navy);
    for (let x = 0; x < this.width; x += 24) px(ctx, x, 7, 14, 1, withAlpha(C.teal, 0.18));
    // panels
    const seam = 32;
    for (let x = 0; x < this.width; x += seam) {
      px(ctx, x, 12, 1, h - 18, mix(C.navy2, C.ink, 0.45));
      px(ctx, x + 1, 12, 1, h - 18, withAlpha(C.steel, 0.16));
      // panel inner border
      px(ctx, x + 3, 14, seam - 5, 1, withAlpha(C.steel, 0.12));
      px(ctx, x + 3, h - 10, seam - 5, 1, withAlpha(C.ink, 0.25));
      // rivets
      px(ctx, x + 4, 15, 1, 1, withAlpha(C.mist, 0.2));
      px(ctx, x + seam - 5, 15, 1, 1, withAlpha(C.mist, 0.2));
    }
    // horizontal seam
    px(ctx, 0, 28, this.width, 1, withAlpha(C.ink, 0.45));
    px(ctx, 0, 29, this.width, 1, withAlpha(C.steel, 0.1));
    // base trim
    px(ctx, 0, h - 7, this.width, 4, C.slate);
    px(ctx, 0, h - 7, this.width, 1, C.steelLite);
    px(ctx, 0, h - 3, this.width, 1, withAlpha(C.ink, 0.7));
    for (let x = 6; x < this.width; x += 16) px(ctx, x, h - 6, 2, 2, withAlpha(C.ink, 0.35));
    // structural ribs and wall light strips
    for (let x = 48; x < this.width; x += 96) {
      const nearDoor = this.doors.some((d) => d.side === 'north' && Math.abs(d.x + d.w / 2 - x) < 52);
      if (nearDoor) continue;
      px(ctx, x, 10, 6, h - 16, C.deep);
      px(ctx, x + 1, 10, 1, h - 16, C.slate);
      px(ctx, x + 5, 10, 1, h - 16, C.ink);
      px(ctx, x + 2, 12, 2, 2, C.steelLite);
      px(ctx, x + 2, h - 12, 2, 2, C.steelLite);
      px(ctx, x + 2, 18, 2, h - 36, withAlpha(this.theme, 0.15));
      const pulse = 0.25 + 0.15 * Math.sin(t * 1.2 + x);
      px(ctx, x + 2, 22, 1, h - 44, withAlpha(C.cyan, pulse * 0.5));
    }
    // ceiling shadow gradient
    for (let i = 0; i < 8; i++) {
      px(ctx, 0, 10 + i, this.width, 1, withAlpha(C.ink, 0.22 * (1 - i / 8)));
    }
    // scattered wall details: vents, junction boxes
    const details = this.def.wallDetails || [];
    for (const d of details) {
      if (d.kind === 'vent') {
        bevel(ctx, d.x, d.y, 20, 12, { fill: C.slate, light: C.steel, dark: C.ink });
        for (let i = 0; i < 4; i++) px(ctx, d.x + 3, d.y + 2 + i * 2, 14, 1, C.navy);
      } else if (d.kind === 'box') {
        bevel(ctx, d.x, d.y, 14, 16, { fill: C.navy2, light: C.steel, dark: C.ink });
        px(ctx, d.x + 3, d.y + 3, 8, 6, C.deep);
        px(ctx, d.x + 4 + (Math.sin(t * 2) > 0 ? 1 : 0), d.y + 5, 1, 1, C.amber);
        px(ctx, d.x + 4, d.y + 12, 6, 1, withAlpha(C.bone, 0.25));
      } else if (d.kind === 'stripe') {
        hazardStripes(ctx, d.x, d.y, d.w || 40, 4, C.amberDeep, C.ink);
      } else if (d.kind === 'pipe') {
        px(ctx, d.x, d.y, 3, h - d.y - 6, C.steel);
        px(ctx, d.x, d.y, 1, h - d.y - 6, C.steelLite);
        for (let y = d.y + 6; y < h - 8; y += 18) {
          px(ctx, d.x - 1, y, 5, 2, C.slate);
        }
      }
    }
    // side / bottom walls
    for (let ty = this.wallRows; ty < this.rows; ty++) {
      for (let tx = 0; tx < this.cols; tx++) {
        if (!this.grid[ty][tx]) continue;
        const x = tx * TILE;
        const y = ty * TILE;
        if (ty * TILE >= this.height - TILE) {
          px(ctx, x, y, TILE, TILE, C.deep);
          px(ctx, x, y, TILE, 2, C.slate);
          hazardStripes(ctx, x, y + 4, TILE, 3, C.amberDeep, C.ink);
        } else if (tx === 0 || tx === this.cols - 1) {
          const inward = tx === 0 ? 1 : -1;
          px(ctx, x, y, TILE, TILE, C.navy2);
          // wall face panel
          px(ctx, x + (tx === 0 ? 0 : TILE - 7), y, 7, TILE, C.deep);
          px(ctx, x + (tx === 0 ? 2 : TILE - 5), y + 1, 3, TILE - 2, C.slate);
          px(ctx, x + (tx === 0 ? 4 : TILE - 5), y, 1, TILE, C.ink);
          // inner edge light
          const edgeX = tx === 0 ? TILE - 1 : 0;
          px(ctx, x + edgeX, y, 1, TILE, withAlpha(C.steelLite, 0.5));
          // shadow cast onto the floor
          ctx.fillStyle = withAlpha(C.ink, 0.28);
          ctx.fillRect(tx === 0 ? TILE : 0, y, 8, TILE);
          px(ctx, x + (tx === 0 ? TILE - 2 : 0), y + 3, 1, TILE - 6, withAlpha(C.cyan, 0.1 + 0.05 * Math.sin(t * 1.4 + y)));
        } else {
          px(ctx, x, y, TILE, TILE, C.navy2);
          px(ctx, x, y, TILE, 1, C.slate);
          px(ctx, x + (tx % 2 ? 0 : TILE - 1), y, 1, TILE, C.ink);
          for (let g = 3; g < TILE; g += 4) px(ctx, x + 2, y + g, TILE - 4, 1, withAlpha(C.ink, 0.25));
          px(ctx, x, y, 1, TILE, C.steelLite);
        }
      }
    }
  }

  _drawDoors(ctx, t, opts) {
    const states = opts.doorStates || {};
    for (const d of this.doors) {
      const state = states[d.id] || 'open';
      if (d.side === 'north') {
        const x = d.x;
        const w = d.w;
        const top = 8;
        const h = this.wallH - top;
        // outer housing
        bevel(ctx, x - 10, top - 2, w + 20, h + 2, { fill: C.slate, light: C.steelLite, dark: C.ink });
        // recessed neck
        px(ctx, x - 6, top + 2, w + 12, h - 2, C.ink);
        px(ctx, x - 4, top + 4, w + 8, h - 4, C.deep);
        const open = state === 'open';
        const locked = state === 'locked';
        // interior light
        const inner = ctx.createLinearGradient(x, top, x, this.wallH);
        inner.addColorStop(0, withAlpha(locked ? C.amber : open ? C.cyan : C.rose, open ? 0.3 : 0.16));
        inner.addColorStop(0.45, withAlpha(locked ? C.amberDeep : C.teal, 0.16));
        inner.addColorStop(1, withAlpha(C.ink, 0.9));
        ctx.fillStyle = inner;
        ctx.fillRect(x - 3, top + 5, w + 6, h - 5);
        // light spill on floor
        const spill = ctx.createLinearGradient(0, this.wallH, 0, this.wallH + 22);
        spill.addColorStop(0, withAlpha(locked ? C.amber : C.cyan, open ? 0.16 : 0.07));
        spill.addColorStop(1, withAlpha(C.ink, 0));
        ctx.fillStyle = spill;
        ctx.fillRect(x - 6, this.wallH, w + 12, 22);
        // sliding panels
        const slide = open ? 0 : Math.round(w * 0.46);
        px(ctx, x - 3, top + 5, 8 + slide, h - 5, C.slate2);
        px(ctx, x + w - 5 - slide, top + 5, 8 + slide, h - 5, C.slate2);
        px(ctx, x - 3, top + 5, 8 + slide, 1, C.steelLite);
        px(ctx, x + w - 5 - slide, top + 5, 8 + slide, 1, C.steelLite);
        for (let i = 0; i < 3; i++) {
          px(ctx, x + 2, top + 12 + i * 8, 4, 2, withAlpha(C.ink, 0.5));
          px(ctx, x + w - 6, top + 12 + i * 8, 4, 2, withAlpha(C.ink, 0.5));
        }
        if (!open) {
          px(ctx, x + w / 2, top + 6, 1, h - 8, C.ink);
          px(ctx, x + w / 2 - 4, top + Math.round(h / 2), 8, 3, C.steel);
          px(ctx, x + w / 2 - 1, top + Math.round(h / 2) + 1, 2, 1, locked ? C.amber : C.roseLite);
        }
        // lintel + lamp
        px(ctx, x - 10, top - 4, w + 20, 3, C.navy2);
        px(ctx, x - 8, top - 5, w + 16, 1, C.steelLite);
        const blink = locked ? Math.sin(t * 4) > 0 : open;
        px(ctx, x + w / 2 - 6, top - 3, 12, 1, blink ? (locked ? C.amber : open ? C.cyanBright : C.rose) : C.ink);
        // side posts
        px(ctx, x - 9, top, 2, h, C.steelLite);
        px(ctx, x + w + 7, top, 2, h, C.steelLite);
        for (let i = 0; i < 3; i++) {
          px(ctx, x - 11, top + 8 + i * 10, 3, 2, withAlpha(C.amber, locked ? 0.5 : 0.2));
          px(ctx, x + w + 8, top + 8 + i * 10, 3, 2, withAlpha(C.cyan, 0.4));
        }
        // plate (floor level so HUD never covers it)
        if (d.label) {
          const lw = font.measure(d.label) + 14;
          const lx = Math.round(x + w / 2 - lw / 2);
          px(ctx, lx, this.wallH - 14, lw, 10, C.navy);
          px(ctx, lx, this.wallH - 14, lw, 1, withAlpha(C.amber, 0.8));
          font.draw(ctx, d.label, x + w / 2, this.wallH - 12, { color: C.bone, align: 'center' });
        }
      } else if (d.side === 'south') {
        const x = d.x;
        const w = d.w;
        const y = this.height - TILE;
        px(ctx, x - 3, y - 4, w + 6, TILE + 4, C.ink);
        px(ctx, x, y, w, TILE, C.deep);
        const g = ctx.createLinearGradient(0, y, 0, this.height);
        g.addColorStop(0, withAlpha(C.ink, 0.9));
        g.addColorStop(1, withAlpha(C.tealDeep, 0.55));
        ctx.fillStyle = g;
        ctx.fillRect(x, y, w, TILE);
        px(ctx, x - 2, y, 2, TILE, C.steel);
        px(ctx, x + w, y, 2, TILE, C.steel);
        for (let i = 0; i < 5; i++) px(ctx, x + 4 + i * ((w - 8) / 4), y + 4, 6, 1, withAlpha(C.steelLite, 0.4));
        if (d.label) font.draw(ctx, d.label, x + w / 2, y - 12, { color: C.mist, align: 'center' });
        px(ctx, x + w / 2 - 1, y + 2, 2, 1, withAlpha(C.cyan, 0.3 + 0.2 * Math.sin(t * 2)));
      } else {
        const isWest = d.side === 'west';
        const side = isWest ? 0 : this.width - 26;
        const y = d.y;
        const h = 26;
        const open = state === 'open';
        const locked = state === 'locked';
        bevel(ctx, side, y - 4, 26, h + 8, { fill: C.slate, light: C.steelLite, dark: C.ink });
        px(ctx, side + (isWest ? 3 : 6), y, 20, h, C.ink);
        const g = ctx.createLinearGradient(side, y, side + 26, y + h);
        g.addColorStop(0, withAlpha(locked ? C.amber : C.cyan, 0.12));
        g.addColorStop(1, withAlpha(C.ink, 0.92));
        ctx.fillStyle = g;
        ctx.fillRect(side + (isWest ? 4 : 7), y + 1, 18, h - 2);
        const slide = open ? 0 : 8;
        px(ctx, side + (isWest ? 4 : 7), y + 1, 18, 9 - (open ? 0 : 0), C.slate2);
        px(ctx, side + (isWest ? 4 : 7), y + h - 9 - slide, 18, 8, C.slate2);
        px(ctx, side + (isWest ? 4 : 7), y + 1, 18, 1, C.steelLite);
        if (!open) {
          px(ctx, side + (isWest ? 4 : 7), y + Math.round(h / 2), 18, 1, C.ink);
          px(ctx, side + (isWest ? 10 : 13), y + Math.round(h / 2) - 1, 5, 3, locked ? C.amber : C.roseLite);
        }
        px(ctx, side + (isWest ? 1 : 22), y + 3, 2, h - 6, open ? C.cyan : locked ? C.amber : C.rose);
        for (let i = 0; i < 3; i++) {
          px(ctx, side + (isWest ? 5 : 19), y + 5 + i * 7, 2, 1, withAlpha(C.bone, 0.25));
        }
        // hazard threshold
        hazardStripes(ctx, isWest ? 0 : this.width - 20, y + h, 20, 3, C.amberDeep, C.ink);
        if (d.label) {
          const lw = font.measure(d.label) + 10;
          const lx = Math.max(2, Math.min(this.width - lw - 2, side + 13 - lw / 2));
          px(ctx, lx, y - 14, lw, 9, C.navy);
          px(ctx, lx, y - 14, lw, 1, withAlpha(C.teal, 0.6));
          font.draw(ctx, d.label, lx + lw / 2, y - 12, { color: C.bone, align: 'center' });
        }
      }
    }
  }

  _drawLights(ctx, t, opts) {
    const lights = opts.lights || this.lights;
    const fill = this.def.fill;
    if (fill) {
      const fg = ctx.createRadialGradient(fill.x, fill.y, 8, fill.x, fill.y, fill.r || 200);
      fg.addColorStop(0, withAlpha(fill.color || C.teal, fill.alpha ?? 0.06));
      fg.addColorStop(1, withAlpha(fill.color || C.teal, 0));
      ctx.fillStyle = fg;
      ctx.fillRect(0, this.wallH, this.width, this.height - this.wallH);
    }
    for (const l of lights) {
      const flick = l.flicker ? (Math.sin(t * 9 + l.x) > -0.7 ? 1 : 0.35) : 1;
      const pulse = l.pulse ? 0.7 + 0.3 * Math.sin(t * (l.pulseSpeed || 1.5) + l.x * 0.1) : 1;
      const a = (l.alpha ?? 0.16) * flick * pulse;
      const yTop = Math.max(this.wallH, l.y - l.r);
      const yBot = Math.min(this.height, l.y + l.r);
      const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      g.addColorStop(0, withAlpha(l.color || C.cyan, a));
      g.addColorStop(0.55, withAlpha(l.color || C.cyan, a * 0.4));
      g.addColorStop(1, withAlpha(l.color || C.cyan, 0));
      ctx.fillStyle = g;
      ctx.fillRect(l.x - l.r, yTop, l.r * 2, yBot - yTop);
      if (l.fixture) {
        px(ctx, l.x - 5, Math.max(0, l.y - l.r + 2), 10, 2, C.steel);
        px(ctx, l.x - 4, Math.max(0, l.y - l.r + 4), 8, 1, withAlpha(C.cyanBright, 0.55 * flick));
      }
    }
  }

  _drawLabels(ctx, opts) {
    for (const l of this.labels) {
      const color = l.color || C.mist;
      const w = font.measure(l.text, l.scale || 1) + 10;
      if (l.frame !== false) {
        px(ctx, l.x - 5, l.y - 3, w, 12, withAlpha(C.ink, 0.55));
        px(ctx, l.x - 5, l.y - 3, 2, 12, withAlpha(l.accent || C.teal, 0.7));
      }
      font.draw(ctx, l.text, l.x, l.y, { color, scale: l.scale || 1 });
      if (l.sub) font.draw(ctx, l.sub, l.x + 10, l.y + 8, { color: C.steelLite, scale: 1 });
    }
  }

  drawAir(ctx, cam, t) {
    const ox = Math.round(cam.x);
    const oy = Math.round(cam.y);
    for (const m of this.motes) {
      const x = (((m.x + Math.sin(t * 0.3 + m.phase) * 6 - ox) % this.width) + this.width) % this.width;
      const y = m.y - oy + Math.sin(t * 0.5 + m.phase) * 3;
      if (x < 0 || x > 384 || y < this.wallH - oy || y > 216) continue;
      px(ctx, Math.round(x), Math.round(y), 1, 1, withAlpha(C.cyanBright, m.a));
    }
  }

  drawAbove(ctx, cam, t) {
    const ox = Math.round(cam.x);
    ctx.save();
    ctx.translate(-ox, 0);
    for (const c of this.def.overhead || []) {
      const sway = Math.round(Math.sin(t * 0.6 + c.x) * 1.5);
      px(ctx, c.x + sway, 0, 2, c.len, withAlpha(C.ink, 0.9));
      px(ctx, c.x + sway, 0, 1, c.len, withAlpha(C.steel, 0.5));
      px(ctx, c.x + sway - 2, c.len, 6, 2, C.ink);
    }
    ctx.restore();
  }
  nearestInteractable(x, y, radius = 26) {
    let best = null;
    let bestD = radius;
    for (const it of this.def.interactables || []) {
      const d = Math.hypot(x - it.x, y - it.y);
      if (d < bestD) {
        bestD = d;
        best = it;
      }
    }
    return best;
  }
}
