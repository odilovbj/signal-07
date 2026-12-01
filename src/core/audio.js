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

const AMBIENCE = {
  none: { noise: 0, freq: 400, q: 0.6, hum: 0, humFreq: 55, lfo: 0 },
  station: { noise: 0.012, freq: 420, q: 0.7, hum: 0.010, humFreq: 55, lfo: 0.0022 },
  station_awake: { noise: 0.016, freq: 560, q: 0.8, hum: 0.014, humFreq: 55, lfo: 0.0032 },
  storm: { noise: 0.035, freq: 720, q: 0.35, hum: 0.0035, humFreq: 48, lfo: 0.001 },
  lab: { noise: 0.010, freq: 980, q: 1.3, hum: 0.009, humFreq: 120, lfo: 0.0035 },
  lab_awake: { noise: 0.014, freq: 1240, q: 1.6, hum: 0.013, humFreq: 120, lfo: 0.0045 },
  bio: { noise: 0.018, freq: 300, q: 0.5, hum: 0.011, humFreq: 48, lfo: 0.0018 },
  bio_awake: { noise: 0.022, freq: 380, q: 0.6, hum: 0.015, humFreq: 48, lfo: 0.0026 },
  archive: { noise: 0.008, freq: 520, q: 0.9, hum: 0.006, humFreq: 60, lfo: 0.0012 },
  archive_awake: { noise: 0.011, freq: 660, q: 1.0, hum: 0.009, humFreq: 60, lfo: 0.0016 },
  observatory: { noise: 0.009, freq: 1180, q: 0.45, hum: 0.004, humFreq: 64, lfo: 0.0014 },
  observatory_awake: { noise: 0.013, freq: 1450, q: 0.55, hum: 0.006, humFreq: 64, lfo: 0.002 },
  reactor: { noise: 0.022, freq: 180, q: 0.6, hum: 0.02, humFreq: 42, lfo: 0.0055 },
  reactor_awake: { noise: 0.026, freq: 210, q: 0.7, hum: 0.024, humFreq: 42, lfo: 0.0065 },
  core: { noise: 0.012, freq: 120, q: 1.1, hum: 0.026, humFreq: 38, lfo: 0.0075 },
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
    this._underBus = null;
    this._underNodes = null;
    this.ambienceWanted = 'none';
    this.ambienceName = null;
    this.ambBus = null;
    this.ambNoiseGain = null;
    this.ambNoiseFilter = null;
    this.humGain = null;
    this.humOscA = null;
    this.humOscB = null;
    this.humLfoGain = null;
    this.fxDelay = null;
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

    // separate stereo-ish echo for effects, sitting on the SFX bus
    const fxDelay = ctx.createDelay(0.8);
    fxDelay.delayTime.value = 0.215;
    const fxFb = ctx.createGain();
    fxFb.gain.value = 0.27;
    const fxDamp = ctx.createBiquadFilter();
    fxDamp.type = 'lowpass';
    fxDamp.frequency.value = 2600;
    const fxWet = ctx.createGain();
    fxWet.gain.value = 0.5;
    this.fxDelay = ctx.createGain();
    this.fxDelay.gain.value = 1;
    this.fxDelay.connect(fxDelay);
    fxDelay.connect(fxDamp);
    fxDamp.connect(fxFb);
    fxFb.connect(fxDelay);
    fxDamp.connect(fxWet);
    fxWet.connect(this.sfxBus);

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

    // ---- station ambience bed -------------------------------------------
    this.ambBus = ctx.createGain();
    this.ambBus.gain.value = 0.9;
    this.ambBus.connect(this.musicBus);

    const ambNoise = ctx.createBufferSource();
    ambNoise.buffer = this.noiseBuffer;
    ambNoise.loop = true;
    this.ambNoiseFilter = ctx.createBiquadFilter();
    this.ambNoiseFilter.type = 'bandpass';
    this.ambNoiseFilter.frequency.value = 480;
    this.ambNoiseFilter.Q.value = 0.7;
    this.ambNoiseGain = ctx.createGain();
    this.ambNoiseGain.gain.value = 0;
    ambNoise.connect(this.ambNoiseFilter);
    this.ambNoiseFilter.connect(this.ambNoiseGain);
    this.ambNoiseGain.connect(this.ambBus);
    ambNoise.start();

    const humA = ctx.createOscillator();
    humA.type = 'sine';
    humA.frequency.value = 55;
    const humB = ctx.createOscillator();
    humB.type = 'triangle';
    humB.frequency.value = 110.4;
    humB.detune.value = 7;
    const humFilter = ctx.createBiquadFilter();
    humFilter.type = 'lowpass';
    humFilter.frequency.value = 210;
    this.humGain = ctx.createGain();
    this.humGain.gain.value = 0;
    humA.connect(humFilter);
    humB.connect(humFilter);
    humFilter.connect(this.humGain);
    this.humGain.connect(this.ambBus);
    humA.start();
    humB.start();

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.08;
    this.humLfoGain = ctx.createGain();
    this.humLfoGain.gain.value = 0.0015;
    lfo.connect(this.humLfoGain);
    this.humLfoGain.connect(this.humGain.gain);
    lfo.start();

    this.humOscA = humA;
    this.humOscB = humB;
    this.setAmbience(this.ambienceWanted || 'station');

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
    if (this.ambBus) this.ambBus.gain.setTargetAtTime(muted ? 0 : 0.9, this.ctx.currentTime, 0.2);
  }

  setAmbience(name = 'station') {
    this.ambienceWanted = name;
    if (!this.ctx || !this.ambNoiseGain) return;
    const p = AMBIENCE[name] || AMBIENCE.station;
    this.ambienceName = name;
    const t = this.ctx.currentTime;
    this.ambNoiseGain.gain.setTargetAtTime(p.noise, t, 1.1);
    this.ambNoiseFilter.frequency.setTargetAtTime(p.freq, t, 1.2);
    this.ambNoiseFilter.Q.setTargetAtTime(p.q, t, 1.2);
    this.humGain.gain.setTargetAtTime(p.hum, t, 0.9);
    this.humOscA.frequency.setTargetAtTime(p.humFreq, t, 1.5);
    this.humOscB.frequency.setTargetAtTime(p.humFreq * 2.004, t, 1.5);
    if (this.humLfoGain) this.humLfoGain.gain.setTargetAtTime(Math.max(0.0004, p.lfo || 0), t, 1.2);
  }

  duck(amount = 0.4, seconds = 2.4) {
    if (!this.ctx || !this.musicBus) return;
    const t = this.ctx.currentTime;
    const level = this.settings.music * 0.9;
    this.musicBus.gain.cancelScheduledValues(t);
    this.musicBus.gain.setTargetAtTime(level * amount, t, 0.06);
    this.musicBus.gain.setTargetAtTime(level, t + Math.max(0.4, seconds), 0.7);
  }

  ambientEvent() {
    if (!this.ctx || this.ctx.state !== 'running' || this._muted) return;
    const pan = Math.random() * 1.6 - 0.8;
    const roll = Math.random();
    if (roll < 0.34) this.sfx('creak', { pan, volume: 0.4 });
    else if (roll < 0.62) this.sfx('clank', { pan, volume: 0.35 });
    else if (roll < 0.82) this.sfx('ambientPing', { pan, volume: 0.45 });
    else this.sfx('data', { pan, volume: 0.25 });
  }

  _route(node, pan = 0, send = 0) {
    const ctx = this.ctx;
    let tail = node;
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, pan));
      tail.connect(p);
      tail = p;
    }
    tail.connect(this.sfxBus);
    if (send > 0 && this.fxDelay) {
      const s = ctx.createGain();
      s.gain.value = Math.min(1.2, send);
      tail.connect(s);
      s.connect(this.fxDelay);
    }
  }

  _thud(when, freq = 86, gain = 0.075, pan = 0, send = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, when);
    osc.frequency.exponentialRampToValueAtTime(Math.max(28, freq * 0.55), when + 0.22);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(gain, when + 0.008);
    env.gain.exponentialRampToValueAtTime(0.0001, when + 0.32);
    osc.connect(env);
    this._route(env, pan, send);
    osc.start(when);
    osc.stop(when + 0.35);
  }

  _chime(when, freq, gain = 0.02, pan = 0, send = 0.4, dur = 0.9) {
    const ctx = this.ctx;
    if (!ctx) return;
    const partials = [1, 2.01, 2.76, 4.08];
    partials.forEach((ratio, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq * ratio;
      osc.detune.value = i === 0 ? 0 : i * 4 - 4;
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, when);
      env.gain.linearRampToValueAtTime(gain / (1 + i * 1.3), when + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, when + dur * (1 - i * 0.14));
      osc.connect(env);
      this._route(env, pan, send);
      osc.start(when);
      osc.stop(when + dur + 0.05);
    });
  }

  _riser(when, from, to, dur, gain = 0.03, pan = 0, send = 0.3) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(from, when);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), when + dur);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(120, from * 4), when);
    filter.frequency.exponentialRampToValueAtTime(Math.min(6000, to * 8), when + dur);
    filter.Q.value = 1.2;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(gain, when + Math.min(0.25, dur * 0.3));
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);
    osc.connect(filter);
    filter.connect(env);
    this._route(env, pan, send);
    osc.start(when);
    osc.stop(when + dur + 0.03);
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
    this._route(env, pan, send);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  _noise({ when, dur = 0.15, gain = 0.05, type = 'bandpass', freq = 900, endFreq, q = 1.1, attack = 0.004, pan = 0, send = 0 }) {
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
    this._route(env, pan, send);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  sfx(name, opts = {}) {
    if (!this.ctx || !this.available || this._muted) return;
    if (this.ctx.state !== 'running') return;
    if (this.settings.sfx <= 0.001) return;
    const now = this.ctx.currentTime;
    const throttle = {
      step: 0.06, tick: 0.03, type: 0.03, tune: 0.026, phase: 0.03, beat: 0.028,
      glitch: 0.08, creak: 0.2, clank: 0.15, data: 0.12, ambientPing: 0.5,
    }[name] ?? 0;
    if (throttle) {
      const last = this._lastSfx[name] || 0;
      if (now - last < throttle) return;
      this._lastSfx[name] = now;
    }
    const t = now + (opts.delay || 0);
    const v = opts.volume == null ? 1 : opts.volume;
    const pan = opts.pan || 0;
    const material = opts.material || 'metal';

    switch (name) {
      case 'ui_move':
        this._noise({ when: t, dur: 0.018, gain: 0.012 * v, type: 'highpass', freq: 2200, pan });
        this._tone({ when: t, freq: 1180, endFreq: 1260, dur: 0.035, type: 'sine', gain: 0.018 * v, pan, send: 0.15 });
        this._tone({ when: t, freq: 590, dur: 0.02, type: 'square', gain: 0.006 * v, pan });
        break;
      case 'ui_confirm':
        this._thud(t, 120, 0.03 * v, pan);
        this._noise({ when: t, dur: 0.03, gain: 0.012 * v, type: 'highpass', freq: 2600, pan });
        this._chime(t + 0.02, 659, 0.022 * v, pan, 0.45, 1.1);
        this._chime(t + 0.13, 988, 0.015 * v, pan, 0.5, 0.9);
        break;
      case 'ui_back':
        this._noise({ when: t, dur: 0.025, gain: 0.012 * v, type: 'highpass', freq: 2000, pan });
        this._tone({ when: t, freq: 520, endFreq: 392, dur: 0.12, type: 'triangle', gain: 0.022 * v, pan, send: 0.2 });
        this._chime(t + 0.08, 392, 0.008 * v, pan, 0.3, 0.5);
        break;
      case 'deny':
        this._tone({ when: t, freq: 196, endFreq: 174, dur: 0.16, type: 'sawtooth', gain: 0.02 * v, cutoff: 700, pan });
        this._tone({ when: t + 0.02, freq: 203, endFreq: 180, dur: 0.16, type: 'sawtooth', gain: 0.014 * v, cutoff: 800, pan });
        this._noise({ when: t, dur: 0.18, gain: 0.01 * v, type: 'bandpass', freq: 420, endFreq: 260, q: 0.8, pan });
        break;
      case 'step': {
        const grate = material === 'grate';
        this._noise({
          when: t,
          dur: 0.05,
          gain: (grate ? 0.026 : 0.032) * v,
          type: 'lowpass',
          freq: grate ? 900 : 480 + Math.random() * 90,
          q: 0.7,
          pan,
        });
        if (grate) this._tone({ when: t, freq: 2100 + Math.random() * 400, dur: 0.025, type: 'sine', gain: 0.006 * v, pan });
        else this._tone({ when: t, freq: 120 + Math.random() * 30, dur: 0.04, type: 'sine', gain: 0.008 * v, pan });
        break;
      }
      case 'door':
        this._riser(t, 62, 118, 0.55, 0.022 * v, pan, 0.25);
        this._noise({ when: t, dur: 0.55, gain: 0.05 * v, type: 'bandpass', freq: 420, endFreq: 1500, q: 1.3, pan });
        this._thud(t + 0.32, 88, 0.05 * v, pan);
        this._noise({ when: t + 0.4, dur: 0.12, gain: 0.02 * v, type: 'highpass', freq: 1800, pan });
        break;
      case 'locked':
        this._noise({ when: t, dur: 0.035, gain: 0.02 * v, type: 'highpass', freq: 2400, pan });
        this._chime(t + 0.02, 1720, 0.012 * v, pan, 0.2, 0.35);
        this._chime(t + 0.12, 1460, 0.01 * v, pan, 0.2, 0.3);
        this._thud(t + 0.06, 116, 0.02 * v, pan);
        break;
      case 'terminal': {
        for (let i = 0; i < 7; i++) {
          this._tone({
            when: t + i * 0.028 + Math.random() * 0.01,
            freq: 900 + Math.random() * 1400,
            dur: 0.018,
            type: 'square',
            gain: 0.008 * v,
            pan: pan + (Math.random() * 0.2 - 0.1),
          });
        }
        this._noise({ when: t, dur: 0.3, gain: 0.014 * v, type: 'bandpass', freq: 2400, endFreq: 1200, q: 0.7, pan });
        [523, 659, 880].forEach((f, i) =>
          this._tone({ when: t + 0.05 + i * 0.07, freq: f, dur: 0.12, type: 'triangle', gain: 0.018 * v, pan, send: 0.35 })
        );
        this._thud(t + 0.02, 100, 0.035 * v, pan);
        break;
      }
      case 'static':
        this._noise({ when: t, dur: 0.24, gain: 0.04 * v, type: 'bandpass', freq: 1600, endFreq: 600, q: 0.7, pan });
        break;
      case 'glitch':
        for (let i = 0; i < 3; i++) {
          this._noise({ when: t + i * 0.045, dur: 0.035, gain: 0.028 * v, type: 'bandpass', freq: 300 + i * 900, endFreq: 2000, q: 4, pan });
        }
        break;
      case 'tune':
        this._tone({ when: t, freq: 1100 + (opts.cents || 0), dur: 0.05, type: 'sine', gain: 0.014 * v, pan, send: 0.25 });
        this._tone({ when: t, freq: (1100 + (opts.cents || 0)) * 1.5, dur: 0.03, type: 'sine', gain: 0.006 * v, pan });
        this._noise({ when: t, dur: 0.02, gain: 0.004 * v, type: 'highpass', freq: 3000, pan });
        break;
      case 'scan':
        this._chime(t, 784, 0.02 * v, pan, 0.7, 1.6);
        this._tone({ when: t, freq: 1568, dur: 1.4, type: 'sine', gain: 0.008 * v, pan, send: 0.8 });
        break;
      case 'pulse':
        this._thud(t, 62, 0.07 * v, pan, 0.1);
        this._tone({ when: t, freq: 186, endFreq: 220, dur: 0.18, type: 'sine', gain: 0.02 * v, pan, send: 0.15 });
        break;
      case 'lock':
        this._noise({ when: t, dur: 0.025, gain: 0.022 * v, type: 'highpass', freq: 2600, pan });
        this._chime(t + 0.01, 659, 0.025 * v, pan, 0.5, 0.9);
        this._thud(t + 0.02, 104, 0.035 * v, pan);
        break;
      case 'release':
        this._noise({ when: t, dur: 0.3, gain: 0.018 * v, type: 'bandpass', freq: 1200, endFreq: 300, q: 0.7, pan });
        this._chime(t, 392, 0.018 * v, pan, 0.5, 1.4);
        break;
      case 'filterOn':
        this._noise({ when: t, dur: 0.25, gain: 0.035 * v, type: 'bandpass', freq: 300, endFreq: 2400, q: 2.6, pan, send: 0.2 });
        this._tone({ when: t + 0.02, freq: 220, endFreq: 520, dur: 0.22, type: 'triangle', gain: 0.018 * v, pan });
        break;
      case 'filterOff':
        this._noise({ when: t, dur: 0.25, gain: 0.03 * v, type: 'bandpass', freq: 2000, endFreq: 300, q: 2.2, pan, send: 0.2 });
        this._tone({ when: t, freq: 480, endFreq: 210, dur: 0.2, type: 'triangle', gain: 0.014 * v, pan });
        break;
      case 'phase':
        this._tone({ when: t, freq: 600 + Math.round((opts.cents || 0) * 1.5), dur: 0.035, type: 'sine', gain: 0.012 * v, pan, send: 0.2 });
        break;
      case 'beat': {
        const scale = [196, 220, 247, 294, 330, 392, 440, 494];
        const f = scale[(opts.step || 0) % scale.length] * (opts.octave || 1);
        this._tone({ when: t, freq: f, dur: 0.14, type: 'triangle', gain: 0.028 * v, pan, send: 0.25 });
        this._thud(t, f / 2, 0.025 * v, pan);
        this._noise({ when: t, dur: 0.02, gain: 0.008 * v, type: 'highpass', freq: 2500, pan });
        break;
      }
      case 'transport':
        this._noise({ when: t, dur: 0.04, gain: 0.02 * v, type: 'bandpass', freq: 800, pan });
        this._tone({ when: t, freq: 72, endFreq: 96, dur: 0.3, type: 'sawtooth', gain: 0.018 * v, cutoff: 420, pan });
        break;
      case 'record':
        this._noise({ when: t, dur: 0.14, gain: 0.015 * v, type: 'bandpass', freq: 2600, endFreq: 900, q: 0.6, pan });
        this._chime(t + 0.05, 784, 0.012 * v, pan, 0.4, 0.8);
        break;
      case 'solve': {
        this.duck(0.55, 1.4);
        [523, 659, 784, 988].forEach((f, i) => {
          this._tone({ when: t + i * 0.085, freq: f, dur: 0.5, type: 'triangle', gain: 0.033 * v, pan, send: 0.45 });
          this._tone({ when: t + i * 0.085, freq: f / 2, dur: 0.6, type: 'sine', gain: 0.02 * v, pan });
        });
        this._thud(t, 70, 0.06 * v, pan);
        this._noise({ when: t, dur: 0.8, gain: 0.012 * v, type: 'bandpass', freq: 1800, endFreq: 500, q: 0.6, pan, send: 0.4 });
        break;
      }
      case 'restore': {
        this.duck(0.35, 2.8);
        this._riser(t, 48, 96, 1.1, 0.03 * v, pan, 0.4);
        this._thud(t + 0.2, 62, 0.08 * v, pan);
        this._thud(t + 0.55, 55, 0.075 * v, pan);
        [262, 392, 523, 659].forEach((f, i) => {
          this._tone({ when: t + 0.55 + i * 0.12, freq: f, dur: 2.2, type: 'sine', gain: 0.026 * v, pan, send: 0.8 });
        });
        this._chime(t + 0.9, 1046, 0.016 * v, pan, 0.85, 2.2);
        this._noise({ when: t + 0.1, dur: 1.8, gain: 0.016 * v, type: 'bandpass', freq: 600, endFreq: 2400, q: 0.5, pan, send: 0.6 });
        break;
      }
      case 'resonance': {
        [55, 82.5, 110, 164.8].forEach((f, i) => {
          const osc = this.ctx.createOscillator();
          osc.type = i % 2 ? 'triangle' : 'sine';
          osc.frequency.value = f;
          osc.detune.value = i * 3 - 4;
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 420;
          filter.Q.value = 0.7;
          const env = this.ctx.createGain();
          env.gain.setValueAtTime(0.0001, t);
          env.gain.linearRampToValueAtTime((0.028 * v) / (1 + i * 0.4), t + 1.2);
          env.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
          osc.connect(filter);
          filter.connect(env);
          this._route(env, pan, 0.6);
          osc.start(t);
          osc.stop(t + 3.7);
        });
        this._noise({ when: t, dur: 3.2, gain: 0.012 * v, type: 'bandpass', freq: 300, endFreq: 1400, q: 0.5, pan, send: 0.5, attack: 0.8 });
        break;
      }
      case 'discovery': {
        this.duck(0.45, 2.2);
        this._tone({ when: t, freq: 55, endFreq: 44, dur: 1.4, type: 'sawtooth', gain: 0.06 * v, cutoff: 230, pan });
        this._riser(t, 120, 240, 0.7, 0.012 * v, pan, 0.5);
        this._chime(t + 0.12, 784, 0.015 * v, pan, 0.8, 2.0);
        this._tone({ when: t + 0.3, freq: 1174, dur: 1.8, type: 'sine', gain: 0.012 * v, pan, send: 0.9 });
        this._noise({ when: t + 0.1, dur: 1.4, gain: 0.01 * v, type: 'bandpass', freq: 2400, endFreq: 500, q: 0.6, pan, send: 0.7 });
        break;
      }
      case 'power':
        this._riser(t, 42, 88, 0.9, 0.032 * v, pan, 0.3);
        this._noise({ when: t + 0.1, dur: 0.55, gain: 0.02 * v, type: 'bandpass', freq: 800, endFreq: 300, q: 0.8, pan });
        [0, 0.18, 0.36].forEach((d) => this._noise({ when: t + 0.6 + d, dur: 0.03, gain: 0.02 * v, type: 'highpass', freq: 2200, pan }));
        this._tone({ when: t + 0.7, freq: 220, endFreq: 330, dur: 0.3, type: 'triangle', gain: 0.02 * v, pan });
        break;
      case 'wake':
        this._riser(t, 36, 72, 2.2, 0.028 * v, pan, 0.5);
        for (let i = 0; i < 5; i++) this._noise({ when: t + 0.4 + i * 0.28, dur: 0.04, gain: 0.022 * v, type: 'highpass', freq: 1900, pan });
        this._chime(t + 1.2, 523, 0.012 * v, pan, 0.8, 2.4);
        break;
      case 'hint':
        this._tone({ when: t, freq: 880, dur: 0.06, type: 'sine', gain: 0.022 * v, pan });
        this._tone({ when: t + 0.07, freq: 1174, dur: 0.06, type: 'sine', gain: 0.02 * v, pan });
        this._tone({ when: t + 0.14, freq: 1568, dur: 0.12, type: 'sine', gain: 0.016 * v, pan, send: 0.4 });
        this._tone({ when: t, freq: 220, endFreq: 330, dur: 0.18, type: 'sine', gain: 0.012 * v, pan });
        break;
      case 'type':
        this._noise({ when: t, dur: 0.012, gain: 0.01 * v, type: 'highpass', freq: 2600, pan });
        break;
      case 'save':
        this._chime(t, 523, 0.014 * v, pan, 0.4, 0.8);
        this._chime(t + 0.12, 784, 0.012 * v, pan, 0.5, 1.1);
        break;
      case 'objective':
        this._tone({ when: t, freq: 392, endFreq: 523, dur: 0.2, type: 'triangle', gain: 0.024 * v, pan, send: 0.3 });
        this._chime(t + 0.14, 784, 0.01 * v, pan, 0.35, 0.7);
        break;
      case 'alarm':
        this._tone({ when: t, freq: 540, endFreq: 410, dur: 0.28, type: 'square', gain: 0.02 * v, cutoff: 1100, pan });
        this._tone({ when: t + 0.32, freq: 540, endFreq: 410, dur: 0.28, type: 'square', gain: 0.02 * v, cutoff: 1100, pan });
        break;
      case 'ending':
        this._tone({ when: t, freq: 65, dur: 3.2, type: 'sine', gain: 0.07 * v, pan });
        [392, 523, 587, 784].forEach((f, i) =>
          this._tone({ when: t + 0.15 + i * 0.2, freq: f, dur: 2.6, type: 'sine', gain: 0.02 * v, pan, send: 0.7 })
        );
        this._noise({ when: t, dur: 2.4, gain: 0.01 * v, type: 'bandpass', freq: 1800, endFreq: 400, q: 0.6, pan, send: 0.8, attack: 0.6 });
        break;
      case 'sonar':
        this._chime(t, 740, 0.02 * v, pan, 0.95, 2.2);
        this._tone({ when: t, freq: 370, dur: 1.8, type: 'sine', gain: 0.01 * v, pan, send: 0.95 });
        break;
      case 'creak':
        this._noise({ when: t, dur: 0.7, gain: 0.014 * v, type: 'bandpass', freq: 180, endFreq: 260, q: 2.2, pan, attack: 0.2 });
        this._noise({ when: t + 0.15, dur: 0.4, gain: 0.006 * v, type: 'bandpass', freq: 520, endFreq: 340, q: 3, pan });
        break;
      case 'clank':
        this._chime(t, 240, 0.007 * v, pan, 0.5, 0.7);
        this._noise({ when: t, dur: 0.06, gain: 0.014 * v, type: 'lowpass', freq: 900, pan });
        this._thud(t, 70, 0.012 * v, pan);
        break;
      case 'ambientPing':
        this._chime(t, 1320, 0.005 * v, pan, 0.9, 1.6);
        break;
      case 'data':
        for (let i = 0; i < 4; i++) {
          this._tone({ when: t + i * 0.03, freq: 1200 + Math.random() * 1800, dur: 0.014, type: 'square', gain: 0.004 * v, pan });
        }
        break;
      default:
        break;
    }
  }

  // ---- machine speech -----------------------------------------------------
  // PIP's voice uses one machine timbre in both modes: a flat, quantised pitch
  // grid, hard-gated syllables, metallic upper partials, consonant noise bursts
  // and a low chassis carrier. Nothing glides or breathes on purpose, so the
  // line reads as hardware instead of a person reading text.
  _robotWords(text, limit = 48) {
    return String(text || '')
      .toUpperCase()
      .replace(/[^A-Z0-9 ]+/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, limit);
  }

  _robotPitch(mood, step) {
    const base = {
      talk: 118, curious: 136, think: 96, surprise: 154, worry: 88,
      happy: 146, proud: 126, alert: 150, sad: 82, excited: 152,
      idle: 112, sleep: 78,
    }[mood] || 118;
    // Stepped semitone ladder: the register jumps, it never slides.
    const semis = [0, 2, 0, 4, 2, 0, 3, 2, 5, 2];
    return base * Math.pow(2, semis[step % semis.length] / 12);
  }

  _robotSyllables(word) {
    const out = [];
    const re = /[AEIOUY]+/g;
    let last = 0;
    let m;
    while ((m = re.exec(word))) {
      out.push({ onset: word.slice(last, m.index), vowel: m[0], coda: '' });
      last = m.index + m[0].length;
    }
    if (out.length) out[out.length - 1].coda = word.slice(last);
    else out.push({ onset: word, vowel: '', coda: '' });
    return out.slice(0, 4);
  }

  // Consonants are the part that makes machine speech read as words, so each
  // one gets its own short burst instead of being skipped.
  _robotConsonant(onset, t, pitch, v, pan) {
    const letters = String(onset || '').replace(/[^A-Z]/g, '');
    const count = Math.min(2, letters.length);
    for (let i = 0; i < count; i++) {
      const ch = letters[i];
      const at = t + i * 0.028;
      if (/[SZXC]/.test(ch)) {
        this._noise({ when: at, dur: 0.05, gain: 0.008 * v, type: 'highpass', freq: 3600 + i * 900, q: 1.5, pan });
        this._tone({ when: at, freq: 5600, dur: 0.025, type: 'sine', gain: 0.0016 * v, pan });
      } else if (/[PTK]/.test(ch)) {
        this._noise({ when: at, dur: 0.018, gain: 0.009 * v, type: 'bandpass', freq: 850 + i * 320, q: 1.2, pan });
        this._tone({ when: at, freq: 170, endFreq: 118, dur: 0.035, type: 'sine', gain: 0.0045 * v, pan });
      } else if (/[BDG]/.test(ch)) {
        this._noise({ when: at, dur: 0.022, gain: 0.006 * v, type: 'bandpass', freq: 420, q: 1.8, pan });
        this._tone({ when: at, freq: pitch * 0.5, dur: 0.05, type: 'square', gain: 0.005 * v, cutoff: 400, pan });
      } else if (/[FVH]/.test(ch)) {
        this._noise({ when: at, dur: 0.045, gain: 0.0055 * v, type: 'bandpass', freq: 1500 + i * 800, q: 2, pan });
      } else if (/[MN]/.test(ch)) {
        this._tone({ when: at, freq: pitch * 0.75, dur: 0.05, type: 'sine', gain: 0.007 * v, pan, send: 0.1 });
      } else if (/[RLWJ]/.test(ch)) {
        this._tone({ when: at, freq: pitch * 1.5, dur: 0.035, type: 'triangle', gain: 0.005 * v, pan });
      } else {
        this._noise({ when: at, dur: 0.02, gain: 0.005 * v, type: 'bandpass', freq: 1200, q: 1.5, pan });
      }
    }
  }

  _robotVowel(vowel, pitch, t, dur, v, pan) {
    const ctx = this.ctx;
    if (!ctx) return;
    const forms = {
      A: [730, 1090], E: [530, 1840], I: [270, 2290],
      O: [570, 840], U: [300, 870], Y: [300, 1800],
    };
    const f = forms[vowel[0]] || forms.A;
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.setValueAtTime(pitch, t + dur);

    const sub = ctx.createOscillator();
    sub.type = 'square';
    sub.frequency.setValueAtTime(pitch * 0.5, t);
    const subGain = ctx.createGain();
    subGain.gain.value = 0.25;
    const subCut = ctx.createBiquadFilter();
    subCut.type = 'lowpass';
    subCut.frequency.value = 320;
    sub.connect(subCut);
    subCut.connect(subGain);

    // ring modulation across the tone: the classic machine chatter
    const trem = ctx.createGain();
    trem.gain.value = 0.78;
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 31 + (vowel.charCodeAt(0) % 9);
    const lfoAmt = ctx.createGain();
    lfoAmt.gain.value = 0.22;
    lfo.connect(lfoAmt);
    lfoAmt.connect(trem.gain);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(0.012 * v, t + 0.005);
    env.gain.setValueAtTime(0.012 * v, t + dur * 0.78);
    env.gain.linearRampToValueAtTime(0.0001, t + dur);

    for (const [freq, q, level] of [[f[0], 6, 1], [f[1], 9, 0.5], [2600, 14, 0.22]]) {
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = freq;
      band.Q.value = q;
      const gain = ctx.createGain();
      gain.gain.value = level;
      osc.connect(band);
      band.connect(gain);
      gain.connect(trem);
    }
    subGain.connect(trem);
    trem.connect(env);
    this._route(env, pan, 0.1);

    osc.start(t);
    sub.start(t);
    lfo.start(t);
    osc.stop(t + dur + 0.02);
    sub.stop(t + dur + 0.02);
    lfo.stop(t + dur + 0.02);
  }

  // Render a line of text as machine syllables: consonants become noise bursts,
  // vowels become gated formant tones on the stepped pitch grid.
  pipSay(text, mood = 'talk', opts = {}) {
    if (!this.ctx || !this.available || this._muted) return;
    if (this.ctx.state !== 'running' || this.settings.sfx <= 0.001) return;
    const words = this._robotWords(text);
    if (!words.length) return;
    const v = opts.volume == null ? 0.85 : opts.volume;
    const pan = opts.pan || 0;
    const t0 = this.ctx.currentTime + 0.015;
    let t = t0;
    let step = 0;

    for (const word of words) {
      for (const syl of this._robotSyllables(word)) {
        if (t - t0 > 4.4) break;
        const pitch = this._robotPitch(mood, step);
        if (syl.onset) this._robotConsonant(syl.onset, t, pitch, v, pan);
        const lead = syl.onset ? 0.02 : 0;
        if (syl.vowel) {
          const dur = 0.06 + Math.min(0.05, syl.vowel.length * 0.024);
          this._robotVowel(syl.vowel, pitch, t + lead, dur, v, pan);
          t += lead + dur;
        } else {
          t += lead + 0.03;
        }
        if (syl.coda) {
          this._robotConsonant(syl.coda, t, pitch, v, pan);
          t += 0.045;
        }
        t += 0.012;
        step += 1;
      }
      t += 0.05;
      if (t - t0 > 4.4) break;
    }

    const total = Math.max(0.35, t - t0);
    // chassis carrier: a low filtered buzz running under the whole line
    const hum = this.ctx.createOscillator();
    hum.type = 'square';
    hum.frequency.value = 57;
    const humCut = this.ctx.createBiquadFilter();
    humCut.type = 'lowpass';
    humCut.frequency.value = 240;
    humCut.Q.value = 3;
    const humEnv = this.ctx.createGain();
    humEnv.gain.setValueAtTime(0.0001, t0);
    humEnv.gain.linearRampToValueAtTime(0.0055 * v, t0 + 0.05);
    humEnv.gain.setValueAtTime(0.0055 * v, t0 + total * 0.8);
    humEnv.gain.linearRampToValueAtTime(0.0001, t0 + total);
    hum.connect(humCut);
    humCut.connect(humEnv);
    this._route(humEnv, pan, 0);
    hum.start(t0);
    hum.stop(t0 + total + 0.02);

    // intercom keying clicks on open and close
    this._noise({ when: t0, dur: 0.02, gain: 0.004 * v, type: 'highpass', freq: 2800, pan });
    this._noise({ when: t0 + total, dur: 0.03, gain: 0.003 * v, type: 'highpass', freq: 2400, pan });
  }

  // Machine layer played underneath the platform voice: stepped carrier ticks
  // per word plus a low chassis buzz, so real words still read as a machine.
  pipUnder(text, mood = 'talk', opts = {}) {
    this.pipUnderStop();
    if (!this.ctx || !this.available || this._muted) return;
    if (this.ctx.state !== 'running' || this.settings.sfx <= 0.001) return;
    const words = this._robotWords(text, 40);
    if (!words.length) return;
    const ctx = this.ctx;
    const v = opts.volume == null ? 0.6 : opts.volume;
    const pan = opts.pan || 0;
    const t0 = ctx.currentTime + 0.01;
    const total = Math.max(0.5, words.reduce((sum, w) => sum + 0.11 + Math.min(0.4, w.length * 0.05), 0));
    const bus = ctx.createGain();
    bus.gain.value = 1;
    bus.connect(this.sfxBus);
    const nodes = [];

    const carrier = ctx.createOscillator();
    carrier.type = 'square';
    carrier.frequency.value = 61;
    const cut = ctx.createBiquadFilter();
    cut.type = 'lowpass';
    cut.frequency.value = 300;
    cut.Q.value = 3.5;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(0.005 * v, t0 + 0.06);
    env.gain.setValueAtTime(0.005 * v, t0 + total * 0.85);
    env.gain.linearRampToValueAtTime(0.0001, t0 + total);
    const ring = ctx.createOscillator();
    ring.type = 'sine';
    ring.frequency.value = 26;
    const ringAmt = ctx.createGain();
    ringAmt.gain.value = 0.0035 * v;
    ring.connect(ringAmt);
    ringAmt.connect(env.gain);
    carrier.connect(cut);
    cut.connect(env);
    env.connect(bus);
    carrier.start(t0);
    ring.start(t0);
    carrier.stop(t0 + total + 0.02);
    ring.stop(t0 + total + 0.02);
    nodes.push(carrier, ring);

    let t = t0 + 0.03;
    words.forEach((word, wi) => {
      const dur = 0.09 + Math.min(0.3, word.length * 0.035);
      const pitch = this._robotPitch(mood, wi) * 0.5;
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(pitch, t);
      const band = ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 640 + (wi % 3) * 280;
      band.Q.value = 2.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.0055 * v, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(band);
      band.connect(g);
      g.connect(bus);
      osc.start(t);
      osc.stop(t + dur + 0.02);
      nodes.push(osc);
      this._noise({ when: t, dur: 0.014, gain: 0.0032 * v, type: 'highpass', freq: 3000, pan });
      t += dur + 0.05;
    });

    this._underBus = bus;
    this._underNodes = nodes;
  }

  pipUnderStop() {
    const nodes = this._underNodes;
    const bus = this._underBus;
    this._underNodes = null;
    this._underBus = null;
    if (!bus || !this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(0, now, 0.02);
    } catch {
      /* bus already gone */
    }
    if (nodes) {
      nodes.forEach((n) => {
        try {
          n.stop(now + 0.12);
        } catch {
          /* already stopped */
        }
      });
    }
  }

  pipVoice(mood = 'talk', opts = {}) {
    if (!this.ctx || !this.available || this._muted) return;
    if (this.ctx.state !== 'running' || this.settings.sfx <= 0.001) return;
    const base = { talk: 142, curious: 178, think: 112, surprise: 218, worry: 98, happy: 190, idle: 132 }[mood] || 142;
    const step = opts.step || 0;
    const t = this.ctx.currentTime + (opts.delay || 0);
    const pan = opts.pan || 0;
    const v = opts.volume == null ? 0.9 : opts.volume;

    // Robotic vocal tract: 3 formant bands that glide to simulate syllables.
    const formants = mood === 'surprise' ? [900, 1600, 2600]
      : mood === 'worry' ? [420, 900, 1600]
      : mood === 'happy' ? [700, 1400, 2400]
      : mood === 'think' ? [500, 1100, 2000]
      : mood === 'curious' ? [600, 1300, 2200]
      : [550, 1200, 2100];

    const syllableDur = 0.055;
    const syllables = 2 + (step % 3);
    const jitter = Math.sin(step * 1.73) * 0.05;

    for (let s = 0; s < syllables; s++) {
      const st = t + s * syllableDur;
      const pitch = Math.max(70, base * (1 + jitter + Math.sin(s * 1.3) * 0.08));
      const osc = this.ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(pitch, st);
      osc.frequency.exponentialRampToValueAtTime(Math.max(55, pitch * 0.78), st + syllableDur * 0.9);

      // Formant filter glide
      const f = formants[s % formants.length];
      const formant = this.ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.frequency.setValueAtTime(f * 0.8, st);
      formant.frequency.exponentialRampToValueAtTime(f * 1.25, st + syllableDur * 0.9);
      formant.Q.value = 3.6;

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, st);
      env.gain.linearRampToValueAtTime(0.014 * v, st + 0.004);
      env.gain.exponentialRampToValueAtTime(0.0001, st + syllableDur);

      osc.connect(formant);
      formant.connect(env);
      this._route(env, pan, 0.12);
      osc.start(st);
      osc.stop(st + syllableDur + 0.01);

      // Consonant burst (plosive noise) at syllable start
      if (s % 2 === 0) {
        this._noise({
          when: st,
          dur: 0.012,
          gain: 0.0035 * v,
          type: 'highpass',
          freq: 3200,
          pan,
        });
      }
    }

    // Breath tail
    this._noise({
      when: t + syllables * syllableDur,
      dur: 0.06,
      gain: 0.002 * v,
      type: 'highpass',
      freq: 4000,
      pan,
    });
  }
}
