// Original procedural audio: ambient synth score + tactile sound effects,
// synthesized at runtime with WebAudio. No external audio files, nothing to
// license, and the game stays fully playable if audio is unavailable.

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

const THEMES = {
  title: {
    bpm: 56,
    chords: [
      [50, 57, 62, 65, 69], [46, 53, 58, 62, 65],
      [43, 50, 55, 58, 62], [45, 52, 57, 60, 64],
    ],
    pattern: [0, 2, 4, 2, 3, 1, 2, 4],
    padGain: 0.032, bassGain: 0.028, arpGain: 0.016,
    bellChance: 0.35, air: 0.010, cutoff: 1150,
  },
  ops: {
    bpm: 52,
    chords: [
      [48, 55, 60, 64, 67], [45, 52, 57, 60, 64],
      [41, 48, 53, 57, 60], [43, 50, 55, 59, 62],
    ],
    pattern: [0, 3, 2, 4, 1, 2, 3, 1],
    padGain: 0.030, bassGain: 0.024, arpGain: 0.012,
    bellChance: 0.22, air: 0.013, cutoff: 900,
  },
  lab: {
    bpm: 64,
    chords: [
      [45, 52, 57, 60, 64], [41, 48, 53, 57, 60],
      [43, 50, 55, 59, 62], [40, 47, 52, 55, 59],
    ],
    pattern: [0, 2, 1, 4, 2, 3, 1, 2],
    padGain: 0.022, bassGain: 0.028, arpGain: 0.020,
    bellChance: 0.4, air: 0.008, cutoff: 1500,
  },
  bio: {
    bpm: 47,
    chords: [
      [43, 50, 55, 59, 62], [38, 45, 50, 54, 57],
      [40, 47, 52, 56, 59], [36, 43, 48, 52, 55],
    ],
    pattern: [0, 3, 1, 2, 4, 2, 3, 0],
    padGain: 0.038, bassGain: 0.022, arpGain: 0.010,
    bellChance: 0.5, air: 0.016, cutoff: 760,
  },
  archive: {
    bpm: 50,
    chords: [
      [46, 53, 58, 62, 65], [43, 50, 55, 58, 62],
      [48, 55, 60, 64, 67], [41, 48, 53, 57, 60],
    ],
    pattern: [0, 2, 3, 1, 4, 2, 1, 3],
    padGain: 0.030, bassGain: 0.020, arpGain: 0.013,
    bellChance: 0.3, air: 0.012, cutoff: 820,
  },
  reactor: {
    bpm: 68,
    chords: [
      [38, 45, 50, 53, 57], [36, 43, 48, 51, 55],
      [41, 48, 53, 56, 60], [34, 41, 46, 50, 53],
    ],
    pattern: [0, 1, 2, 1, 3, 2, 4, 2],
    padGain: 0.040, bassGain: 0.034, arpGain: 0.015,
    bellChance: 0.18, air: 0.014, cutoff: 620, drone: true,
  },
  ending: {
    bpm: 54,
    chords: [
      [48, 55, 60, 64, 67, 71], [45, 52, 57, 60, 64, 67],
      [41, 48, 53, 57, 60, 64], [43, 50, 55, 59, 62, 66],
    ],
    pattern: [0, 2, 4, 5, 3, 2, 4, 1],
    padGain: 0.040, bassGain: 0.024, arpGain: 0.012,
    bellChance: 0.45, air: 0.012, cutoff: 1300,
  },
};

export class AudioEngine {
  constructor(settings) {
    this.settings = { ...settings };
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.delaySend = null;
    this.airGain = null;
    this.noiseBuffer = null;
    this.themeName = null;
    this.theme = null;
    this.step = 0;
    this.nextNoteTime = 0;
    this.timer = null;
    this.musicWanted = 'title';
    this._lastSfx = Object.create(null);
    this._muted = false;
    this.available = typeof window !== 'undefined' && !!(window.AudioContext || window.webkitAudioContext);
  }

  unlock() {
    if (!this.available) return;
    try {
      if (!this.ctx) this._init();
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      if (this.ctx && !this.timer) this.setTheme(this.musicWanted || 'title');
    } catch (err) {
      console.warn('[audio] unavailable', err);
      this.available = false;
    }
  }

