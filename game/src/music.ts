/**
 * Music, synthesised at runtime with Web Audio (no asset files), like the sound effects (src/sfx.ts). Composed music
 * can still replace it track by track; until then, this is meant to be worth listening to.
 *
 * **What it borrows from the genre** (Hollow Knight, Ori, Blasphemous, Sekiro, Nine Sols), not their notes:
 * - **A leitmotif.** One main theme (THEME_A/THEME_B) is the game's voice. It is bright (Bắc) on the title, in the
 *   forest and at home, and turns mournful (Oán, `toOan`) at dusk, at night and after a fight.
 * - **A region's own instruments carry the melody**, over soft low chords and a reverb room:
 *   đàn tranh (a plucked zither: Karplus-Strong strings, with nhấn bends), đàn bầu (the monochord: pure tone, wide
 *   glides and vibrato), sáo trúc (bamboo flute: breath and a late vibrato), trống, mõ, phách and a cồng gong.
 * - **Exploration breathes.** Composed sections with silences between them, not a constant stream of notes.
 * - **A fight is an ostinato that builds.** The boss track keeps its bass line and drums, and adds the tranh, the mõ,
 *   then the fight theme and the gong as the boss's phase (intensity) rises.
 *
 * The material is Vietnamese pentatonic (ngũ cung), on D:
 * - **Bắc** (D E G A B): bright.
 * - **Oán** (D F G A C): mournful. `toOan` maps a Bắc melody onto it (E→F, B→C), so the theme can grieve.
 *
 * Each track is a list of sections. A section schedules its notes ahead of time on Web Audio's clock (not the game's,
 * so hit-stop never stutters the music) and returns when it ends. Changing track crossfades. `music.render` plays a
 * track into an OfflineAudioContext, for listening outside the game (playtest/music-preview.cjs).
 */
import { audioContext, onAudioUnlock } from "./sfx";
import { Rng } from "./core/rng";

export type Track = "title" | "forest" | "home" | "dusk" | "indoor" | "night" | "boss" | "aftermath";

type Ctx = BaseAudioContext;

/** Mix level at full volume; the player's music setting (0–1) scales it. */
const MIX = 0.9;
let musicVolume = 0.6;
let duck = 1;
let out: GainNode | null = null;
let wanted: { track: Track; intensity: number } | null = null;

interface Runner {
  track: Track;
  ctx: Ctx;
  /** Dry and reverb-send inputs of this track; both fade together when it changes. */
  dry: GainNode;
  wet: GainNode;
  next: number;
  /** Bars played (the boss), or sections played (the others). */
  step: number;
  intensity: number;
  /** The intensity the boss track last played, to mark a rise with the gong. */
  heard: number;
  rng: Rng;
  layers: AudioScheduledSourceNode[];
  stopAt: number;
  /** The last melody note, for a glide (~) into the next. */
  prevF: number;
}

let current: Runner | null = null;
const fading: Runner[] = [];
let timer: ReturnType<typeof setInterval> | null = null;

/* ------------------------------------------------------------ pitch and notation */

const LETTER: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "A4" → Hz. */
function hz(name: string): number {
  const m = /^([A-G])(\d)$/.exec(name);
  if (!m) throw new Error(`bad note ${name}`);
  return 440 * Math.pow(2, (12 * (Number(m[2]) + 1) + LETTER[m[1]] - 69) / 12);
}

/** Bắc → Oán: E→F, B→C (one octave up, as C lies above B). Works on melodies and chords alike. */
function toOan(s: string): string {
  return s.replace(/([A-G])(\d)/g, (_, l: string, o: string) => (l === "E" ? `F${o}` : l === "B" ? `C${Number(o) + 1}` : `${l}${o}`));
}
/** Transpose every note by whole octaves. */
function octave(s: string, by: number): string {
  return s.replace(/([A-G])(\d)/g, (_, l: string, o: string) => `${l}${Number(o) + by}`);
}

/**
 * A melody: space-separated notes, bars split by "|". A note is `[~]NAME[:beats][ornaments]`, or `-:beats` for a rest.
 * `~` glides in from the previous note (vuốt). Ornaments: `n` nhấn (bend up a tone and back), `m` a half-tone nhấn,
 * `r` rung (vibrato).
 */
