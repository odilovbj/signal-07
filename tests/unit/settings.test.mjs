import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeSettings,
  loadSettings,
  persistSettings,
  DEFAULT_SETTINGS,
  SETTINGS_KEY,
} from '../../src/core/settings.js';

test('sanitize clamps volumes and rejects unknown text speeds', () => {
  const s = sanitizeSettings({ master: 5, music: -2, sfx: 0.5, textSpeed: 'ludicrous' });
  assert.equal(s.master, 1);
  assert.equal(s.music, 0);
  assert.equal(s.sfx, 0.5);
  assert.equal(s.textSpeed, 'normal');
});

test('missing settings fall back to defaults', () => {
  assert.deepEqual(sanitizeSettings(null), { ...DEFAULT_SETTINGS });
  assert.deepEqual(sanitizeSettings('nonsense'), { ...DEFAULT_SETTINGS });
});

test('settings persist and load through a storage shim', () => {
  const m = new Map();
  const storage = {
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem: (k, v) => m.set(k, v),
  };
  const settings = { ...DEFAULT_SETTINGS, music: 0.2, reducedMotion: true, textSpeed: 'fast' };
  assert.equal(persistSettings(settings, storage), true);
  const loaded = loadSettings(storage);
  assert.equal(loaded.music, 0.2);
  assert.equal(loaded.reducedMotion, true);
  assert.equal(loaded.textSpeed, 'fast');
  assert.equal(m.get(SETTINGS_KEY) !== undefined, true);
});

test('broken storage does not crash the game', () => {
  const storage = {
    getItem() {
      throw new Error('blocked');
    },
    setItem() {
      throw new Error('blocked');
    },
  };
  assert.deepEqual(loadSettings(storage), { ...DEFAULT_SETTINGS });
  assert.equal(persistSettings(DEFAULT_SETTINGS, storage), false);
});
