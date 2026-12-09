/**
 * Gestor de audio híbrido:
 * - Si cargas pistas reales (.ogg/.mp3) en public/assets/audio/, las reproduce con Phaser Sound.
 * - Mientras tanto, genera efectos suaves y cálidos con Web Audio API (desbloqueo táctil seguro).
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.lastStepTime = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone({ freq = 440, endFreq = null, type = 'sine', duration = 0.25, gain = 0.08, delay = 0 }) {
    if (this.muted) return;
    this.unlock();
    if (!this.ctx) return;

    const now = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playFootstep(surface = 'stone') {
    const now = performance.now();
    if (now - this.lastStepTime < 290) return;
    this.lastStepTime = now;
    const base = surface === 'grass' ? 115 : 175;
    this._tone({
      freq: base + Math.random() * 25,
      endFreq: 75,
      type: 'triangle',
      duration: 0.07,
      gain: 0.03
    });
  }

  playSpellSuccess() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this._tone({ freq: n, type: 'sine', duration: 0.35, gain: 0.06, delay: i * 0.065 });
    });
  }

  playSpellFail() {
    this._tone({ freq: 240, endFreq: 130, type: 'sawtooth', duration: 0.28, gain: 0.045 });
  }

  playLockClick() {
    this._tone({ freq: 620, endFreq: 880, type: 'triangle', duration: 0.09, gain: 0.07 });
    this._tone({ freq: 940, endFreq: 1240, type: 'sine', duration: 0.22, gain: 0.06, delay: 0.09 });
  }

  playDeluminator() {
    this._tone({ freq: 720, endFreq: 260, type: 'sine', duration: 0.32, gain: 0.07 });
    this._tone({ freq: 1120, endFreq: 680, type: 'triangle', duration: 0.18, gain: 0.04, delay: 0.05 });
  }

  playAlert() {
    this._tone({ freq: 220, endFreq: 195, type: 'sawtooth', duration: 0.24, gain: 0.06 });
    this._tone({ freq: 185, endFreq: 140, type: 'triangle', duration: 0.3, gain: 0.05, delay: 0.12 });
  }

  playPageTurn() {
    this._tone({ freq: 340, endFreq: 520, type: 'sine', duration: 0.14, gain: 0.035 });
  }
}

export const audioManager = new AudioManager();