interface Note { f: number | null; beats: number; glide: boolean; bend: number; vib: boolean }
function bars(mel: string): Note[][] {
  return mel.split("|").map((bar) => bar.trim().split(/\s+/).filter(Boolean).map((tok) => {
    const m = /^(~?)([A-G]\d|-)(?::([\d.]+))?([nmr]*)$/.exec(tok);
    if (!m) throw new Error(`bad token ${tok}`);
    return {
      f: m[2] === "-" ? null : hz(m[2]), beats: m[3] ? Number(m[3]) : 1, glide: m[1] === "~",
      bend: m[4].includes("n") ? 2 : m[4].includes("m") ? 1 : 0, vib: m[4].includes("r"),
    };
  }));
}

/* ------------------------------------------------------------ the room: reverb and a gentle compressor */

interface Bus { dry: GainNode; wet: GainNode }
const buses = new WeakMap<Ctx, Bus>();
const noises = new WeakMap<Ctx, AudioBuffer>();

/** A stereo room: decaying, darkened noise, with a short pre-delay. */
function impulse(c: Ctx, sec: number): AudioBuffer {
  const sr = c.sampleRate, len = Math.floor(sr * sec), pre = Math.floor(sr * 0.018);
  const b = c.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch); let lp = 0;
    for (let i = pre; i < len; i++) {
      const k = (i - pre) / (len - pre);
      lp += (Math.random() * 2 - 1 - lp) * (0.5 - 0.42 * k); // darker as it decays
      d[i] = lp * Math.exp(-6.9 * k);
    }
  }
  return b;
}

function bus(c: Ctx, dest: AudioNode): Bus {
  const have = buses.get(c); if (have) return have;
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -18; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.3;
  const makeup = c.createGain(); makeup.gain.value = 1.4; // +3 dB after the compressor
  comp.connect(makeup).connect(dest);
  const dry = c.createGain(); dry.connect(comp);
  const verb = c.createConvolver(); verb.buffer = impulse(c, 3.4);
  const ret = c.createGain(); ret.gain.value = 0.55; verb.connect(ret).connect(comp);
  const wet = c.createGain(); wet.connect(verb);
  const b = { dry, wet }; buses.set(c, b); return b;
}

function noise(c: Ctx): AudioBuffer {
  let b = noises.get(c);
  if (!b) {
    b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
    const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    noises.set(c, b);
  }
  return b;
}

/** Route a voice to the track: dry, plus `wet` of it into the room. */
function send(r: Runner, node: AudioNode, wet: number): void {
  node.connect(r.dry);
  const s = r.ctx.createGain(); s.gain.value = wet; node.connect(s).connect(r.wet);
}

const waves = new WeakMap<Ctx, Map<string, PeriodicWave>>();
/** A tone from harmonic amplitudes (index 1 = fundamental). */
function wave(c: Ctx, harmonics: number[]): PeriodicWave {
  let m = waves.get(c); if (!m) { m = new Map(); waves.set(c, m); }
  const key = harmonics.join(","); let w = m.get(key);
  if (!w) { w = c.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics)); m.set(key, w); }
  return w;
}

/** A vibrato on `param` (a frequency or playback rate) that fades in from `from` to `to`. */
function vibrato(c: Ctx, param: AudioParam, base: number, depth: number, rate: number, from: number, to: number, end: number): void {
  const lfo = c.createOscillator(), g = c.createGain();
  lfo.frequency.value = rate;
  g.gain.setValueAtTime(0, from); g.gain.linearRampToValueAtTime(base * depth, to);
  lfo.connect(g).connect(param); lfo.start(from); lfo.stop(end);
}

/* ------------------------------------------------------------ instruments */

interface Play { from?: number; bend?: number; vib?: boolean }

const strings = new WeakMap<Ctx, Map<number, { buf: AudioBuffer; rate: number }>>();
/**
 * A Karplus-Strong string: a burst of soft noise circulating in a delay line one period long, averaged (and damped)
 * each pass. High strings die sooner. Rendered once per pitch and cached; `rate` corrects the whole-sample period.
 */
function string(c: Ctx, f: number): { buf: AudioBuffer; rate: number } {
  let m = strings.get(c); if (!m) { m = new Map(); strings.set(c, m); }
  const key = Math.round(f * 100); const have = m.get(key); if (have) return have;
  const sr = c.sampleRate, n = Math.max(2, Math.floor(sr / f - 0.5)), len = Math.floor(sr * 3.2);
  const t60 = Math.min(3.6, 2.6 * Math.sqrt(220 / f)), rho = Math.pow(0.001, 1 / (f * t60));
  const buf = c.createBuffer(1, len, sr), y = buf.getChannelData(0);
  let s = 0;
  for (let i = 0; i < n; i++) { s += (Math.random() * 2 - 1 - s) * 0.55; y[i] = s; } // a soft (finger, not pick) pluck
  let mean = 0; for (let i = 0; i < n; i++) mean += y[i] / n;
  for (let i = 0; i < n; i++) y[i] -= mean;
  for (let i = n; i < len; i++) y[i] = rho * 0.5 * (y[i - n] + (i - n - 1 >= 0 ? y[i - n - 1] : 0));
  const v = { buf, rate: ((n + 0.5) * f) / sr }; m.set(key, v); return v;
}

