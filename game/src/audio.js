// Verdant Hollow — sounds, all synthesised in WebAudio: no audio files,
// nothing loaded over the network. A tiny blip for every garden chore.

export function newAudio() {
  return { ctx: null, muted: false, rainNodes: null };
}

// The first user gesture unlocks the audio context; until then calls are
// harmless no-ops.
export function ensureAudio(audio) {
  if (!audio.ctx) {
    try {
      audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      audio.ctx = null;
    }
  }
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

function tone(audio, freq, dur, type = 'sine', vol = 0.12, when = 0) {
  const ctx = audio.ctx;
  if (!ctx || audio.muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noiseBurst(audio, dur, vol = 0.08, freq = 1200) {
  const ctx = audio.ctx;
  if (!ctx || audio.muted) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

export const sfx = {
  plant(audio) { tone(audio, 520, 0.12, 'triangle', 0.1); tone(audio, 780, 0.14, 'triangle', 0.08, 0.07); },
  water(audio) { noiseBurst(audio, 0.35, 0.1, 900); tone(audio, 300, 0.2, 'sine', 0.05, 0.05); },
  harvest(audio) { tone(audio, 660, 0.1, 'triangle', 0.1); tone(audio, 880, 0.12, 'triangle', 0.1, 0.08); tone(audio, 1320, 0.18, 'triangle', 0.08, 0.16); },
  coin(audio) { tone(audio, 1180, 0.09, 'sine', 0.09); tone(audio, 1560, 0.14, 'sine', 0.07, 0.06); },
  weed(audio) { noiseBurst(audio, 0.12, 0.09, 600); tone(audio, 220, 0.1, 'triangle', 0.07); },
  shoo(audio) { tone(audio, 900, 0.08, 'square', 0.05); tone(audio, 1400, 0.1, 'square', 0.04, 0.06); },
  deny(audio) { tone(audio, 160, 0.18, 'sawtooth', 0.06); },
  rainStart(audio) { noiseBurst(audio, 0.8, 0.05, 700); },
  dayChime(audio) { tone(audio, 523, 0.25, 'sine', 0.07); tone(audio, 784, 0.3, 'sine', 0.06, 0.12); },
  festival(audio) {
    [523, 659, 784, 1046].forEach((f, i) => tone(audio, f, 0.3, 'triangle', 0.09, i * 0.12));
  },
};
