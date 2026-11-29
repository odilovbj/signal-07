// UI flows: title menus, settings, pause, journal, hints, screen scaling.
import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';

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
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push('console: ' + m.text());
});
const wait = (ms) => page.waitForTimeout(ms);
const press = async (key, times = 1, gap = 140) => {
  for (let i = 0; i < times; i++) {
    await page.keyboard.press(key);
    await wait(gap);
  }
};
const shot = async (n) => {
  await page.screenshot({ path: `${OUT}${n}.png` });
  console.log('· shot', n);
};
const checks = [];
const check = (n, c, d = '') => {
  checks.push({ n, c: !!c, d });
  console.log(c ? 'PASS' : 'FAIL', n, d);
};

await page.goto(`${BASE}?qa`, { waitUntil: 'networkidle' });
await wait(1000);
const titleScene = await page.evaluate(() => window.__SIGNAL07__?.scene?.constructor?.name);
check('title scene boots', titleScene === 'TitleScene', titleScene);
await shot('30-title');

const gotoMenu = async (label) => {
  const info = await page.evaluate(() => {
    const menu = window.__SIGNAL07__?.scene?.menu;
    if (!menu) return null;
    return {
      selected: menu.selected,
      items: menu.items.map((i) => ({ label: i.label, disabled: !!i.disabled })),
    };
  });
  if (!info) return false;
  const target = info.items.findIndex((i) => i.label === label);
  if (target < 0) return false;
  let steps = 0;
  let idx = info.selected;
  for (let guard = 0; guard < 20; guard++) {
    idx = (idx + 1) % info.items.length;
    if (!info.items[idx].disabled) steps += 1;
    if (idx === target) break;
  }
  for (let i = 0; i < steps; i++) await press('ArrowDown');
  await wait(200);
  await press('Enter');
  return true;
};

// Transmission Mode from the title.
await page.keyboard.press('KeyT');
await wait(900);
let presentation = await page.evaluate(() => {
  const s = window.__SIGNAL07__?.scene;
  return { scene: s?.constructor?.name, index: s?.index ?? -1 };
});
check('transmission mode opens', presentation.scene === 'TransmissionScene', presentation.scene);
await shot('30a-transmission');
await page.keyboard.press('ArrowRight');
await wait(250);
await page.keyboard.press('KeyN');
await wait(200);
presentation = await page.evaluate(() => {
  const s = window.__SIGNAL07__?.scene;
  return { index: s?.index ?? -1, notes: !!s?.notes };
});
check('transmission scenes and presenter notes work', presentation.index === 1 && presentation.notes === true, JSON.stringify(presentation));
await page.keyboard.press('KeyN');
await page.keyboard.press('ArrowRight');
await wait(150);
await page.keyboard.press('ArrowRight');
await wait(150);
presentation = await page.evaluate(() => window.__SIGNAL07__?.scene?.index ?? -1);
check('gameplay presentation scene reached', presentation === 3, String(presentation));
await page.keyboard.press('KeyE');
await wait(600);
const demo = await page.evaluate(() => {
  const s = window.__SIGNAL07__?.scene;
  return { scene: s?.constructor?.name, demo: s?.demo?.constructor?.name || null };
});
check('live signal demo opens', demo.demo === 'PulsePuzzle', JSON.stringify(demo));
await shot('30a-transmission-demo');
await page.keyboard.press('Escape');
await wait(250);
presentation = await page.evaluate(() => {
  const s = window.__SIGNAL07__?.scene;
  return { index: s?.index ?? -1, demo: !!s?.demo };
});
check('demo exits back to presentation', presentation.index === 3 && presentation.demo === false, JSON.stringify(presentation));
for (let i = 0; i < 2; i++) {
  await page.keyboard.press('ArrowRight');
  await wait(120);
}
presentation = await page.evaluate(() => window.__SIGNAL07__?.scene?.index ?? -1);
check('all six transmission scenes are reachable', presentation === 5, String(presentation));
await shot('30a-transmission-final');
await page.keyboard.press('Escape');
await wait(800);
presentation = await page.evaluate(() => window.__SIGNAL07__?.scene?.constructor?.name);
check('transmission mode returns to title', presentation === 'TitleScene', presentation);

// Network overview from the title.
await gotoMenu('LUMEN NETWORK');
await wait(700);
let previewScene = await page.evaluate(() => window.__SIGNAL07__?.scene?.constructor?.name);
check('network preview opens from title', previewScene === 'NetworkScene', previewScene);
await shot('30b-network-preview');
await page.keyboard.press('Escape');
await wait(800);
previewScene = await page.evaluate(() => window.__SIGNAL07__?.scene?.constructor?.name);
check('network preview returns to title', previewScene === 'TitleScene', previewScene);

