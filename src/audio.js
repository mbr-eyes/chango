// Petits sons synthétisés avec la Web Audio API.
// Aucun fichier audio à télécharger : tout est généré à la volée.

let ctx = null;
let master = null;
let noiseBuffer = null;
let enabled = true;

export function init() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  try {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.55 : 0;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return ctx;
  } catch {
    ctx = null;
    return null;
  }
}

export function resume() {
  if (!ctx) return;
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
}

export function setEnabled(value) {
  enabled = Boolean(value);
  if (ctx && master) {
    master.gain.setTargetAtTime(enabled ? 0.55 : 0, ctx.currentTime, 0.02);
  }
}

export function isEnabled() {
  return enabled;
}

function ready() {
  return Boolean(ctx && master && enabled);
}

function tone({
  freq = 440,
  endFreq = null,
  type = 'sine',
  dur = 0.15,
  gain = 0.08,
  attack = 0.006,
  delay = 0,
  pan = 0,
} = {}) {
  if (!ready()) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(Math.max(20, freq), t0);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
  }
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(Math.max(0.0002, gain), t0 + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

  let node = env;
  if (pan && ctx.createStereoPanner) {
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    env.connect(p);
    node = p;
  }
  osc.connect(env);
  node.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

function noise({
  dur = 0.2,
  gain = 0.06,
  type = 'bandpass',
  freq = 1200,
  endFreq = null,
  q = 1,
  delay = 0,
} = {}) {
  if (!ready() || !noiseBuffer) return;
  const t0 = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t0);
  if (endFreq) filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + dur);
  filter.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t0);
  env.gain.linearRampToValueAtTime(gain, t0 + 0.01);
  env.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  filter.connect(env);
  env.connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.03);
}

export const sfx = {
  click() {
    tone({ freq: 760, endFreq: 980, type: 'triangle', dur: 0.05, gain: 0.035 });
  },

  pop(n = 3, combo = 0) {
    const base = 230 + Math.min(n, 12) * 24 + combo * 55;
    tone({ freq: base, endFreq: base * 1.7, type: 'triangle', dur: 0.11, gain: 0.07 });
    tone({ freq: base * 2, endFreq: base * 2.6, type: 'sine', dur: 0.08, gain: 0.035, delay: 0.015 });
    noise({ dur: 0.05, gain: 0.025, type: 'highpass', freq: 1800 });
  },

  combo(level = 1) {
    const notes = [523, 659, 784, 988, 1175];
    tone({ freq: notes[Math.min(level, notes.length - 1)], type: 'triangle', dur: 0.14, gain: 0.055 });
    tone({ freq: notes[Math.min(level, notes.length - 1)] * 2, type: 'sine', dur: 0.1, gain: 0.025, delay: 0.04 });
  },

  invalid() {
    tone({ freq: 170, endFreq: 105, type: 'square', dur: 0.12, gain: 0.035 });
  },

  reveal(tier = 1) {
    noise({ dur: 0.38, gain: 0.05, type: 'bandpass', freq: 380, endFreq: 3200, q: 0.8 });
    tone({ freq: 120, endFreq: 70, type: 'sine', dur: 0.25, gain: 0.08 });
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const count = Math.min(4, tier + 1);
    for (let i = 0; i < count; i++) {
      tone({
        freq: notes[i],
        type: 'triangle',
        dur: 0.28,
        gain: 0.045,
        delay: 0.16 + i * 0.085,
      });
    }
  },

  power() {
    tone({ freq: 190, endFreq: 620, type: 'sawtooth', dur: 0.28, gain: 0.045 });
    tone({ freq: 900, endFreq: 1500, type: 'sine', dur: 0.18, gain: 0.03, delay: 0.06 });
    noise({ dur: 0.22, gain: 0.04, type: 'bandpass', freq: 700, endFreq: 2600 });
  },

  bomb() {
    noise({ dur: 0.42, gain: 0.11, type: 'lowpass', freq: 2200, endFreq: 120, q: 0.7 });
    tone({ freq: 130, endFreq: 42, type: 'sine', dur: 0.42, gain: 0.13 });
    tone({ freq: 300, endFreq: 80, type: 'triangle', dur: 0.3, gain: 0.05 });
  },

  joker() {
    const notes = [659, 880, 1175, 1568];
    notes.forEach((f, i) => {
      tone({ freq: f, type: 'sine', dur: 0.22, gain: 0.035, delay: i * 0.055 });
    });
    noise({ dur: 0.3, gain: 0.035, type: 'bandpass', freq: 1800, endFreq: 5200, q: 1.4 });
  },

  shuffle() {
    noise({ dur: 0.4, gain: 0.055, type: 'bandpass', freq: 900, endFreq: 260, q: 0.8 });
    for (let i = 0; i < 4; i++) {
      tone({
        freq: 340 + i * 90,
        type: 'triangle',
        dur: 0.08,
        gain: 0.03,
        delay: i * 0.05,
      });
    }
  },

  moves() {
    tone({ freq: 523, type: 'triangle', dur: 0.1, gain: 0.06 });
    tone({ freq: 784, type: 'triangle', dur: 0.16, gain: 0.06, delay: 0.08 });
    tone({ freq: 1046, type: 'sine', dur: 0.18, gain: 0.04, delay: 0.16 });
  },

  x2() {
    tone({ freq: 600, endFreq: 1200, type: 'square', dur: 0.18, gain: 0.035 });
    tone({ freq: 1200, endFreq: 1800, type: 'triangle', dur: 0.2, gain: 0.03, delay: 0.08 });
  },

  star() {
    tone({ freq: 880, type: 'sine', dur: 0.2, gain: 0.05 });
    tone({ freq: 1320, type: 'sine', dur: 0.28, gain: 0.04, delay: 0.07 });
  },

  stars(count = 1) {
    const notes = [784, 988, 1319];
    for (let i = 0; i < count; i++) {
      tone({
        freq: notes[i] || 1319,
        type: 'triangle',
        dur: 0.35,
        gain: 0.055,
        delay: 0.2 + i * 0.18,
      });
      tone({
        freq: (notes[i] || 1319) * 2,
        type: 'sine',
        dur: 0.2,
        gain: 0.025,
        delay: 0.22 + i * 0.18,
      });
    }
  },

  win() {
    const melody = [523, 659, 784, 1046, 1318];
    melody.forEach((f, i) => {
      tone({ freq: f, type: 'triangle', dur: 0.34, gain: 0.055, delay: i * 0.11 });
      tone({ freq: f / 2, type: 'sine', dur: 0.3, gain: 0.03, delay: i * 0.11 });
    });
    noise({ dur: 0.6, gain: 0.02, type: 'highpass', freq: 3000, delay: 0.1 });
  },

  lose() {
    const melody = [392, 349, 311, 262];
    melody.forEach((f, i) => {
      tone({ freq: f, type: 'triangle', dur: 0.3, gain: 0.045, delay: i * 0.14 });
    });
    tone({ freq: 131, endFreq: 98, type: 'sine', dur: 0.7, gain: 0.05, delay: 0.25 });
  },

  target() {
    [784, 988, 1175, 1568].forEach((f, i) => {
      tone({ freq: f, type: 'triangle', dur: 0.28, gain: 0.05, delay: i * 0.07 });
    });
    noise({ dur: 0.4, gain: 0.025, type: 'highpass', freq: 2600 });
  },
};
