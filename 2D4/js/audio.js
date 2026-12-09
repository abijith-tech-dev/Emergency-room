(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = global.AudioContext || global.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    playTone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    pickup() {
      this.playTone(540, 0.08, 'triangle', 0.07, 0);
      this.playTone(760, 0.1, 'triangle', 0.07, 0.05);
    }

    admit() {
      this.playTone(420, 0.09, 'sine', 0.08, 0);
      this.playTone(620, 0.12, 'sine', 0.08, 0.06);
    }

    treatSuccess() {
      this.playTone(523.25, 0.1, 'sine', 0.08, 0);
      this.playTone(659.25, 0.1, 'sine', 0.08, 0.07);
      this.playTone(783.99, 0.16, 'sine', 0.09, 0.14);
    }

    priorityError() {
      this.playTone(260, 0.14, 'sawtooth', 0.07, 0);
      this.playTone(195, 0.2, 'sawtooth', 0.07, 0.1);
    }

    flatline() {
      this.playTone(210, 0.38, 'sawtooth', 0.09, 0);
      this.playTone(155, 0.48, 'square', 0.07, 0.18);
    }

    hazardAlert() {
      this.playTone(680, 0.11, 'square', 0.05, 0);
      this.playTone(480, 0.12, 'square', 0.05, 0.12);
    }

    switchFlip() {
      this.playTone(460, 0.07, 'triangle', 0.08, 0);
      this.playTone(880, 0.12, 'triangle', 0.08, 0.05);
    }

    levelWin() {
      this.playTone(523.25, 0.12, 'triangle', 0.09, 0);
      this.playTone(659.25, 0.12, 'triangle', 0.09, 0.1);
      this.playTone(783.99, 0.14, 'triangle', 0.09, 0.2);
      this.playTone(1046.5, 0.28, 'triangle', 0.1, 0.3);
    }

    levelLose() {
      this.playTone(330, 0.18, 'sawtooth', 0.08, 0);
      this.playTone(277, 0.18, 'sawtooth', 0.08, 0.16);
      this.playTone(220, 0.34, 'sawtooth', 0.09, 0.32);
    }
  }

  global.ERSound = new SoundEngine();
})(window);
