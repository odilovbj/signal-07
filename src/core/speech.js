// PIP's voice. PIP speaks real words: the platform speech synthesiser is used
// when an installed voice exists, pitch-shifted into a machine register. A
// synthesised formant voice covers systems with no voices at all, and a watchdog
// swaps to it whenever an utterance never starts.
const ROBOT_VOICE = /robot|zarvox|trinoids|albert|whisper|cellos|bells|boing/i;

const MOOD_PITCH = {
  talk: 0.35,
  idle: 0.3,
  curious: 0.45,
  think: 0.28,
  surprise: 0.6,
  worry: 0.24,
  happy: 0.5,
  proud: 0.42,
  alert: 0.55,
  sad: 0.22,
  excited: 0.55,
  sleep: 0.2,
};

export function isPipSpeaker(name) {
  return !!name && String(name).toUpperCase().includes('PIP');
}

// Speech text must never carry stage directions, tags or game notation.
function cleanForSpeech(text) {
  return String(text || '')
    .replace(/\[[^\]]*\]/g, ' ')
    .replace(/[*_`~#|<>]/g, ' ')
    .replace(/[▲▼◀▶★☆◆⬆⬇→←…]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export class RoboVoice {
  constructor(app) {
    this.app = app;
    this.utting = false;
    this.utterance = null;
    this.voice = null;
    this.voicesSeen = 0;
    this.started = false;
    this._timer = null;
    this._watch = null;
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
    if (synth) {
      this._refreshVoice();
      try {
        synth.addEventListener?.('voiceschanged', () => this._refreshVoice());
      } catch {
        /* older engines use onvoiceschanged */
      }
      synth.onvoiceschanged = () => this._refreshVoice();
    }
  }

  get enabled() {
    return this.app.settings?.pipVoice !== false;
  }

  get supported() {
    return typeof window !== 'undefined' && !!window.speechSynthesis;
  }

  _refreshVoice() {
    const synth = window.speechSynthesis;
    const voices = synth?.getVoices?.() || [];
    this.voicesSeen = voices.length;
    if (!voices.length) {
      this.voice = null;
      return;
    }
    const english = voices.filter((v) => /^en/i.test(v.lang || ''));
    const pool = english.length ? english : voices;
    this.voice =
      pool.find((v) => ROBOT_VOICE.test(v.name)) ||
      pool.find((v) => /en-GB/i.test(v.lang)) ||
      pool[0];
  }

  // Speak one line as PIP. Always returns true when the voice is enabled: either
  // the platform synthesiser or the formant fallback takes the line.
  speak(text, mood = 'talk') {
    this.stop();
    if (!this.enabled) return false;
    const line = cleanForSpeech(text);
    if (!line) return false;
    this.app.audio?.unlock?.();

    if (this.supported) {
      if (!this.voice) this._refreshVoice();
      if (this.voice) {
        try {
          const u = new SpeechSynthesisUtterance(line);
          u.voice = this.voice;
          u.pitch = MOOD_PITCH[mood] ?? 0.35;
          u.rate = mood === 'think' ? 0.86 : mood === 'surprise' ? 1.02 : 0.92;
          u.volume = Math.max(0.05, Math.min(1, (this.app.settings?.master ?? 0.8) * 0.9));
          this.started = false;
          u.onstart = () => {
            this.started = true;
            if (this._watch) {
              clearTimeout(this._watch);
              this._watch = null;
            }
            // Machine layer under the real words: stepped carrier and chassis buzz.
            this.app.audio?.pipUnder?.(line, mood);
          };
          u.onend = () => {
            this.utting = false;
            this.utterance = null;
            this.app.audio?.pipUnderStop?.();
          };
          u.onerror = () => {
            this.utting = false;
            if (this.utterance === u) this.utterance = null;
            this.app.audio?.pipUnderStop?.();
            if (!this.started && this.utterance === null && !this._timer) this._fallback(line, mood);
          };
          this.utterance = u;
          this.utting = true;
          try {
            window.speechSynthesis.cancel();
          } catch {
            /* nothing queued */
          }
          window.speechSynthesis.speak(u);
          // Some engines accept an utterance and never start it (no backend
          // voice, tab muted, engine stuck). If nothing starts, use formants.
          this._watch = setTimeout(() => {
            this._watch = null;
            if (this.started) return;
            try {
              window.speechSynthesis.cancel();
            } catch {
              /* nothing queued */
            }
            this.app.audio?.pipUnderStop?.();
            this._fallback(line, mood);
          }, 500);
          return true;
        } catch {
          this.utting = false;
        }
      }
    }

    return this._fallback(line, mood);
  }

  _fallback(line, mood) {
    const audio = this.app.audio;
    audio?.unlock?.();
    const play = () => audio?.pipSay?.(line, mood);
    const ctx = audio?.ctx;
    if (ctx && ctx.state !== 'running' && typeof ctx.resume === 'function') {
      Promise.resolve(ctx.resume()).then(play).catch(() => setTimeout(play, 80));
    } else {
      play();
    }
    this.utting = true;
    this.utterance = null;
    const words = line.split(' ').length;
    const dur = Math.min(7, 0.9 + words * 0.17);
    if (this._timer) clearTimeout(this._timer);
    this._timer = setTimeout(() => {
      this.utting = false;
      this._timer = null;
    }, dur * 1000);
    return true;
  }

  // Settings button: a fixed line that proves the voice is wired up.
  speakTest() {
    return this.speak('Signal zero seven online. All station systems nominal.', 'proud');
  }

  stop() {
    this.app.audio?.pipUnderStop?.();
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
    if (this._watch) {
      clearTimeout(this._watch);
      this._watch = null;
    }
    this.started = false;
    this.utting = false;
    this.utterance = null;
    if (this.supported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        /* nothing to cancel */
      }
    }
  }
}
