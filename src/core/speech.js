// PIP's voice. PIP speaks real words: the platform speech synthesiser is used
// when a voice is installed, pitch-shifted into a machine register, and a
// formant fallback keeps the robot cadence on systems with no voices.
const ROBOT_VOICE = /robot|zarvox|trinoids|albert|whisper|cellos|bells|boing/i;

const MOOD_PITCH = {
  talk: 0.55,
  idle: 0.5,
  curious: 0.72,
  think: 0.4,
  surprise: 0.95,
  worry: 0.3,
  happy: 0.78,
  proud: 0.68,
  alert: 0.85,
  sad: 0.28,
  excited: 0.92,
  sleep: 0.25,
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
    this._timer = null;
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

  // Speak one line as PIP. Returns true when an utterance was queued.
  speak(text, mood = 'talk') {
    this.stop();
    if (!this.enabled) return false;
    const line = cleanForSpeech(text);
    if (!line) return false;

    if (this.supported) {
      if (!this.voice) this._refreshVoice();
      if (this.voice) {
        try {
          const u = new SpeechSynthesisUtterance(line);
          u.voice = this.voice;
          u.pitch = MOOD_PITCH[mood] ?? 0.55;
          u.rate = mood === 'think' ? 0.94 : mood === 'surprise' ? 1.08 : 1.0;
          u.volume = Math.max(0.05, Math.min(1, (this.app.settings?.master ?? 0.8) * 0.92));
          u.onend = () => {
            this.utting = false;
            this.utterance = null;
          };
          u.onerror = () => {
            this.utting = false;
            this.utterance = null;
          };
          this.utterance = u;
          this.utting = true;
          window.speechSynthesis.speak(u);
          return true;
        } catch {
          this.utting = false;
        }
      }
    }

    // No synthesiser voice: render the words as robotic formant syllables.
    this.app.audio?.pipSay?.(line, mood);
    this.utting = true;
    const words = line.split(' ').length;
    const dur = Math.min(7, 0.9 + words * 0.17);
    this._timer = setTimeout(() => {
      this.utting = false;
      this._timer = null;
    }, dur * 1000);
    return true;
  }

  stop() {
    if (this._timer) {
      clearTimeout(this._timer);
      this._timer = null;
    }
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
