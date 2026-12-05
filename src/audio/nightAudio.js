/**
 * Pure Web Audio API Taisho Night Sakura BGM & Interactive SFX:
 * - Lush stereo Convolution Reverb
 * - 16-bar 96 BPM Hirajoshi / Miyako-bushi Taisho ballad combining:
 *   1. Koto / Shamisen plucked melody
 *   2. Shinobue / Shakuhachi breathy bamboo flute counter-melody
 *   3. Warm Taisho upright piano / harp arpeggiated chords
 *   4. Deep festival taiko pulse & soft night breeze
 * - Vintage brass tram bell, glass furin chime, and distant ukiyo-e firework launch/burst SFX
 */
export class NightAudio {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.bgmGain = null;
    this.reverbNode = null;
    this.noiseBuffer = null;
    this.enabled = false;
    this.volume = 0.75;
    this.stepTimer = null;
    this.stepIndex = 0;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.0001;

      // Stereo hall convolution reverb impulse (2.2s)
      const irLen = Math.floor(this.ctx.sampleRate * 2.2);
      const irBuf = this.ctx.createBuffer(2, irLen, this.ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = irBuf.getChannelData(ch);
        for (let i = 0; i < irLen; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / irLen, 2.6);
        }
      }
      this.reverbNode = this.ctx.createConvolver();
      this.reverbNode.buffer = irBuf;

      const wetGain = this.ctx.createGain();
      wetGain.gain.value = 0.36;
      this.reverbNode.connect(wetGain);
      wetGain.connect(this.masterGain);

      this.bgmGain.connect(this.masterGain);
      this.bgmGain.connect(this.reverbNode);

      // Shared white noise buffer for flute breath, wind, and firework bursts
      const nbLen = this.ctx.sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, nbLen, this.ctx.sampleRate);
      const nd = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < nbLen; i++) {
        nd[i] = Math.random() * 2 - 1;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.enabled && this.bgmGain && this.ctx) {
      this.bgmGain.gain.setTargetAtTime(0.55 * this.volume + 0.0001, this.ctx.currentTime, 0.15);
    }
  }

  _playKoto(freq, startTime, dur = 1.4, vel = 0.14) {
    const ctx = this.ctx;
    if (!ctx || !freq) return;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, startTime);
    osc2.frequency.setValueAtTime(freq * 2, startTime);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 6.5, startTime);
    filter.frequency.exponentialRampToValueAtTime(freq * 1.4, startTime + 0.45);

    g.gain.setValueAtTime(0.0005, startTime);
    g.gain.linearRampToValueAtTime(vel, startTime + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0005, startTime + dur);

    const g2 = ctx.createGain();
    g2.gain.value = 0.25;

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(g);
    g.connect(this.bgmGain);

    osc1.start(startTime);
    osc2.start(startTime);
    osc1.stop(startTime + dur + 0.05);
    osc2.stop(startTime + dur + 0.05);
  }

  _playFlute(freq, startTime, dur = 1.6, vel = 0.085) {
    const ctx = this.ctx;
    if (!ctx || !freq) return;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.985, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.08);

    // Subtle vibrato
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 5.2;
    lfoGain.gain.value = freq * 0.009;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0005, startTime);
    g.gain.linearRampToValueAtTime(vel, startTime + 0.16);
    g.gain.setValueAtTime(vel * 0.9, startTime + dur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0005, startTime + dur);

    // Breathy air layer
    const breath = ctx.createBufferSource();
    breath.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = freq * 2.1;
    bp.Q.value = 3.5;
    const bg = ctx.createGain();
    bg.gain.value = vel * 0.18;

    osc.connect(g);
    breath.connect(bp);
    bp.connect(bg);
    bg.connect(g);
    g.connect(this.bgmGain);

    osc.start(startTime);
    lfo.start(startTime);
    breath.start(startTime);
    osc.stop(startTime + dur + 0.06);
    lfo.stop(startTime + dur + 0.06);
    breath.stop(startTime + dur + 0.06);
  }

  _playPianoPad(freqs, startTime, dur = 2.2) {
    const ctx = this.ctx;
    if (!ctx) return;
    freqs.forEach((f, idx) => {
      const t = startTime + idx * 0.055;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0005, t);
      g.gain.linearRampToValueAtTime(0.052, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    });
  }

  _playTaiko(startTime, vel = 0.11) {
    const ctx = this.ctx;
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(102, startTime);
    osc.frequency.exponentialRampToValueAtTime(48, startTime + 0.24);
    g.gain.setValueAtTime(0.001, startTime);
    g.gain.linearRampToValueAtTime(vel, startTime + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0005, startTime + 0.45);
    osc.connect(g);
    g.connect(this.bgmGain);
    osc.start(startTime);
    osc.stop(startTime + 0.48);
  }

  setAmbientEnabled(enable) {
    this.enabled = enable;
    if (!enable) {
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25);
      }
      if (this.stepTimer) {
        clearInterval(this.stepTimer);
        this.stepTimer = null;
      }
      return;
    }

    const ctx = this._ensureContext();
    if (!ctx) return;
    this.bgmGain.gain.setTargetAtTime(0.55 * this.volume, ctx.currentTime, 0.4);

    // 16-bar D Hirajoshi / Taisho Night Sakura Melody (8th-note grid, 96 BPM -> 312.5ms/step)
    // Frequencies: D4=293.66, E4=329.63, F4=349.23, A4=440.00, Bb4=466.16, D5=587.33, E5=659.25, F5=698.46, A5=880.00
    const N = {
      _: 0,
      D4: 293.66, E4: 329.63, F4: 349.23, A4: 440.0, Bb4: 466.16,
      D5: 587.33, E5: 659.25, F5: 698.46, A5: 880.0,
    };

    const melody = [
      N.D5, N._, N.A4, N.Bb4, N.A4, N._, N.F4, N._,
      N.E4, N.F4, N.A4, N._, N.E4, N._, N.D4, N._,
      N.F4, N._, N.A4, N.D5, N.E5, N._, N.D5, N._,
      N.Bb4, N._, N.A4, N.F4, N.A4, N._, N._, N._,

      N.A5, N._, N.F5, N.E5, N.D5, N._, N.Bb4, N._,
      N.A4, N.Bb4, N.D5, N._, N.A4, N._, N.F4, N._,
      N.E4, N.F4, N.A4, N._, N.F4, N.E4, N.D4, N._,
      N.E4, N._, N.A4, N._, N.D4, N._, N._, N._,
    ];

    const chords = {
      0: [146.83, 220.0, 329.63, 349.23],  // Dm9
      8: [110.0, 220.0, 329.63, 440.0],    // A7sus4
      16: [116.54, 233.08, 349.23, 440.0], // Bbmaj7
      24: [146.83, 220.0, 349.23, 466.16], // Gm/D
      32: [146.83, 261.63, 349.23, 440.0], // Dm7
      40: [116.54, 220.0, 349.23, 587.33], // Bbmaj9
      48: [196.0, 293.66, 349.23, 466.16], // Gm7
      56: [110.0, 220.0, 329.63, 349.23],  // A7sus
    };

    const stepMs = 312.5; // 96 BPM 8th notes
    if (!this.stepTimer) {
      this.stepTimer = setInterval(() => {
        if (!this.enabled || !this.ctx) return;
        const now = this.ctx.currentTime + 0.03;
        const idx = this.stepIndex % melody.length;

        if (chords[idx]) {
          this._playPianoPad(chords[idx], now, 2.4);
        }
        if (idx % 8 === 0) {
          this._playTaiko(now, 0.10);
        } else if (idx % 8 === 6) {
          this._playTaiko(now, 0.055);
        }

        const note = melody[idx];
        if (note) {
          this._playKoto(note, now, 1.35, 0.13);
          // Bamboo flute counter-voice on bars 5-8 & sustained peaks
          if (idx >= 32 && (idx % 4 === 0 || idx === 34 || idx === 42)) {
            this._playFlute(note, now + 0.02, 1.35, 0.075);
          }
        }
        this.stepIndex++;
      }, stepMs);
    }
  }

  ringTramBell() {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const hit = (startTime) => {
      const freqs = [988, 1976, 2637];
      for (let i = 0; i < freqs.length; i++) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freqs[i], startTime);

        const amp = i === 0 ? 0.16 : 0.08 / i;
        gain.gain.setValueAtTime(0.001, startTime);
        gain.gain.exponentialRampToValueAtTime(amp, startTime + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0008, startTime + 1.15);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(startTime);
        osc.stop(startTime + 1.2);
      }
    };

    hit(now);
    hit(now + 0.22);
  }

  playChime(pitchScale = 1.0) {
    const ctx = this._ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const base = 1318.5 * pitchScale;
    for (const mul of [1, 1.505]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * mul, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.06 / mul, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 1.4);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 1.45);
    }
  }

  playFireworkLaunch() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(600, now);
    bp.frequency.exponentialRampToValueAtTime(2200, now + 0.55);
    bp.Q.value = 3.2;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.035 * this.volume, now + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0005, now + 0.6);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.65);
  }

  playFireworkBurst() {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime;
    // Soft distant festival thump
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.45);
    og.gain.setValueAtTime(0.001, now);
    og.gain.linearRampToValueAtTime(0.14 * this.volume, now + 0.012);
    og.gain.exponentialRampToValueAtTime(0.0005, now + 0.65);
    osc.connect(og);
    og.connect(this.reverbNode);
    osc.start(now);
    osc.stop(now + 0.7);

    // Gentle crackling shimmer
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1800, now);
    lp.frequency.exponentialRampToValueAtTime(420, now + 0.9);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.001, now);
    ng.gain.linearRampToValueAtTime(0.065 * this.volume, now + 0.03);
    ng.gain.exponentialRampToValueAtTime(0.0005, now + 0.95);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.reverbNode);
    src.start(now);
    src.stop(now + 1.0);
  }
}
