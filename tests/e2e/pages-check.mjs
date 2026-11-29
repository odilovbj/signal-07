// Verifies the game runs correctly when served from a repo subpath, matching
// GitHub Pages project URLs (e.g. https://user.github.io/signal-07/).
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync } from 'node:fs';

const CHROME = [
  process.env.CHROME_PATH,
  `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`,
  '/usr/bin/chromium',
].find((p) => p && existsSync(p));
const BASE = process.env.BASE_URL || 'http://localhost:8081/signal-07/';
mkdirSync(new URL('./shots/', import.meta.url), { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
const wait = (ms) => page.waitForTimeout(ms);

await page.goto(`${BASE}?qa`, { waitUntil: 'networkidle' });
await wait(1000);
const title = await page.evaluate(() => window.__SIGNAL07__?.scene?.constructor?.name);
console.log('title scene:', title);
await page.screenshot({ path: new URL('./shots/pages-title.png', import.meta.url).pathname });

await page.keyboard.press('Enter');
await wait(1400);
for (let i = 0; i < 24; i++) {
  const s = await page.evaluate(() => {
    const sc = window.__SIGNAL07__?.scene;
    return { d: !!sc?.dialogue?.open, disc: !!sc?.discovery, mode: sc?.mode, room: sc?.room?.id };
  });
  if (!s.d && !s.disc && s.mode === 'play') break;
  await page.keyboard.press('KeyE');
  await wait(160);
}
const state = await page.evaluate(() => {
  const sc = window.__SIGNAL07__?.scene;
  return { scene: sc?.constructor?.name, room: sc?.room?.id, x: sc?.player?.x, y: sc?.player?.y };
});
console.log('game state:', JSON.stringify(state));
await page.screenshot({ path: new URL('./shots/pages-game.png', import.meta.url).pathname });

const ok = title === 'TitleScene' && state.scene === 'GameScene' && !errors.length;
console.log(ok ? 'PAGES SUBPATH OK' : `PAGES SUBPATH FAILED: ${errors.join(' | ')}`);
await browser.close();
if (!ok) process.exit(1);