// Settings from the title.
await gotoMenu('SETTINGS');
await wait(700);
let scene = await page.evaluate(() => window.__SIGNAL07__?.scene?.constructor?.name);
check('settings opens from title', scene === 'SettingsScene', scene);
await shot('31-settings');
await press('ArrowDown'); // music row
await press('ArrowLeft', 2);
const music = await page.evaluate(() => window.__SIGNAL07__?.app?.settings?.music);
check('music slider adjusts', music < 0.62, String(music));
const persisted = await page.evaluate(() => JSON.parse(localStorage.getItem('signal07.settings.v1') || '{}'));
check('settings persist', typeof persisted.music === 'number', JSON.stringify(persisted));
// Move down to reduced motion and toggle it.
await press('ArrowDown', 3);
await press('Enter');
const reduced = await page.evaluate(() => window.__SIGNAL07__?.app?.settings?.reducedMotion);
check('reduced motion toggles', typeof reduced === 'boolean', String(reduced));
await press('Escape');
await wait(700);
scene = await page.evaluate(() => window.__SIGNAL07__?.scene?.constructor?.name);
check('back to title', scene === 'TitleScene', scene);

// Controls page.
await gotoMenu('CONTROLS');
await wait(700);
scene = await page.evaluate(() => window.__SIGNAL07__?.scene?.constructor?.name);
check('controls page opens', scene === 'InfoScene', scene);
await shot('32-controls');
await press('Escape');
await wait(600);
await page.waitForFunction(
  () => window.__SIGNAL07__?.scene?.constructor?.name === 'TitleScene',
  null,
  { timeout: 8000 }
);

// Start a new game.
await gotoMenu('NEW INVESTIGATION');
await wait(1300);
for (let i = 0; i < 24; i++) {
  const s = await page.evaluate(() => {
    const sc = window.__SIGNAL07__?.scene;
    return { d: !!sc?.dialogue?.open, disc: !!sc?.discovery, mode: sc?.mode };
  });
  if (!s.d && !s.disc && s.mode === 'play') break;
  await page.keyboard.press('KeyE');
  await wait(160);
}
// Audio + frame pacing sanity after the first gesture.
const audioState = await page.evaluate(() => window.__SIGNAL07__?.app?.audio?.ctx?.state || 'none');
check('audio context running', audioState === 'running', audioState);
const fps = await page.evaluate(
  () =>
    new Promise((resolve) => {
      let frames = 0;
      const start = performance.now();
      const tick = () => {
        frames += 1;
        if (performance.now() - start < 900) requestAnimationFrame(tick);
        else resolve(Math.round((frames * 1000) / (performance.now() - start)));
      };
      requestAnimationFrame(tick);
    })
);
check('frame rate healthy', fps >= 48, `${fps} fps`);

await page.keyboard.press('KeyH');
await wait(400);
let dialogue = await page.evaluate(() => !!window.__SIGNAL07__?.scene?.dialogue?.open);
check('hint opens PIP dialogue', dialogue === true);
await shot('33-hint');
for (let i = 0; i < 8; i++) {
  if (!(await page.evaluate(() => !!window.__SIGNAL07__?.scene?.dialogue?.open))) break;
  await page.keyboard.press('KeyE');
  await wait(180);
}
await page.keyboard.press('KeyH');
await wait(350);
const hintTwo = await page.evaluate(() => window.__SIGNAL07__?.scene?.hintLevels?.m1 ?? 0);
check('hint escalates to tier 2', hintTwo === 2, String(hintTwo));
for (let i = 0; i < 8; i++) {
  if (!(await page.evaluate(() => !!window.__SIGNAL07__?.scene?.dialogue?.open))) break;
  await page.keyboard.press('KeyE');
  await wait(180);
}
await page.keyboard.press('KeyH');
await wait(350);
const hintThree = await page.evaluate(() => window.__SIGNAL07__?.scene?.hintLevels?.m1 ?? 0);
check('hint escalates to tier 3', hintThree === 3, String(hintThree));
await shot('33b-hint-tier3');
for (let i = 0; i < 8; i++) {
  if (!(await page.evaluate(() => !!window.__SIGNAL07__?.scene?.dialogue?.open))) break;
  await page.keyboard.press('KeyE');
  await wait(180);
}
await page.keyboard.press('Tab');
await wait(400);
let journal = await page.evaluate(() => !!window.__SIGNAL07__?.scene?.journal);
check('journal opens', journal === true);
await shot('34-journal');
await page.keyboard.press('ArrowRight');
await wait(200);
await shot('35-journal-evidence');
await page.keyboard.press('ArrowRight');
await wait(200);
const signalTab = await page.evaluate(() => window.__SIGNAL07__?.scene?.journal?.tab ?? -1);
check('signal memory tab opens', signalTab === 2, String(signalTab));
await shot('35b-journal-signals');
await page.keyboard.press('Tab');
await wait(300);
journal = await page.evaluate(() => !!window.__SIGNAL07__?.scene?.journal);
check('journal closes', journal === false);

