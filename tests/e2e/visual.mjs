// Visual review pass: capture key screens from the current build.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const CHROME = [
  process.env.CHROME_PATH,
  `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`,
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));

const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = new URL('./shots/', import.meta.url).pathname;
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
page.on('pageerror', (e) => console.log('ERR', e.message));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()); });
const wait = (ms) => page.waitForTimeout(ms);
const shot = async (n) => {
  await page.screenshot({ path: `${OUT}${n}.png` });
  console.log('·', n);
};
const tap = async (k) => {
  await page.keyboard.press(k);
  await wait(160);
};
const clear = async () => {
  for (let i = 0; i < 30; i++) {
    const s = await page.evaluate(() => {
      const sc = window.__SIGNAL07__.scene;
      return { d: !!sc?.dialogue?.open, disc: !!sc?.discovery, p: !!sc?.puzzle, mode: sc?.mode };
    });
    if (s.p) return;
    if (!s.d && !s.disc && s.mode === 'play') return;
    await tap('KeyE');
  }
};
const go = async (room, x, y) => {
  await page.evaluate(([r, xx, yy]) => window.__SIGNAL07__.debug.goRoom(r, xx, yy), [room, x, y]);
  await wait(600);
  await clear();
  await wait(500);
};

await page.goto(`${BASE}?qa`, { waitUntil: 'networkidle' });
await wait(900);
await shot('40-title');
await page.keyboard.press('Enter');
await wait(1200);
await clear();
await wait(800);
await shot('41-airlock');
await go('ops', 220, 140);
await shot('42-ops');
await go('signal_lab', 127, 116);
await shot('43-signal-lab');

// Open the pulse terminal directly.
await page.evaluate(() => window.__SIGNAL07__.debug.teleport(127, 116));
await wait(300);
await tap('KeyE');
await wait(300);
await clear();
await wait(500);
await shot('44-pulse');
await page.keyboard.press('KeyH');
await wait(250);
await page.keyboard.press('KeyH');
await wait(250);
await page.keyboard.press('KeyH');
await wait(350);
await shot('44b-pulse-hint');
await page.keyboard.press('Escape');
await wait(400);

// Skip ahead for the rhythm terminal view.
await page.evaluate(() => {
  const s = window.__SIGNAL07__.scene;
  s.puzzle = null;
  s.mode = 'play';
  window.__SIGNAL07__.debug.setFlag('pulse_restored');
  window.__SIGNAL07__.debug.setFlag('compare_restored');
  window.__SIGNAL07__.debug.addEvidence('E01');
  window.__SIGNAL07__.debug.addEvidence('E02');
});
await go('archive', 175, 142);
await shot('45-archive');
await page.evaluate(() => window.__SIGNAL07__.debug.teleport(175, 142));
await wait(300);
await tap('KeyE');
await wait(300);
await clear();
await wait(600);
await shot('46-rhythm');

// Close the terminal, then inspect the journal.
await page.keyboard.press('Escape');
await wait(400);
await page.evaluate(() => window.__SIGNAL07__.debug.addEvidence('E04'));
await tap('Tab');
await wait(500);
await shot('47-journal-map');
await tap('ArrowRight');
await wait(300);
await shot('48-journal-evidence');
await tap('Escape');
await wait(300);
await shot('49-after-journal');

await browser.close();
console.log('visual pass done');
