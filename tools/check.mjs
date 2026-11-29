// Static project check: syntax, local imports, font glyph shape, room geometry.
// Run with `npm run check`.
import { readFile, readdir, stat } from 'node:fs/promises';
import { join, resolve, dirname, extname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));
const errors = [];
const notes = [];

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

const files = await walk(join(ROOT, 'src'));
const jsFiles = files.filter((f) => extname(f) === '.js');

for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) {
    errors.push(`syntax: ${file.replace(ROOT + '/', '')}\n${result.stderr.split('\n').slice(0, 3).join('\n')}`);
    continue;
  }
  const src = await readFile(file, 'utf8');
  const importRe = /from\s+['"](\.[^'"]+)['"]/g;
  let m;
  while ((m = importRe.exec(src))) {
    const target = resolve(dirname(file), m[1]);
    const ok = await stat(target).then(() => true).catch(() => false);
    if (!ok) errors.push(`missing import: ${file.replace(ROOT + '/', '')} -> ${m[1]}`);
  }
  if (/TODO|FIXME|PLACEHOLDER/.test(src)) notes.push(`marker in ${file.replace(ROOT + '/', '')}`);
}

// Font integrity: every glyph must be 8 rows of 5 cells.
const { GLYPHS } = await import('../src/art/font-data.js');
for (const [ch, raw] of Object.entries(GLYPHS)) {
  const rows = raw.split('/');
  if (rows.length !== 8 || rows.some((r) => r.length !== 5 || /[^.# ]/.test(r))) {
    errors.push(`font glyph malformed: ${JSON.stringify(ch)}`);
  }
}
if (Object.keys(GLYPHS).length < 90) errors.push('font glyph count unexpectedly low');

// Room integrity (pure data + parser, no DOM drawing).
const { Room } = await import('../src/game/room.js');
const { ROOM_DEFS, ROOM_ORDER } = await import('../src/game/rooms/index.js');
const seen = new Set();
for (const id of ROOM_ORDER) {
  const def = ROOM_DEFS[id];
  if (!def) {
    errors.push(`room registry missing ${id}`);
    continue;
  }
  if (def.map.some((row) => row.length !== def.cols)) errors.push(`room ${id}: ragged map`);
  const room = new Room(def);
  if (room.doors.length === 0) errors.push(`room ${id}: no doors`);
  for (const door of room.doors) {
    if (!ROOM_DEFS[door.to]) errors.push(`room ${id}: door to unknown ${door.to}`);
    if (door.spawn) {
      const target = ROOM_DEFS[door.to];
      if (door.spawn.x < 16 || door.spawn.x > target.cols * 16 - 16) {
        errors.push(`room ${id}: door spawn x out of bounds for ${door.to}`);
      }
      if (door.spawn.y < 48 || door.spawn.y > target.rows * 16 - 8) {
        errors.push(`room ${id}: door spawn y out of bounds for ${door.to}`);
      }
    }
    seen.add(door.to);
  }
  for (const it of def.interactables || []) {
    if (it.x < 0 || it.x > room.width || it.y < 0 || it.y > room.height) {
      errors.push(`room ${id}: interactable ${it.id} outside room`);
    }
  }
  for (const p of room.props) {
    if (p.x < 0 || p.y < room.wallH || p.y > room.height) errors.push(`room ${id}: prop ${p.id || p.type} outside room`);
  }
}
for (const id of ROOM_ORDER) {
  if (id !== 'airlock' && !seen.has(id) && !ROOM_DEFS[id]?.network) errors.push(`room ${id} is unreachable`);
}

// Required project files.
for (const required of ['index.html', 'server.mjs', 'LICENSE', 'README.md', 'docs/ASSET-LICENSES.md']) {
  const ok = await stat(join(ROOT, required)).then(() => true).catch(() => false);
  if (!ok) errors.push(`missing project file: ${required}`);
}

if (notes.length) console.log('notes:\n' + notes.map((n) => '  - ' + n).join('\n'));
if (errors.length) {
  console.error(`CHECK FAILED (${errors.length})\n` + errors.map((e) => '  ✗ ' + e).join('\n'));
  process.exit(1);
}
console.log(`check ok — ${jsFiles.length} scripts, ${Object.keys(GLYPHS).length} glyphs, ${ROOM_ORDER.length} rooms`);