/** Đàn tranh: a plucked string. Nhấn bends the pitch up after the pluck and lets it back; a glide slides in. */
function tranh(r: Runner, f: number, t: number, peak = 0.32, o: Play = {}): void {
  const c = r.ctx, { buf, rate } = string(c, f), s = c.createBufferSource(), g = c.createGain(), hp = c.createBiquadFilter();
  s.buffer = buf;
  const p = s.playbackRate;
  if (o.from) { p.setValueAtTime(rate * (o.from / f), t); p.exponentialRampToValueAtTime(rate, t + 0.14); }
  else p.setValueAtTime(rate, t);
  if (o.bend) {
    const up = rate * Math.pow(2, o.bend / 12);
    p.setValueAtTime(rate, t + 0.16); p.linearRampToValueAtTime(up, t + 0.36); p.setValueAtTime(up, t + 0.5); p.linearRampToValueAtTime(rate, t + 0.78);
  }
  if (o.vib) vibrato(c, p, rate, 0.007, 5.5, t + 0.3, t + 0.8, t + 3.2);
  hp.type = "highpass"; hp.frequency.value = 90;
  g.gain.value = peak;
  s.connect(hp).connect(g); send(r, g, 0.28);
  s.start(t); s.stop(t + 3.2);
}

/** Đàn bầu: a pure, singing tone from one string's harmonics, with its wide glides and a slow vibrato. */
function bau(r: Runner, f: number, t: number, dur: number, peak = 0.16, o: Play = {}): void {
  const c = r.ctx, osc = c.createOscillator(), g = c.createGain(), end = t + dur + 0.9;
  osc.setPeriodicWave(wave(c, [0, 1, 0.32, 0.1, 0.05, 0.02]));
  const fr = osc.frequency;
  if (o.from) { fr.setValueAtTime(o.from, t); fr.exponentialRampToValueAtTime(f, t + Math.min(0.35, dur * 0.4)); }
  else fr.setValueAtTime(f, t);
  if (o.bend && dur > 0.6) {
    const up = f * Math.pow(2, o.bend / 12), b0 = t + dur * 0.35;
    fr.setValueAtTime(f, b0); fr.exponentialRampToValueAtTime(up, b0 + 0.22); fr.setValueAtTime(up, b0 + 0.3); fr.exponentialRampToValueAtTime(f, b0 + 0.55);
  }
  if (o.vib || dur > 0.7) vibrato(c, fr, f, 0.009, 4.8, t + 0.25, t + Math.max(0.5, dur * 0.8), end);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.012);
  g.gain.setTargetAtTime(peak * 0.4, t + 0.05, 0.35);
  g.gain.setTargetAtTime(0.0001, t + dur, 0.25);
  osc.connect(g); send(r, g, 0.38);
  osc.start(t); osc.stop(end);
  click(r, t, 2200, peak * 0.25);
}

/** Sáo trúc: a breathy flute. It scoops up into the note, and its vibrato comes in late. */
function sao(r: Runner, f: number, t: number, dur: number, peak = 0.12, o: Play = {}): void {
  const c = r.ctx, osc = c.createOscillator(), g = c.createGain(), end = t + dur + 0.4;
  osc.setPeriodicWave(wave(c, [0, 1, 0.14, 0.05, 0.02]));
  const fr = osc.frequency;
  if (o.from) { fr.setValueAtTime(o.from, t); fr.exponentialRampToValueAtTime(f, t + 0.12); }
  else { fr.setValueAtTime(f * Math.pow(2, -0.45 / 12), t); fr.exponentialRampToValueAtTime(f, t + 0.07); }
  if (o.bend && dur > 0.5) {
    const up = f * Math.pow(2, o.bend / 12), b0 = t + dur * 0.4;
    fr.setValueAtTime(f, b0); fr.exponentialRampToValueAtTime(up, b0 + 0.12); fr.exponentialRampToValueAtTime(f, b0 + 0.32);
  }
  if (dur > 0.45 || o.vib) vibrato(c, fr, f, 0.006, 5.2, t + Math.min(0.3, dur * 0.5), t + Math.min(0.8, dur), end);
  const env = (gn: GainNode, pk: number) => {
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(pk, t + 0.06);
    gn.gain.setTargetAtTime(pk * 0.78, t + 0.08, 0.3); gn.gain.setTargetAtTime(0.0001, t + dur, 0.08);
  };
  env(g, peak); osc.connect(g); send(r, g, 0.45);
  // breath: noise around the note
  const n = c.createBufferSource(), bp = c.createBiquadFilter(), ng = c.createGain();
  n.buffer = noise(c); n.loop = true; bp.type = "bandpass"; bp.frequency.value = f * 1.5; bp.Q.value = 1.2;
  env(ng, peak * 0.22); n.connect(bp).connect(ng); send(r, ng, 0.45);
  osc.start(t); osc.stop(end); n.start(t, Math.random()); n.stop(end);
}