await page.keyboard.press('Escape');
await wait(400);
let paused = await page.evaluate(() => !!window.__SIGNAL07__?.scene?.pause);
check('pause opens', paused === true);
await shot('36-pause');
await press('ArrowDown', 2);
await press('Enter');
await wait(500);
const pageKind = await page.evaluate(() => window.__SIGNAL07__?.scene?.pausePage);
check('pause settings page', pageKind === 'settings', pageKind);
await shot('37-pause-settings');
await press('Escape');
await wait(300);
await press('Escape');
await wait(400);
paused = await page.evaluate(() => !!window.__SIGNAL07__?.scene?.pause);
check('pause closes', paused === false);

// Display scaling at a small window.
await page.setViewportSize({ width: 900, height: 600 });
await wait(400);
const size = await page.evaluate(() => {
  const c = document.getElementById('game');
  return { w: c.clientWidth, h: c.clientHeight, ratio: c.clientWidth / c.clientHeight };
});
check('canvas keeps 16:9', Math.abs(size.ratio - 384 / 216) < 0.01, JSON.stringify(size));
await shot('38-small-window');

// ---- Continue state + new-game confirmation ----------------------------
await page.setViewportSize({ width: 1152, height: 648 });
await page.evaluate(() => {
  const save = {
    version: 1,
    createdAt: 1,
    updatedAt: 1,
    playtime: 321,
    player: { room: 'ops', x: 240, y: 140, facing: 'up' },
    mission: 'm2',
    flags: { pulse_restored: true, visited_ops: true, visited_airlock: true, intro_done: true },
    puzzles: {},
    evidence: ['E01'],
    discovered: [],
    notes: [],
    ending: null,
    counter: { hints: 0, scans: 0, reads: 0 },
  };
  localStorage.setItem('signal07.save.v1', JSON.stringify(save));
});
await page.reload({ waitUntil: 'networkidle' });
await wait(1000);
const titleState = await page.evaluate(() => {
  const sc = window.__SIGNAL07__?.scene;
  return {
    scene: sc?.constructor?.name,
    selected: sc?.menu?.selected,
    continueDisabled: sc?.menu?.items?.[1]?.disabled,
    summary: sc?.saveSummary,
  };
});
check('continue enabled with save', titleState.scene === 'TitleScene' && titleState.continueDisabled === false, JSON.stringify(titleState));
check('continue is preselected', titleState.selected === 1, String(titleState.selected));
check('save summary shown', /M2/.test(titleState.summary || ''), titleState.summary);
await shot('39-title-continue');

await gotoMenu('NEW INVESTIGATION');
await wait(400);
let confirming = await page.evaluate(() => window.__SIGNAL07__?.scene?.confirmNew === true);
check('new game asks confirmation', confirming === true);
await shot('40-new-game-confirm');
await press('ArrowLeft');
await press('Enter');
await wait(1400);
const afterConfirm = await page.evaluate(() => {
  const sc = window.__SIGNAL07__?.scene;
  return { scene: sc?.constructor?.name, room: sc?.room?.id, flags: sc?.save ? Object.keys(sc.save.flags) : [] };
});
check('confirmed new game starts', afterConfirm.scene === 'GameScene' && afterConfirm.room === 'airlock', JSON.stringify(afterConfirm));

// ---- Corrupted save handling ------------------------------------------
await page.evaluate(() => localStorage.setItem('signal07.save.v1', '{corrupt'));
await page.reload({ waitUntil: 'networkidle' });
await wait(900);
const corrupt = await page.evaluate(() => {
  const sc = window.__SIGNAL07__?.scene;
  return { continueDisabled: sc?.menu?.items?.[1]?.disabled, notice: sc?.notice || '' };
});
check('corrupt save hides continue', corrupt.continueDisabled === true, JSON.stringify(corrupt));
check('corrupt save shows warning', /DAMAGED/.test(corrupt.notice), corrupt.notice);
await shot('41-corrupt-save');

const failed = checks.filter((c) => !c.c);
if (errors.length) console.error('CONSOLE ERRORS:\n' + errors.slice(0, 6).join('\n'));
console.log(`\n${checks.length - failed.length}/${checks.length} UI checks passed`);
await browser.close();
if (failed.length || errors.length) process.exit(1);
console.log('ui ok');
