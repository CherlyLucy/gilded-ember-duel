// Synthesized sound — no audio files, just WebAudio oscillators shaped into
// card flips, ember crackles and little fanfares. Starts on first user
// gesture (browser policy), mutable with the M key or the speaker button.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; return muted; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, { type = 'sine', dur = 0.15, gain = 0.12, slide = 0, delay = 0 } = {}) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.12, gain = 0.08, delay = 0, low = 400 } = {}) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = low;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  flip() { noise({ dur: 0.09, gain: 0.05, low: 1800 }); },
  play() { tone(320, { type: 'triangle', dur: 0.16, slide: 240 }); noise({ dur: 0.1, gain: 0.04, low: 900 }); },
  spell() { tone(660, { type: 'sine', dur: 0.28, slide: 520 }); tone(990, { dur: 0.22, delay: 0.06, gain: 0.07 }); },
  hit() { noise({ dur: 0.16, gain: 0.14, low: 220 }); tone(110, { type: 'square', dur: 0.14, gain: 0.06, slide: -50 }); },
  heroHit() { tone(196, { type: 'sawtooth', dur: 0.25, gain: 0.08, slide: -90 }); noise({ dur: 0.2, gain: 0.1, low: 300 }); },
  heal() { tone(523, { dur: 0.2 }); tone(784, { dur: 0.26, delay: 0.09 }); },
  death() { tone(240, { type: 'triangle', dur: 0.3, slide: -170 }); noise({ dur: 0.22, gain: 0.05, low: 500 }); },
  turn() { tone(440, { type: 'triangle', dur: 0.12 }); tone(587, { type: 'triangle', dur: 0.16, delay: 0.08 }); },
  error() { tone(160, { type: 'square', dur: 0.12, gain: 0.05 }); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.34, delay: i * 0.13, gain: 0.11 })); },
  loss() { [392, 330, 262, 196].forEach((f, i) => tone(f, { type: 'triangle', dur: 0.38, delay: i * 0.16, gain: 0.1 })); },
};