  _init() {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC({ latencyHint: 'interactive' });
    this.ctx = ctx;

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 22;
    compressor.ratio.value = 3.5;
    compressor.attack.value = 0.006;
    compressor.release.value = 0.28;
    compressor.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = this.settings.master;
    this.master.connect(compressor);
    this.musicBus = ctx.createGain();
    this.musicBus.gain.value = 0;
    this.musicBus.connect(this.master);
    this.sfxBus = ctx.createGain();
    this.sfxBus.gain.value = this.settings.sfx;
    this.sfxBus.connect(this.master);

    const delay = ctx.createDelay(1.2);
    delay.delayTime.value = 0.39;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.34;
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 1800;
    this.delaySend = ctx.createGain();
    this.delaySend.gain.value = 1;
    this.delaySend.connect(delay);
    delay.connect(damp);
    damp.connect(feedback);
    feedback.connect(delay);
    damp.connect(this.musicBus);

    this.noiseBuffer = this._makeNoise(2.5);
    const airSrc = ctx.createBufferSource();
    airSrc.buffer = this.noiseBuffer;
    airSrc.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 480;
    airFilter.Q.value = 0.5;
    this.airGain = ctx.createGain();
    this.airGain.gain.value = 0;
    airSrc.connect(airFilter);
    airFilter.connect(this.airGain);
    this.airGain.connect(this.musicBus);
    airSrc.start();

    this.musicBus.gain.setTargetAtTime(this.settings.music * 0.9, ctx.currentTime, 0.6);
    if (this.musicWanted) {
      this.themeName = null;
      this.setTheme(this.musicWanted);
    }
  }

  _makeNoise(seconds) {
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    return buffer;
  }

