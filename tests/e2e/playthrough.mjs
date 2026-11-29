// Full playthrough: real input for dialogue, puzzles and the ending.
// Room travel between puzzle sites uses the QA-only teleport hook so this
// test focuses on content and progression; the smoke test covers real walking.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const CANDIDATES = [
  process.env.CHROME_PATH,
  `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`,
  `${process.env.HOME}/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome`,
  '/usr/bin/chromium',
].filter(Boolean);
const executablePath = CANDIDATES.find((p) => existsSync(p));
if (!executablePath) throw new Error('No Chromium found');

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = new URL('./shots/', import.meta.url).pathname;
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text());
});

const wait = (ms) => page.waitForTimeout(ms);
const shot = async (name) => {
  await page.screenshot({ path: `${OUT}${name}.png` });
  console.log('· shot', name);
};
const state = () =>
  page.evaluate(() => {
    const s = window.__SIGNAL07__?.scene;
    if (!s) return null;
    return {
      scene: s.constructor.name,
      room: s.room?.id ?? null,
      mode: s.mode,
      dialogue: !!s.dialogue?.open,
      discovery: !!s.discovery,
      puzzle: s.puzzle ? s.puzzle.constructor.name : null,
      ending: s.save?.ending ?? null,
      flags: s.save ? Object.keys(s.save.flags).filter((k) => s.save.flags[k]) : [],
      evidence: s.save?.evidence ?? [],
      saved: (() => {
        try {
          return JSON.parse(localStorage.getItem('signal07.save.v1') || 'null');
        } catch {
          return null;
        }
      })(),
    };
  });

const checks = [];
function check(name, cond, detail = '') {
  checks.push({ name, ok: !!cond, detail });
  console.log(cond ? 'PASS' : 'FAIL', name, detail);
}

async function press(key, times = 1, gap = 120) {
  for (let i = 0; i < times; i++) {
    await page.keyboard.press(key);
    await wait(gap);
  }
}

async function dismissDialogue(limit = 30) {
  for (let i = 0; i < limit; i++) {
    const s = await state();
    if (!s) return;
    if (!s.dialogue && !s.discovery) return;
    await page.keyboard.press('KeyE');
    await wait(150);
  }
}

async function goRoom(id, x, y) {
  await page.evaluate(([rid, rx, ry]) => window.__SIGNAL07__.debug.goRoom(rid, rx, ry), [id, x, y]);
  await wait(450);
  await dismissDialogue();
  await wait(250);
}

async function openPuzzle(x, y, expected) {
  let s = await state();
  if (s.puzzle === expected) return s;
  await page.evaluate(([rx, ry]) => window.__SIGNAL07__.debug.teleport(rx, ry), [x, y]);
  await wait(350);
  await press('KeyE');
  await wait(400);
  await dismissDialogue();
  await wait(600);
  return state();
}

async function solvePulse() {
  await press('Space');
  for (const target of [30, 74, 118]) {
    for (let i = 0; i < 70; i++) {
      const p = await page.evaluate(() => {
        const q = window.__SIGNAL07__?.scene?.puzzle;
        return q ? { gate: q.gate, locks: q.locks.length, solved: q.solved } : null;
      });
      if (!p || p.solved) break;
      if (Math.abs(p.gate - target) <= 3) {
        const before = p.locks;
        await press('KeyE');
        await wait(380);
        const after = await page.evaluate(() => window.__SIGNAL07__.scene?.puzzle?.locks.length ?? -1);
        if (after === before) continue;
        break;
      }
      const key = p.gate > target ? 'ArrowLeft' : 'ArrowRight';
      await page.keyboard.down(key);
      await wait(40);
      await page.keyboard.up(key);
      await wait(65);
    }
  }
}

async function solveCompare() {
  await press('Space', 2, 160);
  for (let i = 0; i < 140; i++) {
    const p = await page.evaluate(() => {
      const q = window.__SIGNAL07__?.scene?.puzzle;
      return q ? { corr: q.correlation(), solved: q.solved } : null;
    });
    if (!p || p.solved) break;
    if (p.corr > 0.93) {
      await press('KeyE');
      await wait(350);
      break;
    }
    await page.keyboard.down('ArrowLeft');
    await wait(30);
    await page.keyboard.up('ArrowLeft');
    await wait(60);
  }
}

async function solveRhythm() {
  await press('ArrowRight', 2, 180);
  await press('Space');
  await wait(250);
  await press('KeyE');
  await wait(400);
}

await page.goto(`${BASE}?qa`, { waitUntil: 'networkidle' });
await page.waitForFunction(
  () => window.__SIGNAL07__?.scene?.constructor?.name === 'TitleScene',
  null,
  { timeout: 20000 }
);
await wait(700);
await page.keyboard.press('Enter');
await page.waitForFunction(
  () => window.__SIGNAL07__?.scene?.constructor?.name === 'GameScene',
  null,
  { timeout: 20000 }
);
await dismissDialogue();
await page.waitForFunction(() => !!window.__SIGNAL07__?.scene?.save?.flags?.intro_done, null, {
  timeout: 20000,
});
let s = await state();
check('new game enters airlock', s?.room === 'airlock' && s?.flags?.includes('intro_done'), JSON.stringify(s?.flags));

