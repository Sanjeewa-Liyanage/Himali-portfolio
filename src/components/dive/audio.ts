'use client';

// Optional ambient sound, generated in the browser (no audio files to go missing).
// Starts only from an explicit user gesture and is off by default.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function build() {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);

  // Low, filtered brown noise: distant water movement.
  const seconds = 4;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  noise.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 380;
  noise.connect(filter).connect(master);
  noise.start();

  // A very quiet low hum.
  const hum = ctx.createOscillator();
  hum.frequency.value = 55;
  const humGain = ctx.createGain();
  humGain.gain.value = 0.05;
  hum.connect(humGain).connect(master);
  hum.start();
  return true;
}

/** Returns false if audio is unavailable; the experience continues without it. */
export function setSound(on: boolean): boolean {
  try {
    if (on && !ctx && !build()) return false;
    if (!ctx || !master) return !on;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(on ? 0.18 : 0, now, 0.6);
    if (on) void ctx.resume();
    return true;
  } catch {
    return false;
  }
}

export function suspendSound(hidden: boolean) {
  if (!ctx) return;
  if (hidden) void ctx.suspend();
  else if (master && master.gain.value > 0.001) void ctx.resume();
}