  setSettings(settings) {
    this.settings = { ...this.settings, ...settings };
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.settings.master, t, 0.06);
    this.sfxBus.gain.setTargetAtTime(this.settings.sfx, t, 0.06);
    this.musicBus.gain.setTargetAtTime(this._muted ? 0 : this.settings.music * 0.9, t, 0.12);
  }

  setMuted(muted) {
    this._muted = muted;
    if (!this.ctx) return;
    this.musicBus.gain.setTargetAtTime(muted ? 0 : this.settings.music * 0.9, this.ctx.currentTime, 0.15);
    this.sfxBus.gain.setTargetAtTime(muted ? 0 : this.settings.sfx, this.ctx.currentTime, 0.1);
  }

  setTheme(name) {
    if (!name) {
      this.stopMusic();
      return;
    }
    this.musicWanted = name;
    if (!this.ctx) return;
    if (this.themeName === name) return;
    this.themeName = name;
    this.theme = THEMES[name] || THEMES.ops;
    this.step = 0;
    this.nextNoteTime = this.ctx.currentTime + 0.12;
    const t = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(t);
    this.musicBus.gain.setTargetAtTime(this.settings.music * 0.9, t, 0.5);
    if (this.airGain) this.airGain.gain.setTargetAtTime(this.theme.air ?? 0.01, t, 1.2);
    if (!this.timer) this.timer = setInterval(() => this._pump(), 90);
  }

  stopMusic() {
    this.musicWanted = null;
    this.theme = null;
    this.themeName = null;
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(0, this.ctx.currentTime, 0.35);
    }
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  _pump() {
    const ctx = this.ctx;
    const theme = this.theme;
    if (!ctx || !theme || ctx.state !== 'running') return;
    const stepDur = 60 / theme.bpm / 2;
    if (this.nextNoteTime < ctx.currentTime - 1) this.nextNoteTime = ctx.currentTime + 0.05;
    while (this.nextNoteTime < ctx.currentTime + 0.35) {
      this._scheduleStep(this.step, this.nextNoteTime, stepDur);
      this.step += 1;
      this.nextNoteTime += stepDur;
    }
  }

  _scheduleStep(step, when, stepDur) {
    const theme = this.theme;
    if (!theme) return;
    const bar = Math.floor(step / 8);
    const inBar = step % 8;
    const chord = theme.chords[bar % theme.chords.length];
    const gain = this.settings.music;

    if (inBar === 0) {
      const hold = stepDur * 8 * 0.98;
      chord.forEach((n, i) => {
        this._pad(midiToFreq(n), when + i * 0.012, hold, theme.padGain * gain, theme.cutoff);
      });
      if (theme.drone) this._pad(midiToFreq(chord[0] - 24), when, hold * 1.2, theme.padGain * 0.5 * gain, 260);
    }

    if (inBar === 0 || inBar === 4) {
      this._pluck(midiToFreq(chord[0] - 12), when, stepDur * 2.4, theme.bassGain * gain, 'sine', 0.35, 160);
    }

    if (inBar % 2 === 0) {
      const idx = theme.pattern[(step / 2) % theme.pattern.length] % chord.length;
      this._pluck(midiToFreq(chord[idx] + 12), when, stepDur * 1.5, theme.arpGain * gain, 'triangle', 0.01, 2400);
    }

    if (theme.bellChance && inBar === 6 && Math.random() < theme.bellChance) {
      this._bell(midiToFreq(chord[2] + 24), when, 0.014 * gain);
    }
  }

  _pad(freq, when, dur, gain, cutoff) {
    const ctx = this.ctx;
    if (!ctx || gain <= 0) return;
    const oscA = ctx.createOscillator();
    const oscB = ctx.createOscillator();
    oscA.type = 'triangle';
    oscB.type = 'sawtooth';
    oscA.frequency.value = freq;
    oscB.frequency.value = freq;
    oscB.detune.value = 7;
    oscA.detune.value = -5;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff || 1000;
    filter.Q.value = 0.6;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, when);
    env.gain.linearRampToValueAtTime(gain, when + Math.min(1.8, dur * 0.4));
    env.gain.setValueAtTime(gain, when + dur * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    oscA.connect(filter);
    oscB.connect(filter);
    filter.connect(env);
    env.connect(this.musicBus);
    const send = ctx.createGain();
    send.gain.value = 0.5;
    env.connect(send);
    send.connect(this.delaySend);
    oscA.start(when);
    oscB.start(when);
    oscA.stop(when + dur + 0.05);
    oscB.stop(when + dur + 0.05);
  }

  _pluck(freq, when, dur, gain, type = 'triangle', attack = 0.01, cutoff = 1200) {
    const ctx = this.ctx;
    if (!ctx || gain <= 0) return;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(gain, when + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(filter);
    filter.connect(env);
    env.connect(this.musicBus);
    const s = ctx.createGain();
    s.gain.value = 0.55;
    env.connect(s);
    s.connect(this.delaySend);
    osc.start(when);
    osc.stop(when + dur + 0.03);
  }

  _bell(freq, when, gain) {
    const ctx = this.ctx;
    if (!ctx || gain <= 0) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(gain, when + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 2.4);
    osc.connect(env);
    env.connect(this.musicBus);
    const s = ctx.createGain();
    s.gain.value = 0.8;
    env.connect(s);
    s.connect(this.delaySend);
    osc.start(when);
    osc.stop(when + 2.5);
  }

  _tone({ when, freq, endFreq, dur = 0.12, type = 'sine', gain = 0.08, attack = 0.005, send = 0, cutoff = 0, pan = 0 }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = when ?? ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq != null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = osc;
    if (cutoff) {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      node.connect(filter);
      node = filter;
    }
    node.connect(env);
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      env.connect(p);
      p.connect(this.sfxBus);
    } else {
      env.connect(this.sfxBus);
    }
    if (send > 0) {
      const s = ctx.createGain();
      s.gain.value = send;
      env.connect(s);
      s.connect(this.delaySend);
    }
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise({ when, dur = 0.15, gain = 0.05, type = 'bandpass', freq = 900, endFreq, q = 1.1, attack = 0.004 }) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = when ?? ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    if (endFreq) filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + dur);
    filter.Q.value = q;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(gain, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(env);
    env.connect(this.sfxBus);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  sfx(name, opts = {}) {
    if (!this.ctx || !this.available || this._muted) return;
    if (this.ctx.state !== 'running') return;
    if (this.settings.sfx <= 0.001) return;
    const now = this.ctx.currentTime;
    const throttle = { step: 0.07, tick: 0.04, type: 0.035 }[name] ?? 0;
    if (throttle) {
      const last = this._lastSfx[name] || 0;
      if (now - last < throttle) return;
      this._lastSfx[name] = now;
    }
    const t = now + (opts.delay || 0);
    const v = opts.volume == null ? 1 : opts.volume;

    switch (name) {
      case 'ui_move':
        this._tone({ when: t, freq: 760, endFreq: 900, dur: 0.05, type: 'triangle', gain: 0.028 * v });
        break;
      case 'ui_confirm':
        this._tone({ when: t, freq: 520, endFreq: 660, dur: 0.07, type: 'sine', gain: 0.05 * v });
        this._tone({ when: t + 0.06, freq: 780, endFreq: 1040, dur: 0.12, type: 'sine', gain: 0.04 * v, send: 0.25 });
        break;
      case 'ui_back':
        this._tone({ when: t, freq: 460, endFreq: 330, dur: 0.1, type: 'triangle', gain: 0.04 * v });
        break;
      case 'deny':
        this._tone({ when: t, freq: 190, endFreq: 150, dur: 0.16, type: 'square', gain: 0.03 * v, cutoff: 900 });
        this._tone({ when: t + 0.1, freq: 140, endFreq: 110, dur: 0.18, type: 'square', gain: 0.026 * v, cutoff: 800 });
        break;
      case 'step':
        this._noise({ when: t, dur: 0.055, gain: 0.035 * v, type: 'lowpass', freq: 520 + Math.random() * 140, q: 0.7 });
        break;
      case 'door':
        this._noise({ when: t, dur: 0.55, gain: 0.06 * v, type: 'bandpass', freq: 480, endFreq: 1600, q: 1.4 });
        this._tone({ when: t + 0.28, freq: 96, endFreq: 62, dur: 0.3, type: 'sine', gain: 0.07 * v });
        break;
      case 'locked':
        this._tone({ when: t, freq: 110, endFreq: 90, dur: 0.12, type: 'square', gain: 0.04 * v, cutoff: 600 });
        this._noise({ when: t, dur: 0.08, gain: 0.03 * v, type: 'highpass', freq: 1800 });
        break;
      case 'terminal':
        for (let i = 0; i < 3; i++) {
          this._tone({ when: t + i * 0.055, freq: 420 + i * 180, endFreq: 620 + i * 200, dur: 0.07, type: 'triangle', gain: 0.032 * v });
        }
        this._noise({ when: t, dur: 0.32, gain: 0.012 * v, type: 'highpass', freq: 1600 });
        break;
      case 'static':
        this._noise({ when: t, dur: 0.28, gain: 0.045 * v, type: 'bandpass', freq: 1200, endFreq: 700, q: 0.8 });
        break;
      case 'tune':
        this._tone({ when: t, freq: 1200 + (opts.cents || 0), dur: 0.035, type: 'sine', gain: 0.016 * v });
        break;
      case 'pulse':
        this._tone({ when: t, freq: 240, endFreq: 420, dur: 0.28, type: 'sine', gain: 0.045 * v, send: 0.3 });
        break;
      case 'record':
        this._tone({ when: t, freq: 660, endFreq: 880, dur: 0.1, type: 'triangle', gain: 0.035 * v, send: 0.4 });
        this._tone({ when: t + 0.08, freq: 990, dur: 0.16, type: 'sine', gain: 0.02 * v, send: 0.5 });
        break;
      case 'solve': {
        const notes = [523, 659, 784, 988];
        notes.forEach((f, i) => {
          this._tone({ when: t + i * 0.095, freq: f, dur: 0.5, type: 'triangle', gain: 0.045 * v, send: 0.5 });
          this._tone({ when: t + i * 0.095, freq: f / 2, dur: 0.6, type: 'sine', gain: 0.03 * v });
        });
        break;
      }
      case 'discovery':
        this._tone({ when: t, freq: 70, endFreq: 48, dur: 0.8, type: 'sine', gain: 0.1 * v });
        this._tone({ when: t + 0.1, freq: 740, endFreq: 990, dur: 1.1, type: 'sine', gain: 0.03 * v, send: 0.6 });
        this._tone({ when: t + 0.3, freq: 1110, dur: 1.4, type: 'sine', gain: 0.022 * v, send: 0.7 });
        this._noise({ when: t, dur: 0.9, gain: 0.018 * v, type: 'bandpass', freq: 1800, endFreq: 600, q: 0.8 });
        break;
      case 'power':
        this._tone({ when: t, freq: 48, endFreq: 96, dur: 0.9, type: 'sawtooth', gain: 0.045 * v, cutoff: 300 });
        this._noise({ when: t + 0.1, dur: 0.5, gain: 0.03 * v, type: 'bandpass', freq: 800, endFreq: 300 });
        this._tone({ when: t + 0.55, freq: 220, endFreq: 330, dur: 0.25, type: 'triangle', gain: 0.03 * v });
        break;
      case 'hint':
        this._tone({ when: t, freq: 880, dur: 0.06, type: 'sine', gain: 0.026 * v });
        this._tone({ when: t + 0.07, freq: 1174, dur: 0.06, type: 'sine', gain: 0.024 * v });
        this._tone({ when: t + 0.14, freq: 1568, dur: 0.1, type: 'sine', gain: 0.02 * v, send: 0.4 });
        break;
      case 'type':
        this._noise({ when: t, dur: 0.012, gain: 0.012 * v, type: 'highpass', freq: 2600 });
        break;
      case 'save':
        this._tone({ when: t, freq: 523, dur: 0.1, type: 'sine', gain: 0.03 * v });
        this._tone({ when: t + 0.1, freq: 784, dur: 0.22, type: 'sine', gain: 0.026 * v, send: 0.3 });
        break;
      case 'objective':
        this._tone({ when: t, freq: 392, endFreq: 523, dur: 0.22, type: 'triangle', gain: 0.035 * v, send: 0.35 });
        break;
      case 'alarm':
        this._tone({ when: t, freq: 540, endFreq: 400, dur: 0.3, type: 'square', gain: 0.025 * v, cutoff: 1200 });
        this._tone({ when: t + 0.34, freq: 540, endFreq: 400, dur: 0.3, type: 'square', gain: 0.025 * v, cutoff: 1200 });
        break;
      case 'ending':
        this._tone({ when: t, freq: 65, dur: 3.2, type: 'sine', gain: 0.08 * v });
        this._tone({ when: t + 0.15, freq: 392, dur: 2.8, type: 'triangle', gain: 0.03 * v, send: 0.6 });
        this._tone({ when: t + 0.45, freq: 587, dur: 2.4, type: 'sine', gain: 0.022 * v, send: 0.6 });
        break;
      default:
        break;
    }
  }
}
