import { load, save, clamp } from './core.js';

// ---------- audio (procedural) ----------
export const SFX = {
  ctx: null, out: null, muted: load('neontanks.muted', false), noiseBuf: null, eng: null, engGain: null, engFilt: null, nextNote: 0, step: 0, music: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {}); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const c = this.ctx = new AC();
      this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : 0.6;
      const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
      // music bus: drums straight in; bass, pads and arp go through a "duck" gain that dips on every kick
      this.music = c.createGain(); this.music.gain.value = 0.17;
      const mcomp = c.createDynamicsCompressor(); mcomp.threshold.value = -14; mcomp.ratio.value = 4;
      this.music.connect(mcomp); mcomp.connect(this.out);
      this.duck = c.createGain(); this.duck.connect(this.music);
      this.padF = c.createBiquadFilter(); this.padF.type = 'lowpass'; this.padF.frequency.value = 600; this.padF.Q.value = 6; this.padF.connect(this.duck);
      this.arpF = c.createBiquadFilter(); this.arpF.type = 'lowpass'; this.arpF.frequency.value = 3200; this.arpF.Q.value = 3; this.arpF.connect(this.duck);
      const dly = c.createDelay(1), fb = c.createGain(), wet = c.createGain(); dly.delayTime.value = 60 / 124 * 0.75; fb.gain.value = 0.32; wet.gain.value = 0.28;
      this.arpF.connect(dly); dly.connect(fb); fb.connect(dly); dly.connect(wet); wet.connect(this.music);
      const len = c.sampleRate; this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      // hover hum: a soft open fifth (root, fifth, octave) with a slow shimmer, kept low in the mix
      this.engFilt = c.createBiquadFilter(); this.engFilt.type = 'lowpass'; this.engFilt.frequency.value = 600; this.engFilt.Q.value = 0.4;
      this.engGain = c.createGain(); this.engGain.gain.value = 0;
      this.engFilt.connect(this.engGain); this.engGain.connect(this.out);
      this.eng = [[1, 'sine', 1], [1.5, 'triangle', 0.45], [2.004, 'sine', 0.25]].map(([ratio, type, vol]) => {
        const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = 55 * ratio; g.gain.value = vol;
        o.connect(g); g.connect(this.engFilt); o.start(); return { o, ratio };
      });
      const lfo = c.createOscillator(), lfoG = c.createGain(); lfo.frequency.value = 3.2; lfoG.gain.value = 0.18;
      this.engTrem = c.createGain(); this.engTrem.gain.value = 1;
      this.engGain.disconnect(); this.engGain.connect(this.engTrem); this.engTrem.connect(this.out);
      lfo.connect(lfoG); lfoG.connect(this.engTrem.gain); lfo.start();
      this.nextNote = c.currentTime + 0.1;
    } catch (e) { this.ctx = null; }
  },
  setMuted(m) { this.muted = m; save('neontanks.muted', m); if (this.out) this.out.gain.value = m ? 0 : 0.6; },
  tone(f, dur, type = 'square', vol = 0.2, slide = 0, delay = 0, dest = null) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest || this.out); o.start(t); o.stop(t + dur + 0.02);
  },
  noise(dur, vol, freq, q = 1, delay = 0, sweep = 0) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(sweep, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(g); g.connect(this.out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  },
  shoot() { this.tone(880, 0.12, 'square', 0.09, 220); this.noise(0.06, 0.08, 4000); },
  eshoot() { this.tone(420, 0.18, 'sawtooth', 0.06, 120); },
  hit() { this.noise(0.18, 0.3, 2400, 2, 0, 300); this.tone(140, 0.15, 'square', 0.1, 60); },
  boom(big) { this.noise(big ? 1.4 : 0.7, big ? 0.9 : 0.5, 1800, 1, 0, 60); this.tone(big ? 90 : 120, big ? 1 : 0.5, 'sine', 0.5, 30); },
  core() { [0, 4, 7, 12].forEach((s, i) => this.tone(660 * 2 ** (s / 12), 0.25, 'triangle', 0.16, 0, i * 0.06)); },
  pickup() { this.tone(520, 0.14, 'square', 0.1, 1040); this.tone(780, 0.16, 'triangle', 0.1, 0, 0.07); },
  gate() { [0, 3, 7, 10, 14].forEach((s, i) => this.tone(330 * 2 ** (s / 12), 0.5, 'triangle', 0.14, 0, i * 0.09)); },
  warp() { this.tone(110, 1.4, 'sawtooth', 0.18, 1760); this.noise(1.4, 0.3, 300, 4, 0, 8000); },
  clear() { [0, 7, 12, 16, 19, 24].forEach((s, i) => this.tone(440 * 2 ** (s / 12), 0.4, 'square', 0.08, 0, i * 0.1)); },
  denied() { this.tone(160, 0.12, 'square', 0.08); },
  engine(speed, on) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, k = clamp(speed / 56, 0, 1);
    // glide from A1 up toward E2 as you speed up, so it stays in key with the music
    const root = 55 * 2 ** (k * 7 / 12);
    for (const v of this.eng) v.o.frequency.setTargetAtTime(root * v.ratio, t, 0.25);
    this.engFilt.frequency.setTargetAtTime(420 + k * 700, t, 0.25);
    this.engGain.gain.setTargetAtTime(on ? 0.012 + k * 0.022 : 0, t, 0.3);
  },
  // An original four-on-the-floor loop at 124 BPM in A minor, played only while a level runs.
  // 16 bars: the pad filter slowly opens, the arpeggio joins in bars 5-12, and bar 16 drops the kick for a short build.
  note(m) { return 440 * 2 ** ((m - 69) / 12); },
  kick(t) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(155, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.13);
    g.gain.setValueAtTime(1, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(g); g.connect(this.music); o.start(t); o.stop(t + 0.45);
    const d = this.duck.gain; d.cancelScheduledValues(t); d.setValueAtTime(0.28, t); d.linearRampToValueAtTime(1, t + 0.2);
  },
  noiseHit(t, type, freq, q, vol, dur, dest) {
    const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = this.noiseBuf; f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(dest || this.music); src.start(t, Math.random() * 0.5); src.stop(t + dur + 0.02);
  },
  clap(t) { for (const o of [0, 0.011, 0.023]) this.noiseHit(t + o, 'bandpass', 1400, 1.2, 0.55, o === 0.023 ? 0.18 : 0.03); },
  synth(t, m, dur, type, vol, dest, detune = 0, attack = 0.005) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = this.note(m); o.detune.value = detune;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.setValueAtTime(vol, t + Math.max(attack, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  },
  tick(playing) {
    const c = this.ctx; if (!c || !playing) { if (c) this.nextNote = c.currentTime + 0.05; return; }
    const s16 = 60 / 124 / 4;
    // chords (root, then voicing) for a 4-bar cycle: Am9, Fmaj7, Cadd9, Gsus2 -> G
    const PROG = [
      { root: 33, pad: [57, 60, 64, 71] }, { root: 29, pad: [57, 60, 64, 65] },
      { root: 36, pad: [55, 60, 62, 64] }, { root: 31, pad: [55, 57, 62, 67] }
    ];
    const ARP = [0, 2, 1, 3, 2, 1, 3, 0, 1, 3, 2, 0, 3, 1, 2, 3];
    while (this.nextNote < c.currentTime + 0.2) {
      const step = this.step++, t = Math.max(c.currentTime + 0.005, this.nextNote);
      const st = step % 16, bar = Math.floor(step / 16) % 16, ch = PROG[bar % 4];
      const build = bar === 15;
      // drums
      if (st % 4 === 0 && !build) this.kick(t);
      if (st === 4 || st === 12) this.clap(t);
      if (build && st >= 8) this.noiseHit(t, 'highpass', 2000 + st * 500, 0.7, 0.05 + (st - 8) * 0.02, 0.1);
      if (st % 4 === 2) this.noiseHit(t, 'highpass', 7500, 0.8, 0.16, 0.11);
      else if (st % 2 === 1) this.noiseHit(t, 'highpass', 9500, 0.8, 0.05, 0.03);
      // bass: rolling offbeat eighths with an octave pop
      if (st % 4 === 2) this.synth(t, ch.root, s16 * 1.7, 'sawtooth', 0.5, this.duck);
      if (st === 7 || st === 15) this.synth(t, ch.root + 12, s16 * 0.9, 'square', 0.22, this.duck);
      if (st === 0 && bar % 2 === 1) this.synth(t, ch.root, s16 * 1.2, 'sawtooth', 0.35, this.duck);
      // filtered pad chord, swelling a little each bar
      if (st === 0) {
        for (const m of ch.pad) for (const dt of [-8, 8]) this.synth(t, m, s16 * 15, 'sawtooth', 0.045, this.padF, dt, 0.06);
        this.padF.frequency.setTargetAtTime(500 + (bar % 8) * 260 + (bar >= 8 ? 900 : 0), t, 0.8);
      }
      // arpeggio on chord tones an octave up, in the middle of the 16-bar cycle
      if (bar >= 4 && bar < 12) this.synth(t, ch.pad[ARP[st]] + 12, s16 * 0.8, 'square', 0.07, this.arpF);
      this.nextNote += s16;
    }
  }
};
