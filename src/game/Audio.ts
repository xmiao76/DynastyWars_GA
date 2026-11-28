/** Original synthesized SFX + stage/boss music. No external assets. Starts after user gesture. */
export class GameAudio {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  musicGain: GainNode | null = null;
  muted = false;
  musicTimer: number | null = null;
  mode: 'stage' | 'boss' | null = null;
  step = 0;
  unlocked = false;

  unlock() {
    if (this.unlocked) { if (this.ctx?.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 0.8;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.34;
      this.musicGain.connect(this.master);
      this.unlocked = true;
    } catch { /* audio unavailable — game still runs */ }
  }
  setMuted(m: boolean) {
    this.muted = m;
    if (this.master && this.ctx) this.master.gain.setValueAtTime(m ? 0 : 0.8, this.ctx.currentTime);
  }
  private env(node: AudioNode, t0: number, a: number, peak: number, d: number) {
    const g = this.ctx!.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.001, peak), t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
    node.connect(g); g.connect(this.master!);
  }
  private tone(freq: number, type: OscillatorType, dur: number, vol = 0.3, slide = 0) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
    this.env(o, t0, 0.005, vol, dur);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }
  private noise(dur: number, vol = 0.3, low = 400, high = 4000) {
    if (!this.ctx || !this.master) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource(); src.buffer = buf;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = (low + high) / 2; f.Q.value = 0.8;
    src.connect(f); this.env(f, t0, 0.004, vol, dur);
    src.start(t0);
  }
  swing() { this.tone(320, 'sawtooth', 0.09, 0.12, -180); this.noise(0.08, 0.10, 1200, 5000); }
  hit() { this.noise(0.12, 0.32, 200, 1800); this.tone(140, 'square', 0.10, 0.20, -60); }
  heavy() { this.noise(0.22, 0.4, 120, 1200); this.tone(90, 'square', 0.22, 0.30, -40); }
  block() { this.tone(700, 'square', 0.06, 0.12, 200); }
  arrow() { this.noise(0.10, 0.12, 2500, 7000); }
  volley() { this.tone(520, 'square', 0.14, 0.16, 260); setTimeout(() => this.tone(660, 'square', 0.14, 0.16, 260), 110); }
  explosion() { this.noise(0.6, 0.5, 80, 900); this.tone(60, 'sine', 0.5, 0.4, -20); }
  mastCrack() { this.noise(0.4, 0.4, 300, 2500); this.tone(180, 'sawtooth', 0.35, 0.25, -120); }
  pickup() { this.tone(660, 'sine', 0.10, 0.22, 220); setTimeout(() => this.tone(880, 'sine', 0.12, 0.22), 90); }
  grab() { this.noise(0.08, 0.18, 300, 1200); }
  roar() { this.tone(110, 'sawtooth', 0.5, 0.3, 60); this.noise(0.4, 0.2, 150, 800); }
  ui() { this.tone(520, 'sine', 0.07, 0.15); }
  defeat() { this.tone(220, 'sawtooth', 0.5, 0.25, -160); }
  victory() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 'triangle', 0.22, 0.25), i * 130)); }
  startMusic(mode: 'stage' | 'boss') {
    if (!this.ctx) return;
    this.stopMusic();
    this.mode = mode; this.step = 0;
    const scale = mode === 'boss' ? [110, 130.8, 146.8, 164.8, 196, 220] : [146.8, 164.8, 185, 220, 246.9, 293.7];
    const stepDur = mode === 'boss' ? 0.21 : 0.26;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.muted) { this.step++; return; }
      const i = this.step % 32;
      const root = scale[i % scale.length];
      // bass + pentatonic lead + war drums
      if (i % 4 === 0) this.tone(root / 2, 'triangle', 0.3, 0.20);
      if (i % 2 === 0) this.tone(root * (i % 8 === 6 ? 1.5 : 1), 'square', 0.16, 0.045);
      if (mode === 'boss' && i % 2 === 1) this.noise(0.07, 0.10, 150, 700);
      if (i % 8 === 4) this.noise(0.12, 0.13, 800, 4000);
      this.step++;
    }, stepDur * 1000);
  }
  stopMusic() { if (this.musicTimer !== null) { clearInterval(this.musicTimer); this.musicTimer = null; } }
}
export const audio = new GameAudio();
