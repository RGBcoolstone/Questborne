/**
 * Questborne theme: an ORIGINAL ambient fantasy loop generated live with the Web Audio API
 * (harp-like plucks, a soft pad, a flute-like melody and distant bells). There are no audio files
 * and no third-party music, so there is nothing to license.
 * Key: D Dorian. Tempo: 68 BPM. Chords: Dm9, Bbmaj7, Gm9, Cmaj9 (8 beats each).
 */
const BPM = 68;
const BEAT = 60 / BPM;
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

const CHORDS = [
  { bass: 38, tones: [50, 53, 57, 60, 64] }, // Dm9
  { bass: 34, tones: [46, 50, 53, 57, 62] }, // Bbmaj7
  { bass: 43, tones: [46, 50, 55, 58, 62] }, // Gm9
  { bass: 36, tones: [48, 52, 55, 59, 62] }, // Cmaj9
];
const SCALE = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81, 83, 84]; // D Dorian, D4 to C6
const ARP = [0, 2, 1, 3, 4, 3, 1, 2];

function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function impulse(ctx: BaseAudioContext, seconds: number) {
  const rate = ctx.sampleRate;
  const len = Math.floor(rate * seconds);
  const buf = ctx.createBuffer(2, len, rate);
  const r = mulberry32(7);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / len, 2.6);
  }
  return buf;
}

/** Builds the instruments on any AudioContext (live or offline) and schedules beats on demand. */
export function createEngine(ctx: BaseAudioContext, out: AudioNode, seed = 1) {
  const rand = mulberry32(seed);
  const reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx, 3.4);
  const wet = ctx.createGain();
  wet.gain.value = 0.42;
  reverb.connect(wet).connect(out);
  const bus = ctx.createGain();
  bus.gain.value = 0.9;
  bus.connect(out);
  bus.connect(reverb);

  const env = (g: GainNode, t: number, peak: number, attack: number, hold: number, release: number) => {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + attack);
    g.gain.setValueAtTime(peak, t + attack + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + hold + release);
  };

  function pluck(t: number, midi: number, vel: number) {
    const f = mtof(midi);
    const g = ctx.createGain();
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    env(g, t, 0.16 * vel, 0.004, 0, 1.7);
    [['triangle', 1, 1], ['sine', 2, 0.35]].forEach(([type, mult, gain]) => {
      const o = ctx.createOscillator();
      o.type = type as OscillatorType;
      o.frequency.value = f * (mult as number);
      const og = ctx.createGain();
      og.gain.value = gain as number;
      o.connect(og).connect(g);
      o.start(t);
      o.stop(t + 1.9);
    });
    g.connect(lp).connect(bus);
  }

  function pad(t: number, notes: number[], dur: number) {
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 760;
    const g = ctx.createGain();
    env(g, t, 0.045, 2.2, dur - 2.2, 2.6);
    notes.forEach((n, i) => {
      [-6, 6].forEach((det) => {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = mtof(n);
        o.detune.value = det + i;
        o.connect(g);
        o.start(t);
        o.stop(t + dur + 2.9);
      });
    });
    g.connect(lp).connect(bus);
  }

  function bass(t: number, midi: number, dur: number) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = mtof(midi);
    const g = ctx.createGain();
    env(g, t, 0.11, 0.6, dur - 0.6, 1.8);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 2.2);
  }

  function flute(t: number, midi: number, dur: number) {
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = mtof(midi);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.2;
    const lg = ctx.createGain();
    lg.gain.value = 3.5;
    lfo.connect(lg).connect(o.detune);
    const g = ctx.createGain();
    env(g, t, 0.07, 0.16, dur, 0.9);
    o.connect(g).connect(bus);
    o.start(t); lfo.start(t);
    o.stop(t + dur + 1.2); lfo.stop(t + dur + 1.2);
  }

  function bell(t: number, midi: number) {
    [[1, 1], [2.76, 0.4], [5.4, 0.18]].forEach(([mult, gain]) => {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = mtof(midi) * mult;
      const g = ctx.createGain();
      env(g, t, 0.05 * gain, 0.003, 0, 3.2);
      o.connect(g).connect(bus);
      o.start(t);
      o.stop(t + 3.4);
    });
  }

  let nextHalfBeat = 0;
  let melody = 7;

  function scheduleHalfBeat(h: number, t: number) {
    const beat = h / 2;
    const chord = CHORDS[Math.floor(beat / 8) % CHORDS.length];
    const inChord = beat % 8;
    if (inChord === 0) {
      pad(t, chord.tones.slice(0, 4), 8 * BEAT);
      bass(t, chord.bass, 8 * BEAT);
      if (rand() < 0.8) bell(t + 0.02, chord.tones[chord.tones.length - 1] + 24);
    }
    // harp arpeggio, one note every half beat, with small gaps to breathe
    if (rand() > 0.12) {
      const note = chord.tones[ARP[h % ARP.length]] + (h % 8 > 4 ? 12 : 0);
      pluck(t + (rand() - 0.5) * 0.012, note, 0.65 + rand() * 0.35);
    }
    // sparse flute melody: a gentle random walk on the scale
    if (h % 2 === 0 && (inChord === 0 || inChord === 3 || inChord === 5) && rand() < 0.7) {
      melody = Math.max(2, Math.min(SCALE.length - 1, melody + Math.floor(rand() * 5) - 2));
      flute(t, SCALE[melody], BEAT * (rand() < 0.5 ? 1.5 : 2.5));
    }
  }

  /** Schedules every half-beat that falls before `until` (in context time). `t0` is the loop start. */
  function schedule(until: number, t0: number) {
    while (t0 + (nextHalfBeat / 2) * BEAT < until) {
      scheduleHalfBeat(nextHalfBeat, t0 + (nextHalfBeat / 2) * BEAT);
      nextHalfBeat += 1;
    }
  }
  return { schedule };
}

