// 《言出法随》 Web Audio API Procedural Sound Engine (Zero external assets)
// Woodblock taps, seal-stamp chimes, and pentatonic harmonics.

(function (root) {
  'use strict';

  let ctx = null;
  let muted = false;

  try {
    muted = localStorage.getItem('ycfs_muted') === '1';
  } catch (e) {}

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, gainVal, delay = 0, slideTo = null) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const SFX = {
    move() {
      // Crisp Go-stone / wooden tile tap
      playTone(320, 0.055, 'triangle', 0.09, 0, 180);
    },
    push() {
      // Deeper woodblock slide
      playTone(210, 0.08, 'sine', 0.13, 0, 135);
      playTone(420, 0.05, 'triangle', 0.05, 0.015, 290);
    },
    bump() {
      playTone(115, 0.07, 'sine', 0.1, 0, 80);
    },
    rule() {
      // Seal stamp + clear pentatonic bell (D5 -> A5)
      playTone(160, 0.07, 'triangle', 0.12, 0, 95);
      playTone(587.33, 0.22, 'sine', 0.08, 0.02);
      playTone(880.0, 0.28, 'sine', 0.06, 0.07);
    },
    transform() {
      // Shimmering pentatonic sweep
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playTone(f, 0.22, 'sine', 0.06, i * 0.045);
      });
    },
    destroy() {
      playTone(260, 0.14, 'sawtooth', 0.05, 0, 90);
      playTone(150, 0.16, 'triangle', 0.08, 0.02, 65);
    },
    undo() {
      playTone(380, 0.07, 'sine', 0.06, 0, 260);
    },
    lose() {
      playTone(220, 0.28, 'triangle', 0.1, 0, 130);
      playTone(164.8, 0.35, 'sine', 0.08, 0.1, 110);
    },
    win() {
      // Warm Chinese pentatonic cadence: C5 D5 E5 G5 A5 C6
      const notes = [523.25, 587.33, 659.25, 783.99, 1046.5];
      notes.forEach((f, i) => {
        playTone(f, 0.45, 'sine', 0.09, i * 0.075);
        playTone(f * 2, 0.25, 'triangle', 0.025, i * 0.075);
      });
    },
    playEvents(events) {
      if (!events || !events.length) return;
      if (events.includes('win')) { this.win(); return; }
      if (events.includes('lose')) { this.lose(); return; }
      if (events.includes('transform')) { this.transform(); return; }
      if (events.includes('rule')) { this.rule(); return; }
      if (events.includes('destroy')) { this.destroy(); return; }
      if (events.includes('push')) { this.push(); return; }
      if (events.includes('move')) { this.move(); return; }
      if (events.includes('bump')) { this.bump(); return; }
      if (events.includes('undo')) { this.undo(); return; }
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem('ycfs_muted', muted ? '1' : '0'); } catch (e) {}
      if (!muted) this.move();
      return muted;
    }
  };

  root.YCFS_AUDIO = SFX;
})(window);
