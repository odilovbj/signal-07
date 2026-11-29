// E2E runner: starts the static server if needed, then runs the UI and
// full-playthrough suites in a real headless Chromium.
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const BASE = process.env.BASE_URL || 'http://localhost:4173/';

const alive = async () => {
  try {
    const res = await fetch(BASE, { signal: AbortSignal.timeout(1500) });
    return res.ok;
  } catch {
    return false;
  }
};

let server = null;
if (!(await alive())) {
  console.log('starting static server…');
  server = spawn(process.execPath, ['server.mjs'], { cwd: ROOT, stdio: 'ignore' });
  for (let i = 0; i < 30; i++) {
    if (await alive()) break;
    await delay(200);
  }
  if (!(await alive())) {
    console.error('server did not start');
    server.kill();
    process.exit(1);
  }
}

const run = (script) =>
  new Promise((resolve) => {
    const child = spawn(process.execPath, [join(HERE, script)], {
      cwd: ROOT,
      stdio: 'inherit',
      env: { ...process.env, BASE_URL: BASE },
    });
    child.on('exit', (code) => resolve(code ?? 1));
  });

let failed = false;
for (const script of ['ui.mjs', 'playthrough.mjs', 'network.mjs']) {
  console.log(`\n=== ${script} ===`);
  const code = await run(script);
  if (code !== 0) failed = true;
}

server?.kill();
process.exit(failed ? 1 : 0);
