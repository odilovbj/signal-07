// Lumen Network end-to-end: travel, collect a remote record, accept a repeatable
// investigation, complete its survey, earn research rewards, and persist it.
import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';

const CANDIDATES = [
  process.env.CHROME_PATH,
  `${process.env.HOME}/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome`,
  '/usr/bin/chromium',
].filter(Boolean);
const executablePath = CANDIDATES.find((p) => existsSync(p));
const BASE = process.env.BASE_URL || 'http://localhost:4173/';
const OUT = new URL('./shots/', import.meta.url).pathname;
await mkdir(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
const page = await browser.newPage({ viewport: { width: 1152, height: 648 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
const wait = (ms) => page.waitForTimeout(ms);
const checks = [];
const check = (name, cond, detail = '') => {
  checks.push({ name, cond: !!cond, detail });
  console.log(cond ? 'PASS' : 'FAIL', name, detail);
};
const dismiss = async (limit = 8) => {
  for (let i = 0; i < limit; i++) {
    const open = await page.evaluate(() => !!window.__SIGNAL07__?.scene?.dialogue?.open);
    if (!open) return;
    await page.keyboard.press('KeyE');
    await wait(160);
  }
};

const now = Date.now();
const save = {
  version: 1,
  createdAt: now - 600000,
  updatedAt: now,
  playtime: 122,
  player: { room: 'ops', x: 240, y: 160, facing: 'down' },
  mission: 'm3',
  flags: {
    visited_airlock: true,
    visited_ops: true,
    intro_done: true,
    ops_arrived: true,
    pulse_restored: true,
    compare_restored: true,
    m1_entered: true,
    m1_warmed: true,
    m2_entered: true,
    m2_warmed: true,
  },
  puzzles: {},
  evidence: ['E01', 'E02'],
  discovered: [],
  notes: [],
  ending: null,
  counter: { hints: 0, scans: 0, reads: 0 },
  research: { xp: 120, credits: 3 },
  contracts: { seed: 12345, active: null, done: [] },
  upgrades: [],
  achievements: ['first_contact'],
  transmissions: [],
};

await page.goto(`${BASE}?qa`, { waitUntil: 'networkidle' });
await page.evaluate((data) => localStorage.setItem('signal07.save.v1', JSON.stringify(data)), save);
await page.reload({ waitUntil: 'networkidle' });
await wait(900);
await page.keyboard.press('Enter');
await wait(1400);
await page.waitForFunction(
  () => window.__SIGNAL07__?.scene?.constructor?.name === 'GameScene',
  null,
  { timeout: 12000 }
);
await wait(300);
await dismiss();
await page.keyboard.press('Tab');
await wait(300);
for (let i = 0; i < 3; i++) {
  await page.keyboard.press('ArrowRight');
  await wait(80);
}
const net = await page.evaluate(() => {
  const j = window.__SIGNAL07__?.scene?.journal;
  return { tab: j?.tab, sel: j?.sel };
});
check('network tab opens', net.tab === 3, JSON.stringify(net));
await page.keyboard.press('Space');
await wait(250);
const scanner = await page.evaluate(() => {
  const s = window.__SIGNAL07__?.scene;
  return { owned: s?.save?.upgrades?.includes('scanner'), credits: s?.save?.research?.credits };
});
check('scanner upgrade purchases and deducts credits', scanner.owned === true && scanner.credits === 0, JSON.stringify(scanner));
await page.screenshot({ path: `${OUT}50-network.png` });

for (let i = 0; i < 8; i++) {
  const id = await page.evaluate(() => window.__SIGNAL07__?.scene?.journal?.networkSelection?.()?.id || null);
  if (id === 'biosphere') break;
  await page.keyboard.press('ArrowDown');
  await wait(60);
}
await page.keyboard.press('KeyE');
await wait(1400);
const room = await page.evaluate(() => window.__SIGNAL07__?.scene?.room?.id);
check('travel reaches the Biosphere', room === 'biosphere', String(room));
await page.screenshot({ path: `${OUT}51-biosphere.png` });

await dismiss();
await page.evaluate(() => window.__SIGNAL07__.debug.teleport(335, 102));
await wait(250);
await page.keyboard.press('KeyE');
await wait(500);
await dismiss();
const evidence = await page.evaluate(() => window.__SIGNAL07__?.scene?.save?.evidence || []);
check('remote record collected', evidence.includes('E08'), JSON.stringify(evidence));
await page.screenshot({ path: `${OUT}52-biosphere-record.png` });

await page.keyboard.press('Tab');
await wait(250);
for (let i = 0; i < 3; i++) {
  await page.keyboard.press('ArrowRight');
  await wait(70);
}
for (let i = 0; i < 8; i++) {
  const id = await page.evaluate(() => window.__SIGNAL07__?.scene?.journal?.networkSelection?.()?.id || null);
  if (id === 'observatory') break;
  await page.keyboard.press('ArrowDown');
  await wait(60);
}
await page.keyboard.press('KeyE');
await wait(1400);
const obsRoom = await page.evaluate(() => window.__SIGNAL07__?.scene?.room?.id);
check('travel reaches the Observatory', obsRoom === 'observatory', String(obsRoom));
await dismiss();
await page.evaluate(() => window.__SIGNAL07__.debug.teleport(302, 94));
await wait(250);
await page.keyboard.press('KeyE');
await wait(500);
await dismiss();
const evidence2 = await page.evaluate(() => window.__SIGNAL07__?.scene?.save?.evidence || []);
check('observatory record collected', evidence2.includes('E09'), JSON.stringify(evidence2));
await page.screenshot({ path: `${OUT}52b-observatory.png` });

await page.keyboard.press('Tab');
await wait(250);
for (let i = 0; i < 4; i++) {
  await page.keyboard.press('ArrowRight');
  await wait(80);
}
const jobs = await page.evaluate(() => {
  const j = window.__SIGNAL07__?.scene?.journal;
  return { tab: j?.tab, offers: j?.jobOffers?.().length ?? 0 };
});
check('investigation board opens', jobs.tab === 4 && jobs.offers === 3, JSON.stringify(jobs));
await page.screenshot({ path: `${OUT}53-jobs.png` });
await page.keyboard.press('KeyE');
await wait(500);
await dismiss();
const active = await page.evaluate(() => window.__SIGNAL07__?.scene?.activeContract || null);
check('investigation accepted', !!active, active ? `${active.title} @ ${active.room}` : 'none');

if (active) {
  await page.evaluate((target) => window.__SIGNAL07__.debug.goRoom(target, 120, 120), active.room);
  await wait(700);
  await dismiss();
  const survey = await page.evaluate(() => window.__SIGNAL07__?.scene?._contractSurveyPoint?.() || null);
  if (survey) await page.evaluate((p) => window.__SIGNAL07__.debug.teleport(p.x, p.y), survey);
  await wait(300);
  await page.keyboard.press('KeyE');
  await wait(500);
  const puzzle = await page.evaluate(() => window.__SIGNAL07__?.scene?.puzzle?.constructor?.name || null);
  const surveyFiltered = await page.evaluate(() => !!window.__SIGNAL07__?.scene?.puzzle?.filter);
  check('survey terminal opens', puzzle === 'PulsePuzzle', String(puzzle));
  check('scanner starts the survey filtered', surveyFiltered === true, String(surveyFiltered));
  await page.screenshot({ path: `${OUT}54-survey.png` });
  if (puzzle === 'PulsePuzzle') {
    await page.evaluate(() => window.__SIGNAL07__.scene.puzzle.finish());
    await wait(2300);
  }
  const result = await page.evaluate(() => {
    const s = window.__SIGNAL07__?.scene;
    return {
      active: !!s?.activeContract,
      done: s?.save?.contracts?.done?.length || 0,
      tx: s?.save?.transmissions?.length || 0,
      xp: s?.save?.research?.xp || 0,
      credits: s?.save?.research?.credits || 0,
    };
  });
  check('survey completes and rewards once', !result.active && result.done === 1 && result.tx === 1, JSON.stringify(result));
  check('research rewards persist', result.xp > 120 && result.credits > 0, JSON.stringify(result));
  await page.screenshot({ path: `${OUT}55-survey-complete.png` });
}

await page.reload({ waitUntil: 'networkidle' });
await wait(800);
await page.keyboard.press('Enter');
await wait(1200);
const saved = await page.evaluate(() => {
  const s = window.__SIGNAL07__?.scene;
  return {
    done: s?.save?.contracts?.done?.length || 0,
    room: s?.room?.id,
    xp: s?.save?.research?.xp || 0,
  };
});
check('contract persists after refresh', saved.done === 1 && saved.xp > 120, JSON.stringify(saved));

if (errors.length) console.error('CONSOLE ERRORS:\n' + errors.slice(0, 6).join('\n'));
const failed = checks.filter((c) => !c.cond);
console.log(`\n${checks.length - failed.length}/${checks.length} network checks passed`);
await browser.close();
if (failed.length || errors.length) process.exit(1);
console.log('network ok');