/** Low strings: each note two slightly detuned saws, darkened, slow to swell and to fade. */
function pad(r: Runner, notes: string[], t: number, dur: number, level = 0.02): void {
  const c = r.ctx, g = c.createGain(), lp = c.createBiquadFilter(), end = t + dur + 2.6;
  lp.type = "lowpass"; lp.frequency.value = 820; lp.Q.value = 0.4;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level, t + Math.min(1.6, dur * 0.5));
  g.gain.setValueAtTime(level, t + dur); g.gain.linearRampToValueAtTime(0.0001, end);
  lp.connect(g); send(r, g, 0.55);
  for (const name of notes) for (const cents of [-6, 6]) {
    const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz(name); o.detune.value = cents;
    o.connect(lp); o.start(t); o.stop(end);
  }
}

/** A short filtered-noise transient (a pluck's or a mallet's attack). */
function click(r: Runner, t: number, f: number, peak: number, dur = 0.02, type: BiquadFilterType = "bandpass", wet = 0.2): void {
  const c = r.ctx, s = c.createBufferSource(), bq = c.createBiquadFilter(), g = c.createGain();
  s.buffer = noise(c); bq.type = type; bq.frequency.value = f;
  g.gain.setValueAtTime(peak, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(bq).connect(g); send(r, g, wet);
  s.start(t, Math.random()); s.stop(t + dur + 0.02);
}

/** A falling-pitch membrane: the big trống (low) or a trống cơm (higher, shorter). */
function membrane(r: Runner, t: number, f0: number, f1: number, dur: number, peak: number, wet: number): void {
  const c = r.ctx, o = c.createOscillator(), g = c.createGain();
  o.type = "sine"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.7);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); send(r, g, wet); o.start(t); o.stop(t + dur + 0.02);
}
const trong = (r: Runner, t: number, peak = 0.6) => { membrane(r, t, 96, 44, 0.55, peak, 0.16); click(r, t, 380, peak * 0.4, 0.06, "lowpass", 0.1); };
const trongCom = (r: Runner, t: number, peak = 0.32) => { membrane(r, t, 230, 168, 0.2, peak, 0.18); click(r, t, 1300, peak * 0.35, 0.025); };
/** Mõ: a hollow wooden knock (two short partials). */
function mo(r: Runner, t: number, peak = 0.12): void {
  for (const [f, k] of [[1180, 1], [2650, 0.35]] as const) membrane(r, t, f, f * 0.94, 0.07, peak * k, 0.22);
}
/** Phách: bamboo clappers. */
const phach = (r: Runner, t: number, peak = 0.08) => click(r, t, 3400, peak, 0.035, "bandpass", 0.25);

/** Cồng: a gong. Inharmonic partials, each a slightly detuned pair (so it beats), the high ones dying first. */
function gong(r: Runner, f: number, t: number, peak = 0.16): void {
  const c = r.ctx;
  const parts = [[1, 1, 7], [1.48, 0.5, 5], [2.02, 0.42, 4], [2.74, 0.26, 3], [3.76, 0.14, 2.2]] as const;
  for (const [mul, amp, dur] of parts) for (const det of [-1.5, 1.5]) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = "sine"; o.frequency.value = f * mul + det;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak * amp * 0.5, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); send(r, g, 0.5); o.start(t); o.stop(t + dur + 0.05);
  }
  click(r, t, 260, peak * 0.6, 0.08, "lowpass", 0.3);
}

