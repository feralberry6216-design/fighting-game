// WebAudio synthesis only — no audio files. All sounds are built from
// oscillators and filtered noise, and the music is a small bassline loop.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicOn = false;
    this.step = 0;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      return true;
    } catch {
      return false;
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.ctx && this.ctx.destination) {
      // Mute by suspending the whole context; cheap and total.
      if (m) this.ctx.suspend().catch(() => {});
      else this.ctx.resume().catch(() => {});
    }
  }

  _tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain).connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* audio is cosmetic; never break the game */ }
  }

  _noise(dur, vol, filterFreq, delay = 0) {
    if (this.muted || !this.ensure()) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter).connect(gain).connect(this.ctx.destination);
      src.start(t0);
    } catch { /* cosmetic */ }
  }

  punch() { this._noise(0.09, 0.5, 900); this._tone(160, 0.12, 'sine', 0.5, 55); }
  heavy() { this._noise(0.14, 0.6, 700); this._tone(110, 0.2, 'sine', 0.6, 40); }
  block() { this._tone(880, 0.07, 'square', 0.16, 660); this._noise(0.05, 0.2, 3200); }
  whoosh() { this._noise(0.16, 0.28, 1600); }
  jump() { this._tone(280, 0.14, 'sine', 0.22, 560); }
  land() { this._noise(0.07, 0.25, 500); }
  dash() { this._noise(0.12, 0.22, 2200); }
  special() { this._tone(220, 0.3, 'sawtooth', 0.25, 880); this._noise(0.25, 0.25, 2400); }
  ko() {
    this._noise(0.5, 0.7, 420);
    this._tone(70, 0.55, 'sine', 0.7, 30);
    this._tone(140, 0.4, 'sawtooth', 0.2, 50, 0.05);
  }
  round() { this._tone(523, 0.12, 'square', 0.2); this._tone(784, 0.2, 'square', 0.2, null, 0.12); }
  select() { this._tone(660, 0.08, 'square', 0.18, 990); }
  countTick() { this._tone(440, 0.06, 'square', 0.15); }

  // Simple looping bassline: A minor-ish groove, one bar = 8 eighth notes.
  startMusic() {
    if (this.musicOn || !this.ensure()) return;
    this.musicOn = true;
    const bass = [110, 0, 110, 130.8, 98, 0, 110, 164.8];
    const playStep = () => {
      if (!this.musicOn) return;
      const f = bass[this.step % bass.length];
      if (f) this._tone(f, 0.22, 'triangle', 0.16, f * 0.98);
      if (this.step % 4 === 2) this._noise(0.04, 0.06, 5000);
      this.step++;
    };
    playStep();
    this.musicTimer = setInterval(playStep, 240);
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer) { clearInterval(this.musicTimer); this.musicTimer = null; }
  }
}
