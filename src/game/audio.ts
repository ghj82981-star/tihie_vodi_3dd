import { FishRarity } from './types';

class CozyAudio {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private ambientGain: GainNode | null = null;
  private ambientRunning = false;
  private lastReelTick = 0;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled && this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12);
    } else if (enabled && this.ambientGain && this.ctx) {
      this.ambientGain.gain.setTargetAtTime(0.032, this.ctx.currentTime, 0.25);
    }
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.ambientRunning) {
      this.startAmbientWater();
    }
    return this.ctx;
  }

  unlock() {
    this.ensureContext();
  }

  private startAmbientWater() {
    if (!this.ctx || this.ambientRunning) return;
    this.ambientRunning = true;
    try {
      const bufferSize = this.ctx.sampleRate * 3;
      const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Soft brownian noise for gentle lakeside hush
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.5;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 380;

      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.18;
      lfoGain.gain.value = 140;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();

      const gain = this.ctx.createGain();
      gain.gain.value = this.enabled ? 0.032 : 0;
      this.ambientGain = gain;

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start();
    } catch {
      this.ambientRunning = false;
    }
  }

  playCast() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(120, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.29);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playSplash(intensity = 0.6) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Bubble plop
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220 + intensity * 120, now);
    osc.frequency.exponentialRampToValueAtTime(540 + intensity * 180, now + 0.09);
    og.gain.setValueAtTime(0.001, now);
    og.gain.linearRampToValueAtTime(0.11 * intensity, now + 0.015);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(og).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    // Filtered noise splash burst
    const len = Math.floor(ctx.sampleRate * 0.24);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 950 + intensity * 600;
    filter.Q.value = 0.8;
    const ng = ctx.createGain();
    ng.gain.value = 0.12 * intensity;
    src.connect(filter).connect(ng).connect(ctx.destination);
    src.start(now);
  }

  playBiteAlert() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [587.33, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      g.gain.setValueAtTime(0.001, now + i * 0.065);
      g.gain.linearRampToValueAtTime(0.12, now + i * 0.065 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.18);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.2);
    });
    this.playSplash(0.8);
  }

  playReelTick(tension: number) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const nowMs = performance.now();
    const minInterval = Math.max(45, 115 - tension * 55);
    if (nowMs - this.lastReelTick < minInterval) return;
    this.lastReelTick = nowMs;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420 + tension * 460, now);
    g.gain.setValueAtTime(0.025, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  }

  playStoneHit(shatter = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Metallic pickaxe ring
    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = 'triangle';
    ring.frequency.setValueAtTime(shatter ? 1420 : 1180 + Math.random() * 240, now);
    ring.frequency.exponentialRampToValueAtTime(shatter ? 460 : 620, now + (shatter ? 0.22 : 0.09));
    rg.gain.setValueAtTime(0.001, now);
    rg.gain.linearRampToValueAtTime(shatter ? 0.16 : 0.1, now + 0.008);
    rg.gain.exponentialRampToValueAtTime(0.001, now + (shatter ? 0.25 : 0.11));
    ring.connect(rg).connect(ctx.destination);
    ring.start(now);
    ring.stop(now + (shatter ? 0.26 : 0.12));

    // Rock crunch noise
    const dur = shatter ? 0.34 : 0.12;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.32));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = shatter ? 1300 : 880;
    const ng = ctx.createGain();
    ng.gain.value = shatter ? 0.22 : 0.14;
    src.connect(filter).connect(ng).connect(ctx.destination);
    src.start(now);
  }

  playDrown() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Deep descending plunge
    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(160, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 2.4);
    sg.gain.setValueAtTime(0.001, now);
    sg.gain.linearRampToValueAtTime(0.24, now + 0.18);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
    sub.connect(sg).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 2.7);

    // Muffled underwater bubbles
    for (let i = 0; i < 6; i++) {
      const t = now + 0.25 + i * 0.34;
      const b = ctx.createOscillator();
      const bg = ctx.createGain();
      b.type = 'sine';
      b.frequency.setValueAtTime(210 + i * 35, t);
      b.frequency.exponentialRampToValueAtTime(480 + i * 40, t + 0.14);
      bg.gain.setValueAtTime(0.001, t);
      bg.gain.linearRampToValueAtTime(0.08, t + 0.02);
      bg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      b.connect(bg).connect(ctx.destination);
      b.start(t);
      b.stop(t + 0.17);
    }
  }

  playWolfGrowl(bite = false) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = bite ? 0.28 : 0.42;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(bite ? 135 : 92, now);
    osc.frequency.exponentialRampToValueAtTime(bite ? 48 : 64, now + dur);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(bite ? 520 : 340, now);

    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(bite ? 0.18 : 0.12, now + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);

    osc.connect(filter).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);

    if (bite) {
      const nLen = Math.floor(ctx.sampleRate * 0.12);
      const buf = ctx.createBuffer(1, nLen, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (nLen * 0.22));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const ng = ctx.createGain();
      ng.gain.value = 0.22;
      src.connect(ng).connect(ctx.destination);
      src.start(now);
    }
  }

  playAnglerAttack(phase: 'leap' | 'bite') {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (phase === 'leap') {
      // Massive water breach + deep abyssal roar
      const sub = ctx.createOscillator();
      const sg = ctx.createGain();
      sub.type = 'sawtooth';
      sub.frequency.setValueAtTime(58, now);
      sub.frequency.exponentialRampToValueAtTime(145, now + 0.28);
      sub.frequency.exponentialRampToValueAtTime(42, now + 0.92);
      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(260, now);
      flt.frequency.linearRampToValueAtTime(620, now + 0.25);
      flt.frequency.exponentialRampToValueAtTime(140, now + 0.92);
      sg.gain.setValueAtTime(0.001, now);
      sg.gain.linearRampToValueAtTime(0.24, now + 0.08);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.96);
      sub.connect(flt).connect(sg).connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 1.0);

      // Splash burst
      const sLen = Math.floor(ctx.sampleRate * 0.55);
      const buf = ctx.createBuffer(1, sLen, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < sLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sLen * 0.35));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 680;
      const ng = ctx.createGain();
      ng.gain.value = 0.24;
      src.connect(bp).connect(ng).connect(ctx.destination);
      src.start(now);
    } else {
      // Violent snapping jaw crunch + low stomach thump
      const crunchLen = Math.floor(ctx.sampleRate * 0.26);
      const buf = ctx.createBuffer(1, crunchLen, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < crunchLen; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (crunchLen * 0.16));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1600, now);
      lp.frequency.exponentialRampToValueAtTime(180, now + 0.25);
      const ng = ctx.createGain();
      ng.gain.value = 0.36;
      src.connect(lp).connect(ng).connect(ctx.destination);
      src.start(now);

      const thump = ctx.createOscillator();
      const tg = ctx.createGain();
      thump.type = 'sine';
      thump.frequency.setValueAtTime(118, now);
      thump.frequency.exponentialRampToValueAtTime(28, now + 0.55);
      tg.gain.setValueAtTime(0.32, now);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      thump.connect(tg).connect(ctx.destination);
      thump.start(now);
      thump.stop(now + 0.6);
    }
  }

  playCatch(rarity: FishRarity) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const chords: Record<FishRarity, number[]> = {
      common: [523.25, 659.25],
      uncommon: [523.25, 659.25, 783.99],
      rare: [523.25, 659.25, 783.99, 1046.5],
      epic: [440, 554.37, 659.25, 880, 1108.73],
      legendary: [392, 493.88, 587.33, 783.99, 987.77, 1174.66],
      secret: [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66, 1479.98],
    };
    chords[rarity].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = rarity === 'secret' || rarity === 'legendary' || rarity === 'epic' ? 'triangle' : 'sine';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  playEscape() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.25);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 600;
    osc.connect(f).connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playDig() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135 + Math.random() * 45, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.09);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playPlace() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260 + Math.random() * 40, now);
    osc.frequency.exponentialRampToValueAtTime(150, now + 0.07);
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  playCoin() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.035);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  playThunder() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 1.45);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const env = Math.sin(Math.min(1, i / (len * 0.12)) * Math.PI * 0.5) * Math.pow(1 - i / len, 1.4);
      last = (last + 0.08 * (Math.random() * 2 - 1)) / 1.08;
      ch[i] = last * 5.2 * env;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(190, now);
    f.frequency.exponentialRampToValueAtTime(65, now + 1.35);
    const g = ctx.createGain();
    g.gain.value = 0.28;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(now);
  }

  playSizzle() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.38);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.55));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'highpass';
    f.frequency.value = 2600;
    const g = ctx.createGain();
    g.gain.value = 0.08;
    src.connect(f).connect(g).connect(ctx.destination);
    src.start(now);
  }

  playHarvest() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(g).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  playIceDrill() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.42);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const mod = 0.65 + 0.35 * Math.sin(i * 0.045);
      ch[i] = (Math.random() * 2 - 1) * mod * Math.exp(-i / (len * 0.9));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1150, now);
    bp.frequency.linearRampToValueAtTime(2100, now + 0.4);
    bp.Q.value = 1.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
    src.connect(bp).connect(g).connect(ctx.destination);
    src.start(now);
  }
}

export const audio = new CozyAudio();
