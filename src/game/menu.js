// Keyboard + mouse list menu used by every screen. Disabled entries are
// skipped by keyboard navigation and can never fire by mouse.
import { font } from '../art/font.js';
import { C } from '../art/palette.js';
import { dashedHLine } from '../art/pixel.js';

export class Menu {
  constructor(items, opts = {}) {
    this.items = items;
    this.selected = Math.max(0, opts.initial ?? items.findIndex((it) => !it.disabled));
    this.rects = [];
    this.onMove = opts.onMove || (() => {});
    if (this.items[this.selected]?.disabled) {
      const next = this.items.findIndex((it) => !it.disabled);
      if (next >= 0) this.selected = next;
    }
  }

  _move(dir, audio) {
    const n = this.items.length;
    let idx = this.selected;
    for (let i = 0; i < n; i++) {
      idx = (idx + dir + n) % n;
      if (!this.items[idx].disabled) {
        this.selected = idx;
        audio?.sfx('ui_move');
        this.onMove(idx);
        return;
      }
    }
  }

  update(input, audio) {
    if (input.wasPressed('up')) this._move(-1, audio);
    if (input.wasPressed('down')) this._move(1, audio);

    if (this.rects.length) {
      const { x, y } = input.pointer;
      let hovered = -1;
      for (let i = 0; i < this.rects.length; i++) {
        const r = this.rects[i];
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) hovered = i;
      }
      if (hovered >= 0 && hovered !== this.selected && !this.items[hovered].disabled) {
        this.selected = hovered;
        audio?.sfx('ui_move');
        this.onMove(hovered);
      }
      if (hovered >= 0 && input.pointer.clicked) {
        const item = this.items[hovered];
        if (item.disabled) {
          audio?.sfx('deny');
        } else {
          audio?.sfx('ui_confirm');
          item.action?.();
        }
        return;
      }
    }

    if (input.wasPressed('confirm') || input.wasPressed('advance')) {
      const item = this.items[this.selected];
      if (!item || item.disabled) {
        audio?.sfx('deny');
        return;
      }
      audio?.sfx('ui_confirm');
      item.action?.();
    }
  }

  draw(ctx, x, y, opts = {}) {
    const {
      itemHeight = 13,
      align = 'left',
      width = 140,
      color = C.mist,
      selectedColor = C.amberLite,
      disabledColor = C.slate2,
      descColor = C.steelLite,
      scale = 1,
      showMarker = true,
      marker = '▶',
    } = opts;
    this.rects = [];
    const totalH = this.items.length * itemHeight;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i];
      const active = i === this.selected;
      const iy = y + i * itemHeight;
      const label = item.label || '';
      const w = font.measure(label, scale) + 20;
      const rx = align === 'center' ? Math.round(x - w / 2) : x - 4;
      this.rects.push({ x: rx, y: iy - 2, w, h: itemHeight - 1 });
      const color2 = item.disabled ? disabledColor : active ? selectedColor : color;
      if (active && showMarker) {
        font.draw(ctx, marker, rx + 2, iy + 1, { color: C.amber, scale });
        font.draw(ctx, marker, rx + 2, iy + 1, { color: C.amber, scale, alpha: 0.35 });
      }
      const tx = align === 'center' ? x : x + 10;
      font.draw(ctx, label, tx, iy, {
        color: color2,
        scale,
        align: align === 'center' ? 'center' : 'left',
        shadow: active ? C.ink : null,
      });
      if (active && !item.disabled) {
        const lw = Math.min(width, font.measure(label, scale) + 8);
        const lx = align === 'center' ? x - lw / 2 : x + 8;
        dashedHLine(ctx, lx, iy + 10, lw, C.amberDark, 2, 2);
      }
      if (item.hint) {
        font.draw(ctx, item.hint, x + width + 6, iy + 1, {
          color: active ? descColor : C.slate2,
          scale,
          align: align === 'center' ? 'left' : 'left',
        });
      }
    }
    return totalH;
  }
}
