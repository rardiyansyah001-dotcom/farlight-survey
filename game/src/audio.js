// Farlight Survey — sound. One job: tiny synthesized blips (scan tick,
// discovery chime, sample clink, warning) with no audio files at all.
// Everything is guarded: no user gesture yet means no AudioContext, and
// the game plays fine silent.
export function makeAudio() {
  return { ctx: null, muted: false };
}

function context(audio) {
  if (audio.muted) return null;
  try {
    if (!audio.ctx) audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.ctx.state === 'suspended') void audio.ctx.resume();
    return audio.ctx;
  } catch {
    return null;
  }
}

function blip(audio, freq, seconds, type, gainValue, slideTo) {
  const ctx = context(audio);
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(gainValue || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish; never let it break the game.
  }
}

export function attachAudio(audio) {
  return {
    unlock() {
      context(audio);
    },
    tick() {
      blip(audio, 880, 0.06, 'square', 0.03);
    },
    discovery() {
      blip(audio, 523, 0.18, 'sine', 0.09);
      setTimeout(() => blip(audio, 784, 0.24, 'sine', 0.09), 90);
      setTimeout(() => blip(audio, 1047, 0.3, 'sine', 0.07), 190);
    },
    anomaly() {
      blip(audio, 220, 0.5, 'triangle', 0.09, 880);
      setTimeout(() => blip(audio, 330, 0.4, 'sine', 0.07, 1320), 120);
    },
    sample() {
      blip(audio, 1200, 0.08, 'square', 0.05, 1600);
    },
    warning() {
      blip(audio, 196, 0.25, 'sawtooth', 0.06, 147);
    },
    dock() {
      blip(audio, 392, 0.15, 'sine', 0.07);
      setTimeout(() => blip(audio, 587, 0.2, 'sine', 0.07), 110);
    },
    toggleMute() {
      audio.muted = !audio.muted;
      return audio.muted;
    },
  };
}