// ---------- live playback ----------
type Live = { ctx: AudioContext; master: GainNode; timer: number; t0: number; engine: ReturnType<typeof createEngine> };
let live: Live | null = null;
let stopTimer: number | undefined;
let unlock: (() => void) | undefined;
let musicVolume = 0.2;
let sfxVolume = 0.8;
let sfxContext: AudioContext | null = null;
const TARGET = () => musicVolume;

export function setMusicVolume(value: number) {
  musicVolume = Math.max(0, Math.min(1, value));
  if (live && !stopTimer) live.master.gain.setTargetAtTime(musicVolume, live.ctx.currentTime, 0.18);
}

export function setSfxVolume(value: number) {
  sfxVolume = Math.max(0, Math.min(1, value));
}

/** Short, original UI tones synthesized locally; no external sound files or licences required. */
export function playSfx(kind: 'click' | 'success' | 'error' | 'unlock' | 'whoosh' | 'equip' = 'click') {
  if (typeof window === 'undefined' || sfxVolume <= 0 || !musicSupported()) return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sfxContext ??= new AC();
    const ctx = sfxContext;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const tones: Record<typeof kind, number[]> = {
      click: [620], success: [660, 880], error: [190, 145], unlock: [523, 659, 784, 1047], whoosh: [420, 240], equip: [440, 660, 880],
    };
    const notes = tones[kind];
    notes.forEach((hz, index) => {
      const start = now + index * (kind === 'unlock' ? .085 : .045);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = kind === 'error' ? 'triangle' : kind === 'whoosh' ? 'sine' : 'sine';
      osc.frequency.setValueAtTime(hz, start);
      if (kind === 'whoosh') osc.frequency.exponentialRampToValueAtTime(110, start + .16);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(.0002, sfxVolume * (kind === 'click' ? .035 : .065)), start + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, start + (kind === 'unlock' ? .34 : .18));
      osc.connect(gain).connect(ctx.destination);
      osc.start(start); osc.stop(start + (kind === 'unlock' ? .36 : .2));
    });
  } catch { /* Audio is an enhancement; never interrupt the learning flow. */ }
}

export const musicSupported = () => typeof window !== 'undefined' && !!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);

/** Starts the theme. Browsers only allow sound after a tap or key press, so this waits for one if needed. */
export function startMusic() {
  if (!musicSupported()) return;
  if (stopTimer) { clearTimeout(stopTimer); stopTimer = undefined; }
  if (live) { live.master.gain.cancelScheduledValues(live.ctx.currentTime); live.master.gain.setTargetAtTime(TARGET(), live.ctx.currentTime, 1.2); return; }
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  const engine = createEngine(ctx, master, (Date.now() % 1000) + 1);
  const t0 = ctx.currentTime + 0.15;
  const tick = () => live && live.engine.schedule(live.ctx.currentTime + 1.5, live.t0);
  live = { ctx, master, timer: window.setInterval(tick, 250), t0, engine };
  tick();
  master.gain.setTargetAtTime(TARGET(), ctx.currentTime, 1.6);
  const resume = () => { void ctx.resume(); };
  if (ctx.state === 'suspended') {
    resume();
    unlock = () => { resume(); ['pointerdown', 'keydown', 'touchstart'].forEach((e) => window.removeEventListener(e, unlock!)); };
    ['pointerdown', 'keydown', 'touchstart'].forEach((e) => window.addEventListener(e, unlock!, { passive: true }));
  }
}

export function stopMusic() {
  if (!live || stopTimer) return;
  const l = live;
  l.master.gain.cancelScheduledValues(l.ctx.currentTime);
  l.master.gain.setTargetAtTime(0, l.ctx.currentTime, 0.5);
  stopTimer = window.setTimeout(() => {
    clearInterval(l.timer);
    void l.ctx.close();
    if (unlock) ['pointerdown', 'keydown', 'touchstart'].forEach((e) => window.removeEventListener(e, unlock!));
    live = null;
    stopTimer = undefined;
  }, 2200);
}
