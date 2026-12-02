// All sound is synthesised with WebAudio: no audio files, nothing to load. Short
// oscillator blips for shots and pickups, a filtered noise burst for explosions,
// and a quiet two-bar bass-and-arpeggio loop under the game. The context opens on
// the first user gesture, as browsers require; M mutes.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicTimer = null;
    this.nextNoteAt = 0;
    this.noteIndex = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.startMusic();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, seconds, type = 'square', volume = 0.16, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + seconds);
    osc.connect(gain).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  noise(seconds, volume = 0.2, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(this.ctx.sampleRate * seconds));
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    const gain = this.ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0);
  }

  shoot() {
    this.tone(880, 0.07, 'square', 0.05, 320);
  }

  explosion(big = false) {
    this.noise(big ? 0.4 : 0.22, big ? 0.3 : 0.18);
    this.tone(big ? 160 : 220, 0.25, 'sawtooth', 0.1, 40);
  }

  pickup(multiplier) {
    const base = 520 * Math.pow(1.12, Math.min(multiplier, 8));
    this.tone(base, 0.09, 'sine', 0.14);
    this.tone(base * 1.5, 0.12, 'sine', 0.1, null, 0.04);
  }

  hurt() {
    this.tone(140, 0.35, 'sawtooth', 0.22, 45);
    this.noise(0.3, 0.22);
  }

  waveClear() {
    [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.16, 'triangle', 0.14, null, i * 0.07));
  }

  gameOver() {
    [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.15, null, i * 0.16));
  }

  // A minor-key pulse: bass on the beat, a sparse arpeggio above it, scheduled a
  // little ahead by a timer so it loops without drifting.
  startMusic() {
    const bass = [55, 55, 82.4, 55, 65.4, 55, 73.4, 98];
    const arp = [220, 261.6, 329.6, 261.6, 220, 329.6, 392, 329.6];
    const stepSeconds = 0.21;
    this.nextNoteAt = this.ctx.currentTime + 0.1;
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.muted) return;
      while (this.nextNoteAt < this.ctx.currentTime + 0.3) {
        const i = this.noteIndex % 8;
        const delay = Math.max(0, this.nextNoteAt - this.ctx.currentTime);
        this.tone(bass[i], 0.19, 'triangle', 0.11, null, delay);
        if (i % 2 === 0) this.tone(arp[i], 0.14, 'sine', 0.045, null, delay);
        this.nextNoteAt += stepSeconds;
        this.noteIndex += 1;
      }
    }, 90);
  }
}
