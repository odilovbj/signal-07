// Bitmap text renderer. Glyphs are baked once per (character, colour) into
// tiny offscreen canvases, then blitted with nearest-neighbour scaling so text
// stays crisp at every display size.
import { GLYPHS } from './font-data.js';
import { C } from './palette.js';

const GLYPH_W = 5;
const GLYPH_H = 8;

export class PixelFont {
  constructor() {
    this.cache = new Map();
    this.glyphHeight = GLYPH_H;
    this.missing = '?';
  }

  _glyph(char, color) {
    const key = `${color}|${char}`;
    const hit = this.cache.get(key);
    if (hit) return hit;
    const data = GLYPHS[char] || GLYPHS[this.missing] || GLYPHS['?'];
    const canvas = document.createElement('canvas');
    canvas.width = GLYPH_W;
    canvas.height = GLYPH_H;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = color;
    const rows = data.split('/');
    for (let y = 0; y < GLYPH_H; y++) {
      const row = rows[y] || '.....';
      for (let x = 0; x < GLYPH_W; x++) {
        if (row[x] === '#') ctx.fillRect(x, y, 1, 1);
      }
    }
    this.cache.set(key, canvas);
    return canvas;
  }

  measure(text, scale = 1, spacing = 1) {
    if (!text) return 0;
    return text.length * GLYPH_W * scale + Math.max(0, text.length - 1) * spacing * scale;
  }

  draw(ctx, text, x, y, opts = {}) {
    if (!text) return 0;
    const {
      color = C.bone,
      scale = 1,
      align = 'left',
      shadow = null,
      shadowOffset = 1,
      spacing = 1,
      alpha = 1,
      maxWidth = 0,
    } = opts;
    let str = String(text);
    if (maxWidth > 0) {
      const maxChars = Math.max(1, Math.floor((maxWidth + spacing * scale) / ((GLYPH_W + spacing) * scale)));
      if (str.length > maxChars) str = str.slice(0, maxChars);
    }
    const width = this.measure(str, scale, spacing);
    let cursor = Math.round(x);
    if (align === 'center') cursor = Math.round(x - width / 2);
    else if (align === 'right') cursor = Math.round(x - width);

    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = prevAlpha * alpha;
    const paint = (px, py, fill) => {
      for (let i = 0; i < str.length; i++) {
        const ch = str[i];
        const cx = px + i * (GLYPH_W + spacing) * scale;
        if (ch === ' ') continue;
        const glyph = this._glyph(ch, fill);
        ctx.drawImage(glyph, cx, py, GLYPH_W * scale, GLYPH_H * scale);
      }
    };
    if (shadow) paint(cursor + shadowOffset * scale, y + shadowOffset * scale, shadow);
    paint(cursor, y, color);
    ctx.globalAlpha = prevAlpha;
    return width;
  }

  wrap(text, maxWidth, scale = 1, spacing = 1) {
    const lines = [];
    const paragraphs = String(text).split('\n');
    for (const para of paragraphs) {
      if (para === '') {
        lines.push('');
        continue;
      }
      const words = para.split(' ');
      let line = '';
      const fits = (candidate) => this.measure(candidate, scale, spacing) <= maxWidth;
      for (let wi = 0; wi < words.length; wi++) {
        const word = words[wi];
        const candidate = line ? `${line} ${word}` : word;
        if (fits(candidate)) {
          line = candidate;
          continue;
        }
        if (line) {
          lines.push(line);
          line = '';
        }
        if (fits(word)) {
          line = word;
          continue;
        }
        // Break very long words (e.g. reference IDs) by character.
        let piece = '';
        for (const ch of word) {
          if (fits(piece + ch)) piece += ch;
          else {
            if (piece) lines.push(piece);
            piece = ch;
          }
        }
        line = piece;
      }
      if (line || paragraphs.length === 1) lines.push(line);
      else if (line) lines.push(line);
    }
    return lines;
  }

  drawWrapped(ctx, text, x, y, maxWidth, opts = {}) {
    const { scale = 1, spacing = 1, lineHeight = GLYPH_H * scale + 2 * scale } = opts;
    const lines = this.wrap(text, maxWidth, scale, spacing);
    const maxLines = opts.maxLines || lines.length;
    for (let i = 0; i < Math.min(lines.length, maxLines); i++) {
      let line = lines[i];
      if (i === maxLines - 1 && lines.length > maxLines) line = line.replace(/\s+\S*$/, '') + '…';
      this.draw(ctx, line, x, y + i * lineHeight, opts);
    }
    return Math.min(lines.length, maxLines) * lineHeight;
  }
}

export const font = new PixelFont();
