// Tumbleforge — sounds: tiny WebAudio synth effects (thud, click, pop,
// fanfare). No audio files, no network; the context starts on the first
// user gesture, as browsers require.
let audioCtx = null;
let muted = false;

function ctx() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    audioCtx = AC ? new AC() : null;
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = ctx();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noise(dur, gain, lowFreq) {
  const ac = ctx();
  if (!ac || muted) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowFreq;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start();
}

/** A dull thud, louder for harder impacts. */
export function playThud(strength) {
  const v = Math.min(0.5, strength / 900);
  if (v < 0.05) return;
  tone(90, 0.12, 'sine', v, 45);
  noise(0.08, v * 0.6, 400);
}

/** A short click when a part is placed. */
export function playClick() {
  tone(660, 0.06, 'triangle', 0.15, 880);
}

/** A pop when a bomb explodes. */
export function playBoom() {
  noise(0.5, 0.5, 900);
  tone(70, 0.4, 'sine', 0.4, 30);
}

/** A rising arpeggio when a challenge is completed. */
export function playFanfare() {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => tone(f, 0.18, 'triangle', 0.2), i * 90);
  });
}

/** Resume the audio context after a user gesture. */
export function unlockAudio() {
  const ac = ctx();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
