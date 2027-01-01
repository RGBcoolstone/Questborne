/**
 * Questborne theme: an ORIGINAL ambient fantasy loop generated live with the Web Audio API
 * (harp-like plucks, a soft pad, a flute-like melody and distant bells). There are no audio files
 * and no third-party music, so there is nothing to license.
 * Key: D Dorian. Tempo: 68 BPM. Chords: Dm9, Bbmaj7, Gm9, Cmaj9 (8 beats each).
 */
const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
export type AmbientThemeId = 'auto' | 'academy' | 'archives' | 'wilderness' | 'training' | 'boss' | 'sanctuary' | 'stillwater' | 'deepwood';
type ThemeId = Exclude<AmbientThemeId, 'auto'>;
const THEMES = {
  academy: { bpm: 68, chords: [{ bass: 38, tones: [50,53,57,60,64] },{ bass: 34, tones: [46,50,53,57,62] },{ bass: 43, tones: [46,50,55,58,62] },{ bass: 36, tones: [48,52,55,59,62] }], scale: [62,64,65,67,69,71,72,74,76,77,79,81,83,84], arp: [0,2,1,3,4,3,1,2] },
  archives: { bpm: 54, chords: [{ bass: 33, tones: [45,48,52,55,59] },{ bass: 38, tones: [45,50,53,57,60] },{ bass: 41, tones: [41,45,48,52,55] },{ bass: 36, tones: [43,48,52,55,59] }], scale: [57,59,60,62,64,65,67,69,71,72,74,76], arp: [0,2,4,3,1,3,2,1] },
  wilderness: { bpm: 82, chords: [{ bass: 45, tones: [52,57,60,64,67] },{ bass: 40, tones: [52,55,59,62,67] },{ bass: 43, tones: [50,55,59,62,65] },{ bass: 38, tones: [50,53,57,60,65] }], scale: [60,62,64,67,69,72,74,76,79,81,84], arp: [0,1,3,2,4,2,3,1] },
  training: { bpm: 112, chords: [{ bass: 36, tones: [48,52,55,60] },{ bass: 41, tones: [48,53,57,60] },{ bass: 43, tones: [50,55,59,62] },{ bass: 38, tones: [50,53,57,62] }], scale: [60,62,64,67,69,72,74,76,79,81], arp: [0,2,1,3,2,1,3,2] },
  boss: { bpm: 96, chords: [{ bass: 38, tones: [38,45,50,53] },{ bass: 41, tones: [41,48,53,57] },{ bass: 36, tones: [36,43,48,52] },{ bass: 34, tones: [34,41,46,50] }], scale: [50,53,55,58,62,65,67,70,74,77], arp: [0,2,1,3,2,0,3,1] },
  sanctuary: { bpm: 60, chords: [{ bass: 41, tones: [48,53,57,60,64] },{ bass: 36, tones: [48,52,55,60,64] },{ bass: 43, tones: [50,55,59,62,67] },{ bass: 38, tones: [50,53,57,62,65] }], scale: [60,62,64,67,69,72,74,76,79,81,84], arp: [0,1,2,3,2,1,3,2] },
  stillwater: { bpm: 46, chords: [{ bass: 38, tones: [50,53,57,60,64] },{ bass: 34, tones: [46,50,53,57,60] },{ bass: 41, tones: [48,53,57,60,64] },{ bass: 36, tones: [48,52,55,59,62] }], scale: [57,60,62,64,67,69,72,74], arp: [0,2,4,2,1,3,2,1] },
  deepwood: { bpm: 56, chords: [{ bass: 33, tones: [45,48,52,55,59] },{ bass: 40, tones: [47,52,55,59,62] },{ bass: 36, tones: [43,48,52,55,59] },{ bass: 38, tones: [45,50,53,57,60] }], scale: [55,57,60,62,64,67,69,72,74], arp: [0,1,3,2,4,2,1,3] },
} satisfies Record<ThemeId, { bpm:number; chords:{bass:number;tones:number[]}[]; scale:number[]; arp:number[] }>;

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
export function createEngine(ctx: BaseAudioContext, out: AudioNode, seed = 1, theme: ThemeId = 'academy') {
  const device = typeof navigator !== 'undefined' ? navigator as Navigator & { deviceMemory?: number } : null;
  const lite = typeof document !== 'undefined' && document.documentElement.dataset.performance === 'lite'
    || (typeof device?.deviceMemory === 'number' && device.deviceMemory <= 4);
  const config = THEMES[theme];
  const BEAT = 60 / config.bpm;
  const CHORDS = config.chords;
  const SCALE = config.scale;
  const ARP = config.arp;
  const rand = mulberry32(seed);
  const reverb = ctx.createConvolver();
  reverb.buffer = impulse(ctx, lite ? 1.6 : 3.4);
  const wet = ctx.createGain();
  wet.gain.value = lite ? 0.2 : 0.42;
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
      (lite ? [0] : [-6, 6]).forEach((det) => {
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
    o.connect(g).connect(bus);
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
      pad(t, chord.tones.slice(0, lite ? 3 : 4), 8 * BEAT);
      bass(t, chord.bass, 8 * BEAT);
      if (rand() < (lite ? 0.35 : 0.8)) bell(t + 0.02, chord.tones[chord.tones.length - 1] + 24);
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
  return { schedule, setVolume: (value: number, at = ctx.currentTime, duration = 2.4) => {
    const gain = bus.gain;
    gain.cancelScheduledValues(at);
    gain.setValueAtTime(gain.value, at);
    gain.linearRampToValueAtTime(Math.max(0, value), at + duration);
  } };
}

// ---------- live playback ----------
type Live = { ctx: AudioContext; master: GainNode; timer: number; t0: number; theme: ThemeId; engine: ReturnType<typeof createEngine> };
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

/** Original UI and RPG cues synthesized locally with Web Audio; no third-party files or licences required. */
export const SFX_CATALOG = [
  { id: 'click', name: 'Button Press', group: 'Interface', description: 'A soft crystal tap.' },
  { id: 'hover', name: 'Focus', group: 'Interface', description: 'A tiny airy focus tone.' },
  { id: 'navigation', name: 'Navigation', group: 'Interface', description: 'A short transition shimmer.' },
  { id: 'menuOpen', name: 'Menu Open', group: 'Interface', description: 'A rising magical chime.' },
  { id: 'menuClose', name: 'Menu Close', group: 'Interface', description: 'A descending shimmer.' },
  { id: 'success', name: 'Success', group: 'Learning', description: 'A warm two-note confirmation.' },
  { id: 'correct', name: 'Correct Answer', group: 'Learning', description: 'A bright crystal ping.' },
  { id: 'wrong', name: 'Wrong Answer', group: 'Learning', description: 'A muted low response.' },
  { id: 'lesson', name: 'Lesson Complete', group: 'Learning', description: 'A gentle academic flourish.' },
  { id: 'quest', name: 'Quest Complete', group: 'Progression', description: 'A celebratory ascending fanfare.' },
  { id: 'unlock', name: 'Level / Unlock', group: 'Progression', description: 'A bright multi-note magical burst.' },
  { id: 'coin', name: 'Coin Reward', group: 'Progression', description: 'A quick metallic coin-like chime.' },
  { id: 'equip', name: 'Equip Relic', group: 'Progression', description: 'A three-note equipment shimmer.' },
  { id: 'error', name: 'Insufficient / Error', group: 'Interface', description: 'A restrained low double tone.' },
  { id: 'whoosh', name: 'Page Transition', group: 'Interface', description: 'A short descending air sweep.' },
  { id: 'boss', name: 'Boss Encounter', group: 'Combat', description: 'A deep dramatic impact.' },
  { id: 'victory', name: 'Boss Victory', group: 'Combat', description: 'A triumphant rising sting.' },
  { id: 'defeat', name: 'Boss Defeat', group: 'Combat', description: 'A brief descending dramatic sting.' },
  { id: 'gate', name: 'Academy Gate', group: 'World', description: 'A low resonant ancient-gate rumble.' },
  { id: 'notification', name: 'Notification', group: 'World', description: 'A subtle distant bell.' },
] as const;

export type AudioCueId = typeof SFX_CATALOG[number]['id'];

const CUES: Record<AudioCueId, { notes: number[]; wave: OscillatorType; gap: number; duration: number; peak: number; sweep?: number }> = {
  click: { notes: [620], wave: 'sine', gap: .04, duration: .12, peak: .035 },
  hover: { notes: [880], wave: 'sine', gap: .03, duration: .08, peak: .018 },
  navigation: { notes: [540, 760], wave: 'sine', gap: .045, duration: .17, peak: .035 },
  menuOpen: { notes: [440, 660, 880], wave: 'sine', gap: .055, duration: .22, peak: .045 },
  menuClose: { notes: [880, 660, 440], wave: 'sine', gap: .045, duration: .18, peak: .035 },
  success: { notes: [660, 880], wave: 'sine', gap: .045, duration: .18, peak: .065 },
  correct: { notes: [784, 1175], wave: 'sine', gap: .035, duration: .15, peak: .05 },
  wrong: { notes: [220, 165], wave: 'triangle', gap: .055, duration: .2, peak: .045 },
  lesson: { notes: [523, 659, 784], wave: 'sine', gap: .07, duration: .25, peak: .05 },
  quest: { notes: [523, 659, 784, 1047], wave: 'triangle', gap: .075, duration: .34, peak: .06 },
  unlock: { notes: [523, 659, 784, 1047], wave: 'sine', gap: .085, duration: .34, peak: .065 },
  coin: { notes: [990, 1320], wave: 'sine', gap: .035, duration: .14, peak: .045 },
  equip: { notes: [440, 660, 880], wave: 'triangle', gap: .045, duration: .2, peak: .05 },
  error: { notes: [190, 145], wave: 'triangle', gap: .045, duration: .18, peak: .055 },
  whoosh: { notes: [420], wave: 'sine', gap: .03, duration: .2, peak: .04, sweep: 110 },
  boss: { notes: [110, 82], wave: 'sawtooth', gap: .025, duration: .32, peak: .045 },
  victory: { notes: [392, 523, 659, 784], wave: 'triangle', gap: .07, duration: .3, peak: .055 },
  defeat: { notes: [392, 294, 196], wave: 'triangle', gap: .09, duration: .3, peak: .045 },
  gate: { notes: [82, 110], wave: 'sawtooth', gap: .08, duration: .5, peak: .035 },
  notification: { notes: [880, 1175], wave: 'sine', gap: .06, duration: .22, peak: .025 },
};

/** Plays a named catalogue cue. Audio is an enhancement and never blocks learning. */
export function playSfx(kind: AudioCueId = 'click') {
  if (typeof window === 'undefined' || sfxVolume <= 0 || !musicSupported()) return;
  try {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    sfxContext ??= new AC();
    const ctx = sfxContext;
    if (ctx.state === 'suspended') void ctx.resume();
    const cue = CUES[kind];
    const now = ctx.currentTime;
    cue.notes.forEach((hz, index) => {
      const start = now + index * cue.gap;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = cue.wave;
      osc.frequency.setValueAtTime(hz, start);
      if (cue.sweep) osc.frequency.exponentialRampToValueAtTime(cue.sweep, start + cue.duration * .8);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(Math.max(.0002, sfxVolume * cue.peak), start + .012);
      gain.gain.exponentialRampToValueAtTime(.0001, start + cue.duration);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + cue.duration + .02);
    });
  } catch { /* Audio is an enhancement; never interrupt the learning flow. */ }
}

export const musicSupported = () => typeof window !== 'undefined' && !!(window.AudioContext || (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext);

/** Starts the theme. Browsers only allow sound after a tap or key press, so this waits for one if needed. */
export function startMusic(theme: ThemeId = 'academy') {
  if (!musicSupported()) return;
  if (stopTimer) { clearTimeout(stopTimer); stopTimer = undefined; }
  if (live) {
    if (live.theme !== theme) {
      const now = live.ctx.currentTime;
      // Fade the previous arrangement out while the new one fades in.
      live.engine.setVolume(0, now, 2.8);
      const engine = createEngine(live.ctx, live.master, (Date.now() % 100000) + 1, theme);
      const nextStart = now + 0.12;
      engine.setVolume(0, now, 0);
      live.engine = engine;
      live.theme = theme;
      live.t0 = nextStart;
      engine.setVolume(0.9, now, 2.8);
      // Give the new arrangement its own fresh timeline; never schedule notes from the old loop origin.
      engine.schedule(now + 1.5, nextStart);
    }
    live.master.gain.cancelScheduledValues(live.ctx.currentTime);
    live.master.gain.setTargetAtTime(TARGET(), live.ctx.currentTime, 1.2);
    return;
  }
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AC();
  const master = ctx.createGain();
  master.gain.value = 0;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp).connect(ctx.destination);
  const engine = createEngine(ctx, master, (Date.now() % 1000) + 1, theme);
  const t0 = ctx.currentTime + 0.15;
  const tick = () => live && live.engine.schedule(live.ctx.currentTime + 1.5, live.t0);
  live = { ctx, master, timer: window.setInterval(tick, 250), t0, engine, theme };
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
