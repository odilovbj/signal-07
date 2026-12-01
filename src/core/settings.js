// Player preferences are persisted separately from story progress so that
// changing a setting can never corrupt an investigation.

export const SETTINGS_KEY = 'signal07.settings.v1';

export const DEFAULT_SETTINGS = Object.freeze({
  master: 0.82,
  music: 0.62,
  sfx: 0.82,
  pipVoice: true,
  reducedMotion: false,
  screenShake: true,
  textSpeed: 'normal', // slow | normal | fast | instant
  highContrast: false,
  highlightInteractables: true,
  fullscreen: false,
});

export const TEXT_SPEED_CPS = Object.freeze({
  slow: 26,
  normal: 48,
  fast: 90,
  instant: 100000,
});

function clamp01(n, fallback) {
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : fallback;
}

export function sanitizeSettings(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
  const d = DEFAULT_SETTINGS;
  return {
    master: clamp01(raw.master, d.master),
    music: clamp01(raw.music, d.music),
    sfx: clamp01(raw.sfx, d.sfx),
    pipVoice: typeof raw.pipVoice === 'boolean' ? raw.pipVoice : d.pipVoice,
    reducedMotion: typeof raw.reducedMotion === 'boolean' ? raw.reducedMotion : d.reducedMotion,
    screenShake: typeof raw.screenShake === 'boolean' ? raw.screenShake : d.screenShake,
    textSpeed: Object.prototype.hasOwnProperty.call(TEXT_SPEED_CPS, raw.textSpeed) ? raw.textSpeed : d.textSpeed,
    highContrast: typeof raw.highContrast === 'boolean' ? raw.highContrast : d.highContrast,
    highlightInteractables:
      typeof raw.highlightInteractables === 'boolean' ? raw.highlightInteractables : d.highlightInteractables,
    fullscreen: typeof raw.fullscreen === 'boolean' ? raw.fullscreen : d.fullscreen,
  };
}

export function loadSettings(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    return sanitizeSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function persistSettings(settings, storage = globalThis.localStorage) {
  try {
    storage?.setItem(SETTINGS_KEY, JSON.stringify(sanitizeSettings(settings)));
    return true;
  } catch {
    return false;
  }
}
