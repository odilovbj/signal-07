// Headless smoke test: boots the game, walks the opening, captures screenshots
// and fails on console errors. Run with `npm run test:e2e`.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const CANDIDATES = [
  process.env.CHROME_PATH,
  `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`,
  `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux/chrome`,
  `${process.env.HOME}/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome`,
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
].filter(Boolean);

const executablePath = CANDIDATES.find((p) => existsSync(p));
if (!executablePath) {
  console.error('No Chromium found. Set CHROME_PATH.');
  process.exit(1);
}

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = new URL('./shots/', import.meta.url).pathname;
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
const errors = [];
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(`console: ${msg.text()}`);
});
page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`));

const shot = async (name) => {
  await page.screenshot({ path: `${OUT}${name}.png` });
  console.log('shot', name);
};
const wait = (ms) => page.waitForTimeout(ms);
const press = async (key, times = 1, gap = 130) => {
  for (let i = 0; i < times; i++) {
    await page.keyboard.press(key);
    await wait(gap);
  }
};
const state = () => page.evaluate(() => {
  const s = window.__SIGNAL07__?.scene;
  if (!s) return null;
  return {
    scene: s.constructor.name,
    room: s.room?.id,
    x: Math.round(s.player?.x ?? 0),
    y: Math.round(s.player?.y ?? 0),
    mode: s.mode,
    mission: s.mission?.id ?? null,
    dialogue: !!s.dialogue?.open,
    discovery: !!s.discovery,
    puzzle: s.puzzle ? s.puzzle.constructor.name : null,
    flags: s.save ? Object.keys(s.save.flags).filter((k) => s.save.flags[k]) : [],
  };
});

async function clearOverlays(limit = 40) {
  for (let i = 0; i < limit; i++) {
    const s = await state();
    if (!s) return null;
    if (s.mode === 'play' && !s.dialogue && !s.discovery && !s.puzzle) return s;
    await page.keyboard.press('KeyE');
    await wait(150);
  }
  return state();
}

async function walk(key, ms) {
  await page.keyboard.down(key);
  await wait(ms);
  await page.keyboard.up(key);
  await wait(250);
}

await page.goto(`${BASE}?qa`, { waitUntil: 'networkidle' });
await wait(1200);
await shot('01-title');

await press('Enter');
await wait(1500);
await shot('02-briefing');
await clearOverlays();
await wait(400);
await shot('03-airlock');
console.log('airlock', await state());

await walk('KeyW', 2400);
await clearOverlays();
await wait(500);
await shot('04-ops');
console.log('ops', await state());

// Drop to the west corridor line, then west to the signal lab.
await walk('KeyS', 700);
await walk('KeyA', 4200);
await wait(900);
await shot('05-signal-lab');
const lab = await state();
console.log('signal lab', lab);
if (lab?.room !== 'signal_lab') errors.push('never entered the signal lab');

if (errors.length) {
  console.error('ERRORS:\n' + errors.join('\n'));
  await browser.close();
  process.exit(1);
}
console.log('smoke ok');
await browser.close();