await page.keyboard.down('KeyW');
try {
  await page.waitForFunction(() => window.__SIGNAL07__?.scene?.room?.id === 'ops', null, {
    timeout: 12000,
  });
} finally {
  await page.keyboard.up('KeyW');
}
await wait(800);
await dismissDialogue();
s = await state();
check('airlock -> ops (walking)', s?.room === 'ops', s?.room);
await shot('10-ops-entry');

await goRoom('signal_lab', 127, 116);
await shot('11-signal-lab');
let p = await openPuzzle(127, 116, 'PulsePuzzle');
check('pulse puzzle opens', p?.puzzle === 'PulsePuzzle', JSON.stringify({ puzzle: p?.puzzle, mode: p?.mode }));
await shot('12-pulse');
await press('KeyH', 3, 260);
const puzzleHintLevel = await page.evaluate(() => window.__SIGNAL07__?.scene?.puzzle?.hintStage ?? 0);
check('puzzle hints escalate', puzzleHintLevel === 3, String(puzzleHintLevel));
await shot('12b-puzzle-hint');
await solvePulse();
await wait(2100);
s = await state();
check('pulse solved', s?.flags?.includes('pulse_restored'), JSON.stringify(s?.flags));
check('E01 logged', s?.evidence?.includes('E01'), JSON.stringify(s?.evidence));
const firstResonance = await page.evaluate(() => !!window.__SIGNAL07__?.scene?.resonance);
check('first resonance plays', firstResonance === true);
const transmission = await page.evaluate(
  () => window.__SIGNAL07__?.scene?.resonance?.transmission?.status ?? ''
);
check('unknown transmission appears', transmission === 'UNEXPECTED RESPONSE', transmission);
await shot('12c-first-resonance');
await wait(3400);
await shot('13-pulse-discovery');
await dismissDialogue();
// ---- M2 ---------------------------------------------------------------
await goRoom('bio_lab', 216, 106);
await shot('14-bio-lab');
p = await openPuzzle(216, 106, 'ComparePuzzle');
check('compare puzzle opens', p?.puzzle === 'ComparePuzzle', JSON.stringify({ puzzle: p?.puzzle, mode: p?.mode }));
await shot('15-compare');
await solveCompare();
await wait(2100);
s = await state();
check('compare solved', s?.flags?.includes('compare_restored'), JSON.stringify(s?.flags));
check('E02 logged', s?.evidence?.includes('E02'), JSON.stringify(s?.evidence));
await wait(3400);
await shot('16-compare-discovery');
await dismissDialogue();

// ---- M3 ---------------------------------------------------------------
await goRoom('archive', 175, 142);
await shot('17-archive');
p = await openPuzzle(175, 142, 'RhythmPuzzle');
check('rhythm puzzle opens', p?.puzzle === 'RhythmPuzzle', JSON.stringify({ puzzle: p?.puzzle, mode: p?.mode }));
await shot('18-rhythm');
await solveRhythm();
await wait(2100);
s = await state();
check('rhythm solved', s?.flags?.includes('rhythm_restored'), JSON.stringify(s?.flags));
check('E03 logged', s?.evidence?.includes('E03'), JSON.stringify(s?.evidence));
await wait(3400);
await shot('19-rhythm-discovery');
await dismissDialogue();

await page.keyboard.press('Tab');
await wait(300);
await press('ArrowRight', 2, 180);
const signalMemory = await page.evaluate(() => {
  const scene = window.__SIGNAL07__?.scene;
  const flags = scene?.save?.flags || {};
  return {
    tab: scene?.journal?.tab ?? -1,
    traces: ['pulse_restored', 'compare_restored', 'rhythm_restored'].filter((f) => flags[f]).length,
  };
});
check('signal memory holds three traces', signalMemory.tab === 2 && signalMemory.traces === 3, JSON.stringify(signalMemory));
await shot('19b-signal-memory');
await page.keyboard.press('Tab');
await wait(300);

// ---- Finale -----------------------------------------------------------
await goRoom('reactor', 330, 110);
await shot('20-reactor');
await press('KeyE');
await wait(500);
await press('KeyE', 5, 420);
await wait(2600);
s = await state();
check('ending scene reached', s?.scene === 'EndingScene', s?.scene);
await shot('21-ending-choice');
await press('Enter');
await wait(1900);
s = await state();
check('ending saved', s?.saved?.ending === 'restore', JSON.stringify({ ending: s?.saved?.ending, mission: s?.saved?.mission }));
check('E07 logged', s?.saved?.evidence?.includes('E07'), JSON.stringify(s?.saved?.evidence));
await shot('22-ending-outcome');
await press('KeyE');
await wait(1400);
await shot('23-credits');
await press('KeyE');
await wait(1200);
await shot('24-credits-end');

// ---- Continue ---------------------------------------------------------
await page.goto(`${BASE}?qa`, { waitUntil: 'networkidle' });
await wait(1100);
const menu = await page.evaluate(() =>
  (window.__SIGNAL07__?.scene?.menu?.items || []).map((i) => ({ label: i.label, disabled: i.disabled }))
);
console.log('title menu', JSON.stringify(menu));
await page.keyboard.press('Enter');
await wait(2200);
s = await state();
check('continue restores save', s?.scene === 'GameScene' && s?.flags?.includes('rhythm_restored'), JSON.stringify(s?.flags));

const failed = checks.filter((c) => !c.ok);
if (errors.length) console.error('CONSOLE ERRORS:\n' + errors.slice(0, 8).join('\n'));
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
await browser.close();
if (failed.length || errors.length) process.exit(1);
console.log('playthrough ok');
