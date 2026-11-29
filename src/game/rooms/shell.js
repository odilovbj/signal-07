// Deck shell generator: walls around the edge, a walkable floor, then char
// patches for grates, cable runs and hazard strips.

export function shell(cols, rows, opts = {}) {
  const wallRows = opts.wallRows ?? 3;
  const map = [];
  for (let y = 0; y < rows; y++) {
    let row = '';
    for (let x = 0; x < cols; x++) {
      if (y < wallRows) row += '#';
      else if (y === rows - 1) {
        const south = opts.southGap;
        row += south && x >= south[0] && x <= south[1] ? '.' : '#';
      } else if (x === 0 || x === cols - 1) row += '#';
      else row += '.';
    }
    map.push(row.split(''));
  }
  for (const p of opts.patches || []) {
    for (let y = p.y; y < p.y + p.h; y++) {
      for (let x = p.x; x < p.x + p.w; x++) {
        if (map[y] && map[y][x] && map[y][x] !== '#') map[y][x] = p.ch;
      }
    }
  }
  return map.map((r) => r.join(''));
}

export const TILE = 16;
