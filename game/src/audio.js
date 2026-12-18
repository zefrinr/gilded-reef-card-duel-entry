// Generated WebAudio: plucked-shell notes, splashes and a slow tide pad.
// No audio files; everything is synthesised after the first user gesture.

let ctx = null;
let master = null;
let muted = false;
let padTimer = null;

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startTidePad();
}

function tone(freq, dur, type = 'sine', gain = 0.16, when = 0, slideTo = null) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function splash(dur = 0.25, gain = 0.1, when = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + when;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// A slow two-note pad, like water breathing over the reef.
function startTidePad() {
  const notes = [196, 246.9, 293.7, 246.9];
  let step = 0;
  const play = () => {
    tone(notes[step % notes.length], 3.4, 'sine', 0.045);
    tone(notes[step % notes.length] * 2, 3.4, 'triangle', 0.016);
    step += 1;
  };
  play();
  padTimer = setInterval(play, 3200);
}

export const sfx = {
  select() { tone(660, 0.12, 'triangle', 0.1); },
  play() { tone(392, 0.18, 'triangle', 0.14); tone(587, 0.22, 'triangle', 0.12, 0.07); splash(0.18, 0.06, 0.02); },
  spell() { tone(880, 0.3, 'sine', 0.13, 0, 1320); tone(1174, 0.34, 'sine', 0.09, 0.09); },
  clash() { splash(0.3, 0.16); tone(140, 0.25, 'square', 0.07, 0, 70); },
  face() { tone(220, 0.3, 'sawtooth', 0.08, 0, 110); splash(0.35, 0.13); },
  draw() { tone(523, 0.1, 'triangle', 0.07); },
  error() { tone(180, 0.16, 'square', 0.06); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.55, 'triangle', 0.15, i * 0.14)); splash(0.6, 0.08, 0.1); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.6, 'sine', 0.14, i * 0.17)); },
  turn() { tone(440, 0.16, 'triangle', 0.09); tone(440, 0.16, 'triangle', 0.09, 0.12); },
};

export function stopPad() {
  if (padTimer) clearInterval(padTimer);
  padTimer = null;
}
