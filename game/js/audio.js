// Sunpatch Garden — tiny WebAudio jingles, synthesised in code (no files).
// The context wakes on the first user gesture; every call is safe before it.

let ctx = null;

function ensureContext() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const ac = ensureContext();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain, ac.currentTime + start);
  amp.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + start + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.02);
}

function noiseSweep(start, dur) {
  const ac = ensureContext();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2400, ac.currentTime + start);
  filter.frequency.exponentialRampToValueAtTime(500, ac.currentTime + start + dur);
  const amp = ac.createGain();
  amp.gain.value = 0.08;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(ac.currentTime + start);
}

const JINGLES = {
  till: () => { tone(140, 0, 0.09, 'square', 0.07); tone(110, 0.07, 0.1, 'square', 0.06); },
  plant: () => { tone(520, 0, 0.07, 'sine', 0.1); tone(760, 0.06, 0.09, 'sine', 0.1); },
  water: () => { noiseSweep(0, 0.28); },
  harvest: () => { tone(523, 0, 0.09); tone(659, 0.08, 0.09); tone(784, 0.16, 0.14); },
  coin: () => { tone(988, 0, 0.07, 'triangle', 0.12); tone(1319, 0.06, 0.13, 'triangle', 0.12); },
  shoo: () => { tone(880, 0, 0.06, 'sawtooth', 0.05); tone(660, 0.05, 0.08, 'sawtooth', 0.05); },
  day: () => { tone(392, 0, 0.1, 'triangle', 0.09); tone(523, 0.1, 0.16, 'triangle', 0.09); },
  no: () => { tone(180, 0, 0.12, 'square', 0.06); },
  win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.16, 'triangle', 0.11)); },
};

export function sfx(name) {
  try {
    const jingle = JINGLES[name];
    if (jingle) jingle();
  } catch {
    // Sound is garnish; a silent garden still plays.
  }
}