/** Wind: looped, band-passed noise whose centre drifts. A continuous layer. */
function wind(r: Runner, level: number): void {
  const c = r.ctx, s = c.createBufferSource(), bq = c.createBiquadFilter(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
  s.buffer = noise(c); s.loop = true; bq.type = "bandpass"; bq.frequency.value = 520; bq.Q.value = 0.7; g.gain.value = level;
  lfo.frequency.value = 0.05; lg.gain.value = 280; lfo.connect(lg).connect(bq.frequency);
  s.connect(bq).connect(g); send(r, g, 0.3);
  const t = c.currentTime; s.start(t); lfo.start(t); r.layers.push(s, lfo);
}

/* ------------------------------------------------------------ playing melodies */

type Lead = "tranh" | "bau" | "sao";

/** Play bar `i` of a melody on an instrument from `t`; returns the bar's end. */
function playBar(r: Runner, lead: Lead, bar: Note[], t: number, spb: number, peak: number): number {
  for (const n of bar) {
    const dur = n.beats * spb;
    if (n.f !== null) {
      const o: Play = { bend: n.bend, vib: n.vib, from: n.glide && r.prevF ? r.prevF : undefined };
      if (lead === "tranh") tranh(r, n.f, t, peak, o);
      else if (lead === "bau") bau(r, n.f, t, dur * 0.95, peak, o);
      else sao(r, n.f, t, dur * 0.92, peak, o);
      r.prevF = n.f;
    }
    t += dur;
  }
  return t;
}
/** A whole melody, bar after bar, with an optional chord under each bar. */
function phrase(r: Runner, lead: Lead, mel: string, t: number, spb: number, peak: number, chords?: string[][], padLevel = 0.018): number {
  const bs = bars(mel);
  bs.forEach((b, i) => {
    if (chords) pad(r, chords[i % chords.length], t, 4 * spb, padLevel);
    t = playBar(r, lead, b, t, spb, peak);
  });
  return t;
}

/** A tranh arpeggio across one bar of eight eighth notes on a chord (root, fifth, octave, colour). */
function arp(r: Runner, chord: string[], t: number, spb: number, peak: number, pattern = [0, 1, 2, 3, 2, 1, 3, 1]): number {
  const fs = [hz(chord[0]), hz(chord[1]), hz(chord[0]) * 2, hz(chord[2])];
  pattern.forEach((p, i) => tranh(r, fs[p], t + (i * spb) / 2, peak * (i === 0 ? 1 : i % 2 === 0 ? 0.72 : 0.55)));
  return t + 4 * spb;
}

/* ------------------------------------------------------------ the material */

/** The main theme, in Bắc: a call (A, ending open on A) and its answer (B, coming home to D). */
const THEME_A = "A4:1.5 B4:.5 D5:2n | E5:1 D5:1 B4:1.5 A4:.5 | G4:1 A4:1 B4:1 D5:1 | A4:4r";
const THEME_B = "A4:1.5 B4:.5 D5:2n | E5:1 G5:1 E5:1.5 D5:.5 | B4:1 A4:1 G4:1.5 E4:.5 | D4:4r";
/** Open chords under the theme, one per bar. */
const CH_A = [["D3", "A3", "E4"], ["E3", "B3", "D4"], ["G2", "D3", "B3"], ["A2", "E3", "A3"]];
const CH_B = [["D3", "A3", "E4"], ["E3", "B3", "G3"], ["G2", "D3", "B3"], ["D3", "A3", "D4"]];
const oanChords = (cs: string[][]) => cs.map((c) => c.map(toOan));
/** Short motifs for the tranh between statements of the theme (the theme's head, its turn, its fall). */
const FRAGMENTS = ["D5:.5 E5:.5 D5:1 B4:2n", "G4:.5 A4:.5 B4:1 A4:2r", "E5:1 D5:.5 B4:.5 A4:2"];

/** The fight theme, in Oán: eight bars over the boss's ostinato. */
const FIGHT = "D5:1 C5:.5 A4:.5 G4:1 A4:1n | F4:.5 G4:.5 A4:1 C5:2r | D5:.5 F5:.5 D5:.5 C5:.5 A4:1 G4:1 | A4:4n"
  + " | G4:1 A4:.5 C5:.5 D5:2n | F5:1 D5:.5 C5:.5 A4:2 | G4:.5 A4:.5 G4:.5 F4:.5 D4:1 F4:1 | D4:4r";
/** The boss's bass line, a bar of eighths each, in a four-bar cycle. */
const OSTINATO = [
  ["D2", "D2", "A2", "D2", "C3", "D2", "A2", "G2"],
  ["D2", "D2", "A2", "D2", "C3", "D2", "F2", "G2"],
  ["F2", "F2", "C3", "F2", "D3", "F2", "C3", "A2"],
  ["G2", "G2", "D3", "G2", "A2", "G2", "F2", "A2"],
];
const BOSS_CHORDS = [["D3", "A3", "C4"], ["D3", "A3", "F4"], ["F3", "C4", "A4"], ["G3", "D4", "A4"]];

/** A bass note: a darkened saw (the boss's ostinato only). */
function bass(r: Runner, f: number, t: number, dur: number, peak = 0.11): void {
  const c = r.ctx, o = c.createOscillator(), g = c.createGain(), lp = c.createBiquadFilter();
  o.type = "sawtooth"; o.frequency.value = f; lp.type = "lowpass"; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(260, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(lp).connect(g); send(r, g, 0.08); o.start(t); o.stop(t + dur + 0.05);
}

const spbOf = (bpm: number) => 60 / bpm;
const pick = <T>(r: Runner, xs: readonly T[]): T => xs[Math.floor(r.rng.next() * xs.length)];

type Section = (r: Runner, t: number) => number;
interface TrackDef { start: (r: Runner) => void; sections: Section[] }

/** Silence for `beats`, except perhaps one low string (exploration breathes). */
const rest = (bpm: number, beats: number, scale: "bac" | "oan", peak = 0.18): Section => (r, t) => {
  const spb = spbOf(bpm);
  if (r.rng.next() < 0.6) tranh(r, hz(pick(r, scale === "bac" ? ["D3", "A3", "D4"] : ["D3", "A3", "C4"])), t + spb, peak, { vib: true });
  return t + beats * spb;
};

const TRACKS: Record<Track, TrackDef> = {
  /** The theme on sáo over the low strings, the tranh rolling each chord; then quiet. */
  title: {
    start: (r) => wind(r, 0.014),
    sections: [
      (r, t) => { const spb = spbOf(64); CH_A.forEach((c, i) => arp(r, c, t + i * 4 * spb, spb, 0.14, [0, 1, 2, 3, 2, 3, 2, 1])); return phrase(r, "sao", THEME_A, t, spb, 0.13, CH_A); },
      (r, t) => { const spb = spbOf(64); CH_B.forEach((c, i) => arp(r, c, t + i * 4 * spb, spb, 0.14, [0, 1, 2, 3, 2, 3, 2, 1])); return phrase(r, "sao", THEME_B, t, spb, 0.13, CH_B); },
      rest(64, 12, "bac"),
    ],
  },
  /** Morning: a light tranh ostinato; the sáo takes up the theme, a fragment answers; and it breathes. */
  forest: {
    start: (r) => wind(r, 0.02),
    sections: [
      (r, t) => { const spb = spbOf(84); for (const c of CH_A) t = arp(r, c, t, spb, 0.16); return t; },
      (r, t) => {
        const spb = spbOf(84), t0 = t;
        [...CH_A, ...CH_B].forEach((c, i) => arp(r, c, t0 + i * 4 * spb, spb, 0.11));
        t = phrase(r, "sao", THEME_A, t0, spb, 0.11);
        return phrase(r, "sao", THEME_B, t, spb, 0.11);
      },
      (r, t) => {
        const spb = spbOf(84), t0 = t;
        CH_B.forEach((c, i) => arp(r, c, t0 + i * 4 * spb, spb, 0.1));
        playBar(r, "tranh", bars(pick(r, FRAGMENTS))[0], t0 + 4 * spb, spb, 0.26);
        playBar(r, "tranh", bars(pick(r, FRAGMENTS))[0], t0 + 12 * spb, spb, 0.24);
        return t0 + 16 * spb;
      },
      rest(84, 10, "bac"),
    ],
  },
  /** Home: the tranh sings the call, the đàn bầu answers, over warm low strings. */
  home: {
    start: () => undefined,
    sections: [
      (r, t) => phrase(r, "tranh", THEME_A, t, spbOf(72), 0.5, CH_A, 0.014),
      (r, t) => phrase(r, "bau", THEME_B, t, spbOf(72), 0.15, CH_B, 0.014),
      rest(72, 8, "bac", 0.2),
    ],
  },
  /** Dusk: the theme turns: the đàn bầu sings it in Oán, slowly, the tranh barely there. */
  dusk: {
    start: (r) => wind(r, 0.012),
    sections: [
      (r, t) => phrase(r, "bau", toOan(THEME_A), t, spbOf(63), 0.15, oanChords(CH_A), 0.016),
      rest(63, 6, "oan"),
      (r, t) => {
        const spb = spbOf(63), t0 = t;
        oanChords(CH_B).forEach((c, i) => arp(r, c, t0 + i * 4 * spb, spb, 0.09, [0, 1, 2, 1, 3, 1, 2, 1]));
        return phrase(r, "bau", toOan(THEME_B), t0, spb, 0.14);
      },
      rest(63, 10, "oan"),
    ],
  },
  /** Night at home: a single string now and then, a held chord, once in a while the đàn bầu. */
  indoor: {
    start: () => undefined,
    sections: [
      (r, t) => { const spb = spbOf(56); pad(r, ["D3", "A3"], t, 8 * spb, 0.024); tranh(r, hz(pick(r, ["A4", "C5", "D5", "G4"])), t + spb, 0.4, { vib: true }); return t + 8 * spb; },
      (r, t) => { const spb = spbOf(56); if (r.rng.next() < 0.5) return phrase(r, "bau", "A4:2 ~G4:2r | -:4", t, spb, 0.2); tranh(r, hz(pick(r, ["F4", "A4", "C5"])), t, 0.36, { bend: 1 }); return t + 8 * spb; },
    ],
  },
  /** The village at night: the sáo, low, carries fragments of the theme in Oán; wind; a far gong. */
  night: {
    start: (r) => wind(r, 0.035),
    sections: [
      (r, t) => { const spb = spbOf(60); return phrase(r, "sao", octave(toOan(THEME_A), -1), t, spb, 0.12, oanChords(CH_A), 0.012); },
      (r, t) => { const spb = spbOf(60); if (r.rng.next() < 0.5) gong(r, hz("D2"), t, 0.06); return t + 12 * spb; },
      (r, t) => { const spb = spbOf(60); return phrase(r, "sao", octave(toOan(THEME_B), -1), t, spb, 0.11, oanChords(CH_B), 0.012); },
      rest(60, 16, "oan", 0.12),
    ],
  },
  /** After a fight: a gong, then the đàn bầu alone with the whole theme in Oán. */
  aftermath: {
    start: (r) => gong(r, hz("D2"), r.ctx.currentTime + 0.3, 0.12),
    sections: [
      (r, t) => { const spb = spbOf(54); t = phrase(r, "bau", toOan(THEME_A), t + spb, spb, 0.15, oanChords(CH_A), 0.012); return phrase(r, "bau", toOan(THEME_B), t, spb, 0.14, oanChords(CH_B), 0.012); },
      rest(54, 8, "oan"),
    ],
  },
  /**
   * The fight, 120 BPM, one bar per section. Intensity follows the boss's phase:
   * 1: trống, bass ostinato, low strings; 2: adds the mõ and a tranh line; 3: the fight theme on sáo, the đàn bầu
   * below it, phách, doubled drums. A rise in intensity is marked by the gong.
   */
  boss: {
    start: () => undefined,
    sections: [(r, t) => {
      const spb = spbOf(120), s16 = spb / 4, bar = r.step, k = r.intensity, cyc = bar % 4;
      if (k > r.heard || bar === 0 || (k >= 3 && bar % 8 === 0)) gong(r, hz("D2"), t, k > r.heard ? 0.2 : 0.12);
      r.heard = k;
      for (let s = 0; s < 16; s++) {
        const ts = t + s * s16;
        if (s === 0 || s === 6 || s === 10 || (k >= 3 && s === 8)) trong(r, ts, s === 0 ? 0.62 : 0.48);
        if (s === 3 || s === 12 || (k >= 2 && s === 14) || (k >= 3 && (s === 7 || s === 15))) trongCom(r, ts, s === 12 ? 0.3 : 0.22);
        if (k >= 2 && s % 4 === 2) mo(r, ts, 0.11);
        if (k >= 3 && s % 2 === 1) phach(r, ts, 0.05);
      }
      OSTINATO[cyc].forEach((n, i) => bass(r, hz(n), t + i * 2 * s16, 2 * s16 * 0.9, i === 0 ? 0.13 : 0.1));
      if (cyc === 0) pad(r, BOSS_CHORDS[(bar / 4) % 4 | 0], t, 16 * spb, 0.012);
      if (k >= 2) {
        const ch = BOSS_CHORDS[cyc].map((n) => octave(n, 1));
        for (let i = 0; i < 8; i++) tranh(r, hz(ch[[0, 1, 2, 1, 0, 2, 1, 2][i]]), t + i * 2 * s16, i % 2 ? 0.1 : 0.14);
      }
      if (k >= 3) {
        const b = bars(FIGHT)[bar % 8];
        playBar(r, "sao", b, t, spb, 0.12);
        if (bar % 2 === 1) bau(r, hz(pick(r, ["D4", "A3", "C4"])), t, 4 * spb * 0.9, 0.08, { bend: 2 });
      }
      r.step++;
      return t + 4 * spb;
    }],
  },
};

/* ------------------------------------------------------------ scheduling */

function generate(r: Runner, until: number, now: number): void {
  const def = TRACKS[r.track];
  while (r.next < until && (r.stopAt === 0 || r.next < r.stopAt)) {
    const sec = def.sections[(r.track === "boss" ? 0 : r.step) % def.sections.length];
    r.next = sec(r, Math.max(r.next, now + 0.02));
    if (r.track !== "boss") r.step++;
  }
}

function tick(): void {
  const c = audioContext(); if (!c) return;
  const horizon = c.currentTime + 0.4;
  for (const r of [current, ...fading]) if (r) generate(r, horizon, c.currentTime);
  for (let i = fading.length - 1; i >= 0; i--) {
    const r = fading[i];
    if (c.currentTime > r.stopAt + 0.1) { r.layers.forEach((n) => { try { n.stop(); } catch { /* already stopped */ } }); r.dry.disconnect(); r.wet.disconnect(); fading.splice(i, 1); }
  }
}

function ensureOut(c: AudioContext): GainNode {
  if (!out) { out = c.createGain(); out.gain.value = MIX * musicVolume * duck; out.connect(c.destination); }
  if (!timer) timer = setInterval(tick, 50);
  return out;
}

function runner(c: Ctx, b: Bus, track: Track, intensity: number, start: number): Runner {
  const dry = c.createGain(), wet = c.createGain();
  dry.connect(b.dry); wet.connect(b.wet);
  const r: Runner = { track, ctx: c, dry, wet, next: start, step: 0, intensity, heard: intensity, rng: new Rng(track.length * 7919 + 17), layers: [], stopAt: 0, prevF: 0 };
  TRACKS[track].start(r);
  return r;
}

function start(track: Track, intensity: number): void {
  const c = audioContext(); if (!c) return;
  const now = c.currentTime;
  if (current) fadeOut(current, 1.4);
  const r = runner(c, bus(c, ensureOut(c)), track, intensity, now + 0.3);
  for (const g of [r.dry, r.wet]) { g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(1, now + 1.6); }
  current = r;
}

function fadeOut(r: Runner, sec: number): void {
  const now = r.ctx.currentTime;
  for (const g of [r.dry, r.wet]) {
    g.gain.cancelScheduledValues(now); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + sec);
  }
  r.stopAt = now + sec;
  fading.push(r);
  if (current === r) current = null;
}

export const music = {
  /** Switch to a track (crossfade). Before audio is unlocked, it starts with the first key press. */
  play(track: Track, intensity = 1): void {
    wanted = { track, intensity };
    if (current?.track === track) { current.intensity = intensity; return; }
    if (audioContext()) start(track, intensity);
  },
  /** Raise or lower the current track's intensity (the fight follows the boss's phase). */
  setIntensity(n: number): void { if (wanted) wanted.intensity = n; if (current) current.intensity = n; },
  stop(sec = 1.4): void { wanted = null; if (current && audioContext()) fadeOut(current, sec); },
  /** Lowers the music under menus. */
  duck(on: boolean): void { duck = on ? 0.35 : 1; if (out) out.gain.setTargetAtTime(MIX * musicVolume * duck, audioContext()!.currentTime, 0.15); },
  get track(): Track | null { return current?.track ?? null; },
  /**
   * Render a track offline (for listening outside the game: playtest/music-preview.cjs). `phases` splits the length
   * evenly between intensities (the boss: [1, 2, 3]).
   */
  async render(track: Track, seconds: number, phases: number[] = [1], sampleRate = 44100): Promise<AudioBuffer> {
    const c = new OfflineAudioContext(2, Math.ceil(seconds * sampleRate), sampleRate);
    const master = c.createGain(); master.gain.value = MIX * 0.6; master.connect(c.destination);
    const r = runner(c, bus(c, master), track, phases[0], 0.3);
    const slice = seconds / phases.length;
    // Schedule bar by bar so each section sees the intensity of its own time.
    while (r.next < seconds) { r.intensity = phases[Math.min(phases.length - 1, Math.floor(r.next / slice))]; generate(r, r.next + 0.01, 0); }
    return c.startRendering();
  },
};

export function setMusicVolume(v: number): void {
  musicVolume = Math.max(0, Math.min(1, v));
  const c = audioContext();
  if (out && c) out.gain.setTargetAtTime(MIX * musicVolume * duck, c.currentTime, 0.1);
}

onAudioUnlock(() => { if (wanted && !current) start(wanted.track, wanted.intensity); });
