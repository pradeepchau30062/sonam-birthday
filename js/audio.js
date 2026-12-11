// Tiny WebAudio sound design: no audio files needed.
let ctx = null, master = null, muted = false, music = null;

export function init(musicSrc) {
  if (ctx) return resume();
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.9;
  master.connect(ctx.destination);
  resume();
  if (musicSrc) {
    music = new Audio();
    music.loop = true; music.volume = 0.4; music.preload = 'auto';
    music.addEventListener('error', () => { music = null; });
    music.addEventListener('canplay', () => { if (music && !muted) music.play().catch(() => {}); }, { once: true });
    music.src = musicSrc;
  }
}
export function resume() { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }
export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.9;
  if (music) { m ? music.pause() : music.play().catch(() => {}); }
}
export const isMuted = () => muted;
export function duck(on) { if (music) music.volume = on ? 0.12 : 0.4; }
export function vibrate(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} }

function tone(f, t0, dur, { type = 'sine', gain = 0.2, to = null, attack = 0.006 } = {}) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(t0, dur, { gain = 0.3, freq = 1200, type = 'highpass' } = {}) {
  if (!ctx) return;
  const n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(); s.buffer = b;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.value = gain;
  s.connect(f); f.connect(g); g.connect(master); s.start(t0);
}
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);
const now = () => (ctx ? ctx.currentTime : 0);

export function tap() { tone(900, now(), 0.07, { gain: 0.08, type: 'triangle' }); }
export function pop() { const t = now(); noise(t, 0.18, { gain: 0.55, freq: 700 }); tone(520, t, 0.16, { to: 70, gain: 0.35 }); vibrate(30); }
export function wrong() { const t = now(); tone(180, t, 0.18, { type: 'square', gain: 0.08 }); tone(150, t + 0.15, 0.25, { type: 'square', gain: 0.08 }); vibrate([60, 50, 90]); }
export function unlock() { const t = now(); [72, 76, 79, 84, 88].forEach((m, i) => tone(midi(m), t + i * 0.08, 0.7, { gain: 0.14, type: 'triangle' })); vibrate([20, 40, 40]); }
export function whoosh() { const t = now(); noise(t, 0.6, { gain: 0.18, freq: 900, type: 'bandpass' }); }
export function chime(m = 84) { const t = now(); tone(midi(m), t, 1.1, { gain: 0.12 }); tone(midi(m + 12), t, 0.8, { gain: 0.05 }); }
export function sparkle() { const t = now(); for (let i = 0; i < 5; i++) tone(midi(88 + ((i * 3) % 9)), t + i * 0.05, 0.4, { gain: 0.06 }); }
export function boom() { const t = now(); noise(t, 0.35, { gain: 0.35, freq: 400, type: 'lowpass' }); tone(120, t, 0.3, { to: 40, gain: 0.3 }); tone(midi(96), t + 0.05, 0.5, { gain: 0.05 }); }
export function blow() { const t = now(); noise(t, 0.9, { gain: 0.35, freq: 1500, type: 'bandpass' }); }
export function open() { const t = now(); noise(t, 0.25, { gain: 0.2, freq: 2500 }); [67, 72, 76, 79].forEach((m, i) => tone(midi(m), t + 0.05 + i * 0.07, 0.9, { gain: 0.1, type: 'triangle' })); }

// music-box "Happy Birthday" (key of C). returns duration in seconds
export function birthday() {
  if (!ctx) return 0;
  const B = 0.52, t0 = now() + 0.1;
  const C = 60, D = 62, E = 64, F = 65, G = 67, A = 69, Bb = 70, C5 = 72;
  const seq = [
    [C, .75], [C, .25], [D, 1], [C, 1], [F, 1], [E, 2],
    [C, .75], [C, .25], [D, 1], [C, 1], [G, 1], [F, 2],
    [C, .75], [C, .25], [C5, 1], [A, 1], [F, 1], [E, 1], [D, 1],
    [Bb, .75], [Bb, .25], [A, 1], [F, 1], [G, 1], [F, 2],
  ];
  let t = t0;
  seq.forEach(([m, d]) => {
    tone(midi(m + 12), t, d * B * 1.6, { gain: 0.16, type: 'sine', attack: 0.004 });
    tone(midi(m + 24), t, d * B * 0.9, { gain: 0.05, type: 'sine', attack: 0.004 });
    t += d * B;
  });
  // soft bass
  [[C, 0], [F, 6], [C, 12], [G, 18], [C, 24], [F, 30], [C, 36], [F, 42]].forEach(([m, b]) => tone(midi(m - 12), t0 + b * B * 0.5 * 1.0, 1.4, { gain: 0.06, type: 'triangle' }));
  return t - t0;
}

/* ---- microphone "blow" detection ---- */
let micStream = null, analyser = null, tBuf = null, fBuf = null, base = 0, baseN = 0;
export const micActive = () => !!analyser;
export async function startMic() {
  try {
    if (!ctx) init();
    resume();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !ctx) return false;
    micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    const src = ctx.createMediaStreamSource(micStream);
    analyser = ctx.createAnalyser(); analyser.fftSize = 1024; analyser.smoothingTimeConstant = 0.25;
    src.connect(analyser);                       // not connected to speakers -> no feedback
    tBuf = new Float32Array(analyser.fftSize); fBuf = new Uint8Array(analyser.frequencyBinCount);
    base = 0; baseN = 0;
    return true;
  } catch (e) { analyser = null; return false; }
}
export function stopMic() {
  try { micStream && micStream.getTracks().forEach((t) => t.stop()); } catch (e) {}
  micStream = null; analyser = null;
}
// 0 when quiet / talking, >0 (up to 1) when there is a strong, low-frequency breath of wind on the mic
export function blowLevel() {
  if (!analyser) return 0;
  analyser.getFloatTimeDomainData(tBuf); analyser.getByteFrequencyData(fBuf);
  let sum = 0; for (let i = 0; i < tBuf.length; i++) sum += tBuf[i] * tBuf[i];
  const rms = Math.sqrt(sum / tBuf.length);
  const binHz = ctx.sampleRate / analyser.fftSize;
  const lowEnd = Math.floor(600 / binHz), hiEnd = Math.floor(4000 / binHz);
  let low = 0, hi = 0;
  for (let i = 1; i < lowEnd; i++) low += fBuf[i];
  for (let i = lowEnd; i < hiEnd; i++) hi += fBuf[i];
  low /= Math.max(1, lowEnd - 1); hi /= Math.max(1, hiEnd - lowEnd);
  if (baseN < 25) { base = Math.max(base, rms); baseN++; return 0; }          // learn room noise for ~0.4s
  const thr = Math.max(0.05, Math.min(base * 3, 0.12));
  const windy = low > hi * 1.15;                                              // breath noise is bass-heavy
  return rms > thr && windy ? Math.min(1, (rms - thr) / 0.25 + 0.15) : 0;
}
