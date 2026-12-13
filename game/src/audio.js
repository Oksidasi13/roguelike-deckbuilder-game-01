// audio.js — every sound in Ashen Spire is synthesized live with WebAudio:
// card snaps, ember hits, block clinks, the low toll of the boss floor.
// No audio files, no network. M mutes.

let ctx = null;
let muted = false;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

// One oscillator blip with a pitch glide and a soft decay envelope.
function tone(freq, { type = "sine", dur = 0.15, gain = 0.12, slide = 0, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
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

// Filtered noise burst: hits, blocks, shuffles.
function noise({ dur = 0.12, gain = 0.1, freq = 1200, delay = 0 } = {}) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = freq;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  draw() { noise({ dur: 0.07, gain: 0.05, freq: 2400 }); },
  select() { tone(660, { type: "triangle", dur: 0.07, gain: 0.05 }); },
  play() { tone(440, { type: "triangle", dur: 0.12, gain: 0.09, slide: 220 }); noise({ dur: 0.06, gain: 0.04, freq: 3000 }); },
  hit() { noise({ dur: 0.14, gain: 0.16, freq: 700 }); tone(140, { type: "square", dur: 0.12, gain: 0.07, slide: -70 }); },
  bigHit() { noise({ dur: 0.25, gain: 0.22, freq: 450 }); tone(90, { type: "square", dur: 0.25, gain: 0.12, slide: -40 }); },
  block() { tone(920, { type: "triangle", dur: 0.1, gain: 0.07 }); tone(1380, { type: "sine", dur: 0.14, gain: 0.05, delay: 0.03 }); },
  hurt() { tone(220, { type: "sawtooth", dur: 0.18, gain: 0.09, slide: -110 }); },
  poison() { tone(320, { type: "sine", dur: 0.2, gain: 0.06, slide: -180 }); },
  buff() { tone(523, { type: "triangle", dur: 0.14, gain: 0.07 }); tone(784, { type: "triangle", dur: 0.18, gain: 0.07, delay: 0.09 }); },
  gold() { tone(1568, { type: "sine", dur: 0.1, gain: 0.06 }); tone(2093, { type: "sine", dur: 0.16, gain: 0.05, delay: 0.07 }); },
  endTurn() { tone(392, { type: "triangle", dur: 0.12, gain: 0.06, slide: -98 }); },
  death() { tone(196, { type: "sawtooth", dur: 0.5, gain: 0.1, slide: -120 }); noise({ dur: 0.4, gain: 0.1, freq: 300 }); },
  victory() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, { type: "triangle", dur: 0.3, gain: 0.09, delay: i * 0.13 }));
  },
  boss() { tone(65, { type: "sine", dur: 0.9, gain: 0.2 }); tone(98, { type: "triangle", dur: 0.9, gain: 0.12, delay: 0.05 }); },
};
