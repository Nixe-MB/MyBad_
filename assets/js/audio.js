/* ===========================================================================
   audio.js — everything you can hear:
   • SFX      synthesized sound effects (4 packs) + formant-synth meows (and optional real samples)
   • Lofi     generative lofi radio: 12 tracks, shuffle / repeat / auto-next, crossfades
   • Amb      ambience mixer (rain, thunder, wind, fire, café, ocean, crickets, typing, fan)
   • Radio    draggable floating player that stays on every page
   No audio files needed — it is all generated live in the browser.
   =========================================================================== */
(function () {
'use strict';
const { S, $, $$, h, rand, ri, pick, clamp, store, toast, settings, saveSettings, onLeave } = App;
const AC = window.AudioContext || window.webkitAudioContext;
let ctx = null, sfxBus = null, unlocked = false;
['pointerdown', 'keydown', 'touchstart'].forEach(ev => addEventListener(ev, () => { unlocked = true; }, { capture: true, passive: true }));
function audio() {
  if (!AC || !unlocked) return null;
  if (!ctx) { ctx = new AC(); sfxBus = ctx.createGain(); sfxBus.connect(ctx.destination); }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}
let noiseBuf = null, brownBuf = null;
function buffers() {
  if (noiseBuf) return;
  const n = ctx.sampleRate * 4; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate); brownBuf = ctx.createBuffer(1, n, ctx.sampleRate);
  const a = noiseBuf.getChannelData(0), b = brownBuf.getChannelData(0); let last = 0;
  for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a[i] = w; last = (last + 0.02 * w) / 1.02; b[i] = last * 3.5; }
}
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

/* ===================================================================== SFX */
const SFX = {
  tone(f, d = 0.08, type = 'square', v = 0.12, to = null, when = 0) {
    if (!settings.sfx) return; const c = audio(); if (!c) return;
    const pk = settings.sfxPack; let m = 1;
    if (pk === 'soft') { type = 'sine'; v *= 0.9; } else if (pk === 'cute') { type = 'triangle'; m = 1.26; } else if (pk === 'arcade') { if (type === 'sine') type = 'square'; v *= 0.8; }
    const t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f * m, t); if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to * m), t + d);
    const vol = v * settings.sfxVol * 2; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + d + 0.03);
  },
  noise(d = 0.04, v = 0.1, f = 2000, when = 0, type = 'highpass', f2 = null) {
    if (!settings.sfx) return; const c = audio(); if (!c) return; buffers();
    const t = c.currentTime + when, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + d); fl.Q.value = type === 'bandpass' ? 2 : 0.7;
    g.gain.setValueAtTime(v * settings.sfxVol * 2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.buffer = noiseBuf; s.connect(fl); fl.connect(g); g.connect(sfxBus); s.start(t, Math.random() * 3); s.stop(t + d + 0.03);
  },
  arp(notes, d = 0.1, type = 'square', v = 0.09, gap = 0.07) { notes.forEach((f, i) => this.tone(f, d, type, v, null, i * gap)); },
  play(n) { const f = R[n]; if (f) { try { f.call(SFX); } catch (e) {} } },
  meow(kind) { meow(kind); },
  get names() { return Object.keys(R); }
};
const R = {
  click() { this.tone(900, 0.05, 'square', 0.1, 450); }, hover() { this.tone(1500, 0.02, 'triangle', 0.04); }, tick() { this.tone(2200, 0.012, 'square', 0.05); },
  type() { this.noise(0.025, 0.12, 3000); }, blip() { this.tone(rand(500, 1500), 0.05, 'square', 0.08); }, select() { this.tone(700, 0.04, 'square', 0.09); this.tone(1050, 0.06, 'square', 0.09, null, 0.04); },
  back() { this.tone(600, 0.05, 'square', 0.09); this.tone(400, 0.07, 'square', 0.09, null, 0.05); },
  open() { this.arp([523, 659, 784], 0.09, 'triangle', 0.12, 0.05); }, close() { this.arp([784, 523], 0.09, 'triangle', 0.1, 0.05); },
  ok() { this.arp([523, 659, 784, 1047], 0.12, 'square', 0.09, 0.07); }, err() { this.tone(160, 0.25, 'sawtooth', 0.12, 80); },
  coin() { this.tone(988, 0.07, 'square', 0.1); this.tone(1319, 0.25, 'square', 0.1, null, 0.07); }, coin2() { this.tone(1319, 0.06, 'square', 0.09); this.tone(1760, 0.2, 'square', 0.09, null, 0.06); },
  pop() { this.tone(300, 0.08, 'sine', 0.2, 900); }, bubble() { this.tone(400, 0.09, 'sine', 0.15, 1300); this.tone(700, 0.07, 'sine', 0.1, 1500, 0.07); },
  whoosh() { this.noise(0.22, 0.09, 300, 0, 'bandpass', 3200); }, swish() { this.noise(0.14, 0.08, 4000, 0, 'bandpass', 800); },
  page() { this.noise(0.07, 0.1, 5000); this.noise(0.05, 0.07, 4000, 0.06); },
  levelup() { this.arp([523, 659, 784, 1047, 1319], 0.12, 'square', 0.09, 0.08); }, powerup() { for (let i = 0; i < 6; i++) this.tone(300 + i * 150, 0.07, 'square', 0.09, 400 + i * 160, i * 0.05); },
  laser() { this.tone(1800, 0.22, 'sawtooth', 0.09, 160); }, zap() { this.noise(0.12, 0.12, 2000, 0, 'bandpass', 8000); this.tone(900, 0.12, 'sawtooth', 0.08, 120); },
  jump() { this.tone(250, 0.16, 'square', 0.1, 750); }, boing() { this.tone(180, 0.35, 'sine', 0.25, 520); this.tone(520, 0.25, 'sine', 0.12, 220, 0.2); },
  chime() { this.tone(1568, 0.7, 'sine', 0.1); this.tone(2093, 0.55, 'sine', 0.07, null, 0.06); },
  bell() { [1, 2.76, 5.4].forEach((m, i) => this.tone(660 * m, 0.9 / (i + 1), 'sine', 0.09 / (i + 1))); },
  notify() { this.tone(880, 0.1, 'sine', 0.12); this.tone(1320, 0.18, 'sine', 0.12, null, 0.1); },
  sparkle() { for (let i = 0; i < 7; i++) this.tone(rand(1800, 4200), 0.09, 'sine', 0.06, null, i * 0.04); },
  drop() { this.tone(900, 0.2, 'sine', 0.15, 180); }, hit() { this.noise(0.08, 0.2, 800, 0, 'lowpass'); this.tone(140, 0.1, 'square', 0.12, 60); },
  boom() { this.noise(0.5, 0.35, 600, 0, 'lowpass', 60); this.tone(90, 0.5, 'sine', 0.3, 30); }, heart() { this.tone(520, 0.12, 'sine', 0.14); this.tone(620, 0.2, 'sine', 0.14, null, 0.12); },
  win() { this.arp([523, 659, 784, 659, 784, 1047], 0.14, 'square', 0.09, 0.1); }, lose() { this.arp([392, 349, 330, 262], 0.2, 'sawtooth', 0.09, 0.14); },
  clover() { this.arp([784, 988, 1175, 1568], 0.25, 'sine', 0.11, 0.09); this.sparkle(); },
  chaos() { for (let i = 0; i < 8; i++) this.tone(rand(150, 1800), 0.06, pick(['square', 'sawtooth', 'triangle']), 0.07, null, i * 0.06); },
  chirp() { this.tone(2400, 0.06, 'sine', 0.1, 3400); this.tone(3000, 0.06, 'sine', 0.1, 3800, 0.09); }, hiss() { this.noise(0.4, 0.12, 6000, 0, 'bandpass', 9000); },
  boot() { this.tone(100, 0.6, 'sawtooth', 0.08, 900); }, purr() { purr(); }, meow() { meow(); }, error2() { this.tone(220, 0.1, 'square', 0.1); this.tone(180, 0.18, 'square', 0.1, null, 0.12); },
  pluck() { this.tone(rand(300, 700), 0.35, 'triangle', 0.12); }, cheer() { for (let i = 0; i < 5; i++) this.noise(0.25, 0.08, 1200 + i * 300, i * 0.05, 'bandpass'); this.win(); }
};
function purr() {
  if (!settings.sfx) return; const c = audio(); if (!c) return; const t = c.currentTime, o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), g = c.createGain(), f = c.createBiquadFilter();
  o.type = 'sawtooth'; o.frequency.value = rand(24, 30); l.frequency.value = rand(20, 26); lg.gain.value = 0.5; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5 * settings.sfxVol, t + 0.3); g.gain.linearRampToValueAtTime(0.0001, t + 1.8);
  l.connect(lg); lg.connect(g.gain); f.type = 'lowpass'; f.frequency.value = 170; o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t); l.start(t); o.stop(t + 1.9); l.stop(t + 1.9);
}
/* ---- meow: formant synthesis (saw source → 3 moving vowel filters), 6 random variants, random pitch each time ---- */
const MEOWS = {
  meow:  { d: .66, f0: [[0, 310], [.15, 490], [.38, 580], [.72, 430], [1, 290]], F1: [[0, 340], [.2, 410], [.5, 820], [.85, 450], [1, 380]], F2: [[0, 1100], [.2, 2300], [.5, 1500], [.85, 950], [1, 800]], amp: [[0, 0], [.1, .8], [.5, 1], [.9, .55], [1, 0]], vib: [5.5, .02] },
  meow2: { d: 1.0, f0: [[0, 380], [.2, 620], [.5, 700], [.8, 460], [1, 270]], F1: [[0, 380], [.25, 450], [.55, 800], [.9, 420], [1, 360]], F2: [[0, 1300], [.25, 2500], [.55, 1600], [.9, 900], [1, 800]], amp: [[0, 0], [.08, .7], [.5, 1], [.92, .5], [1, 0]], vib: [6, .035] },
  mew:   { d: .34, f0: [[0, 520], [.3, 800], [1, 610]], F1: [[0, 420], [.5, 560], [1, 480]], F2: [[0, 2500], [.5, 2300], [1, 2000]], amp: [[0, 0], [.12, 1], [.7, .7], [1, 0]], vib: [7, .015] },
  mrow:  { d: .9, f0: [[0, 250], [.3, 400], [.6, 330], [1, 250]], F1: [[0, 500], [.4, 760], [1, 400]], F2: [[0, 1300], [.4, 1700], [1, 900]], amp: [[0, 0], [.1, .8], [.5, 1], [1, 0]], vib: [5, .02], growl: [34, .45, .3] },
  mrrp:  { d: .28, f0: [[0, 380], [1, 640]], F1: [[0, 450], [1, 520]], F2: [[0, 1700], [1, 1900]], amp: [[0, 0], [.15, 1], [.8, .8], [1, 0]], vib: [5, .01], growl: [30, .6, 0] },
  yowl:  { d: .75, f0: [[0, 420], [.35, 760], [.7, 640], [1, 420]], F1: [[0, 500], [.5, 900], [1, 520]], F2: [[0, 1500], [.5, 1900], [1, 1200]], amp: [[0, 0], [.1, 1], [.7, .9], [1, 0]], vib: [7.5, .05] }
};
let samples = null, sampleTry = false;
async function loadSamples() {
  if (sampleTry) return; sampleTry = true; samples = [];
  for (const p of (S.meowSamples || [])) { try { const r = await fetch(p); if (!r.ok) continue; samples.push(await ctx.decodeAudioData(await r.arrayBuffer())); } catch (e) {} }
}
function meow(kind) {
  if (!settings.sfx) return; const c = audio(); if (!c) return; buffers();
  if (!sampleTry) loadSamples();
  if (samples && samples.length && Math.random() < 0.8) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = pick(samples); s.playbackRate.value = rand(0.93, 1.1); g.gain.value = Math.min(1.4, settings.sfxVol * 2); s.connect(g); g.connect(sfxBus); s.start(); return; }
  const K = kind && MEOWS[kind] ? kind : pick(['meow', 'meow', 'meow', 'meow2', 'mew', 'mrow', 'mrrp', 'mew', 'meow']), M = MEOWS[K], sc = rand(0.86, 1.2), t0 = c.currentTime + 0.01, D = M.d * rand(0.9, 1.15);
  const keyed = (p, arr, k = 1) => { arr.forEach(([x, v], i) => { const t = t0 + x * D; i ? p.linearRampToValueAtTime(v * k, t) : p.setValueAtTime(v * k, t); }); };
  const src = c.createOscillator(); src.type = 'sawtooth'; keyed(src.frequency, M.f0, sc);
  const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = M.vib[0] * rand(0.9, 1.1); lg.gain.value = 440 * M.vib[1] * sc; lfo.connect(lg); lg.connect(src.frequency);
  const mix = c.createGain(), am = c.createGain(), env = c.createGain(); am.gain.value = 1;
  if (M.growl) { const gl = c.createOscillator(), gg = c.createGain(); gl.type = 'square'; gl.frequency.value = M.growl[0]; gg.gain.setValueAtTime(0, t0); gg.gain.setValueAtTime(M.growl[1] / 2, t0 + M.growl[2] * D); am.gain.value = 1 - M.growl[1] / 2; gl.connect(gg); gg.connect(am.gain); gl.start(t0); gl.stop(t0 + D + 0.1); }
  [[M.F1, 8, 1], [M.F2, 10, 0.55], [[[0, 3100], [1, 2900]], 12, 0.22]].forEach(([arr, Q, w]) => { const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = Q; keyed(f.frequency, arr, 1 + (sc - 1) * 0.35); const g = c.createGain(); g.gain.value = w * 2.2; src.connect(f); f.connect(g); g.connect(mix); });
  const br = c.createBufferSource(), bf = c.createBiquadFilter(), bg = c.createGain(); br.buffer = noiseBuf; bf.type = 'bandpass'; bf.frequency.value = 2600; bg.gain.value = 0.18; br.connect(bf); bf.connect(bg); bg.connect(mix);
  mix.connect(am); am.connect(env); keyed(env.gain, M.amp, 0.5 * settings.sfxVol * 2);
  const hp = c.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 140; env.connect(hp); hp.connect(sfxBus);
  src.start(t0); lfo.start(t0); br.start(t0, Math.random() * 3); const e = t0 + D + 0.08; src.stop(e); lfo.stop(e); br.stop(e);
}

/* ========================================================== TRACK DEFINITIONS */
const Q = { M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], D7: [0, 4, 7, 10], m9: [0, 3, 7, 10, 14], M9: [0, 4, 7, 11, 14], six: [0, 4, 7, 9], m6: [0, 3, 7, 9], sus: [0, 5, 7, 10], add9: [0, 4, 7, 14], hd: [0, 3, 6, 10], M: [0, 4, 7], m: [0, 3, 7] };
const SC = { maj: [0, 2, 4, 7, 9], min: [0, 3, 5, 7, 10], dor: [0, 2, 3, 5, 7, 9, 10], lyd: [0, 2, 4, 6, 7, 9, 11] };
const DR = {
  boom:   { k: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, .3], s: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, .2], h: [1, 0, .8, 0, 1, 0, .8, 0, 1, 0, .8, 0, 1, 0, .8, .4], o: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .5, 0] },
  lazy:   { k: [1, 0, 0, 0, 0, 0, 0, .3, 0, 0, 1, 0, 0, 0, 0, 0], s: [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], h: [1, 0, 0, .7, 1, 0, 0, .7, 1, 0, 0, .7, 1, 0, 0, .7], o: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  rim:    { k: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0], r: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], h: [.6, 0, .6, 0, .6, 0, .6, 0, .6, 0, .6, 0, .6, 0, .6, 0], o: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  shuf:   { k: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, .5, 0, 0, 0, 0], s: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], h: [1, 0, .5, 1, 0, .5, 1, 0, .5, 1, 0, .5, 1, 0, .5, 0], o: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .4] },
  four:   { k: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], s: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], h: [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], o: [0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0] },
  chip:   { k: [1, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0], s: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1], h: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1].map(x => x * .5), o: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  soft:   { k: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0], s: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], h: [0, 0, .4, 0, 0, 0, .4, 0, 0, 0, .4, 0, 0, 0, .4, 0], o: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  none:   { k: Array(16).fill(0), s: Array(16).fill(0), h: Array(16).fill(0), o: Array(16).fill(0) }
};
const TRACKS = [
  { id: 'nap', name: 'Wet Oreo Nap', icon: '🐈', bpm: 74, root: 0, prog: [[0, 'M7'], [9, 'm7'], [2, 'm7'], [7, 'D7']], voice: 'rhodes', bass: 'sine', drums: 'boom', scale: 'maj', mel: { d: .35, v: 'bell' }, swing: .16, cut: 3200, verb: .22 },
  { id: 'solder', name: '2AM Soldering', icon: '🔌', bpm: 82, root: 9, prog: [[0, 'm9'], [8, 'M7'], [3, 'M7'], [10, 'six']], voice: 'pad', arp: 1, bass: 'sine', drums: 'boom', scale: 'min', mel: { d: .3, v: 'pluck' }, swing: .12, cut: 2600, verb: .3 },
  { id: 'bus', name: 'Rainy Bus Ride', icon: '🚌', bpm: 66, root: 5, prog: [[0, 'M7'], [11, 'm7'], [9, 'm9'], [2, 'M7']], voice: 'rhodes', bass: 'sine', drums: 'rim', scale: 'maj', mel: { d: .25, v: 'rhodes' }, swing: .1, cut: 2400, verb: .34 },
  { id: 'sakura', name: 'Cherry Blossom Café', icon: '🌸', bpm: 78, root: 2, prog: [[0, 'M9'], [9, 'm7'], [5, 'M7'], [7, 'sus']], voice: 'rhodes', bass: 'pluck', drums: 'shuf', scale: 'lyd', mel: { d: .4, v: 'bell' }, swing: .2, cut: 3600, verb: .25 },
  { id: 'sunset', name: 'Pixel Sunset', icon: '🌇', bpm: 92, root: 7, prog: [[0, 'M9'], [9, 'm7'], [5, 'M7'], [7, 'six']], voice: 'pluck', arp: 1, bass: 'sine', drums: 'chip', scale: 'maj', mel: { d: .45, v: 'chip' }, swing: .06, cut: 4200, verb: .15 },
  { id: 'keys', name: 'Cat on Keyboard', icon: '⌨️', bpm: 70, root: 3, prog: [[0, 'M7'], [9, 'm7'], [5, 'M7'], [10, 'D7']], voice: 'rhodes', bass: 'sine', drums: 'lazy', scale: 'maj', mel: { d: .6, v: 'pluck' }, swing: .18, cut: 3000, verb: .2 },
  { id: 'window', name: 'Window Seat', icon: '🪟', bpm: 62, root: 10, prog: [[0, 'M7'], [9, 'm7'], [5, 'M9'], [7, 'D7']], voice: 'pad', bass: 'sine', drums: 'soft', scale: 'maj', mel: { d: .22, v: 'flute' }, swing: .08, cut: 2200, verb: .4 },
  { id: 'ramen', name: 'Midnight Ramen', icon: '🍜', bpm: 84, root: 4, prog: [[0, 'm9'], [8, 'M7'], [5, 'm7'], [7, 'D7']], voice: 'rhodes', bass: 'pluck', drums: 'boom', scale: 'min', mel: { d: .3, v: 'rhodes' }, swing: .15, cut: 2800, verb: .26 },
  { id: 'bloom', name: 'Static Bloom', icon: '💠', bpm: 72, root: 1, prog: [[0, 'm7'], [8, 'M7'], [3, 'M7'], [10, 'six']], voice: 'pad', arp: 1, bass: 'sine', drums: 'lazy', scale: 'dor', mel: { d: .28, v: 'bell' }, swing: .1, cut: 2300, verb: .48 },
  { id: 'clover', name: 'Clover Fields', icon: '🍀', bpm: 76, root: 7, prog: [[0, 'M7'], [4, 'm7'], [5, 'M7'], [2, 'D7']], voice: 'pluck', arp: 1, bass: 'pluck', drums: 'boom', scale: 'maj', mel: { d: .38, v: 'flute' }, swing: .14, cut: 3800, verb: .24 },
  { id: 'cart', name: 'Dusty Cartridge', icon: '🕹️', bpm: 96, root: 6, prog: [[0, 'm7'], [8, 'six'], [4, 'M7'], [11, 'D7']], voice: 'organ', bass: 'sine', drums: 'chip', scale: 'min', mel: { d: .5, v: 'chip' }, swing: .05, cut: 3400, verb: .14 },
  { id: 'moon', name: 'Moonlit Walk', icon: '🌙', bpm: 58, root: 3, prog: [[0, 'M9'], [9, 'm9'], [5, 'M7'], [7, 'sus']], voice: 'pad', bass: 'sine', drums: 'none', scale: 'lyd', mel: { d: .18, v: 'bell' }, swing: .04, cut: 2000, verb: .55, bars: 2 }
];
App.TRACKS = TRACKS;

/* ================================================================ LOFI ENGINE */
const mul = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hashS = s => { let x = 7; for (const c of s) x = Math.imul(x ^ c.charCodeAt(0), 2654435761); return x >>> 0; };
const Lofi = (() => {
  const st = Object.assign({ track: 0, vol: .6, shuffle: false, repeat: 'all', auto: true, loops: 5, tempo: 1, playing: false, cut: 0, verb: 0 }, store.get('radio', {}));
  st.track = clamp(st.track | 0, 0, TRACKS.length - 1);
  let c, master, an, tapeLP, wet, dry, conv, bus, timer = null, nextT = 0, step = 0, bar = 0, playing = false, hist = [], barEv = [], sleepT = null, keep = null;
  const ls = [];
  const save = () => store.set('radio', Object.assign({}, st, { playing }));
  const emit = () => { ls.forEach(f => { try { f(); } catch (e) {} }); App.onMusic && App.onMusic(); mediaUpdate(); };
  const T = () => TRACKS[st.track];
  function init() {
    if (c) return true; c = audio(); if (!c) return false; buffers();
    master = c.createGain(); master.gain.value = st.vol; an = c.createAnalyser(); an.fftSize = 256; an.smoothingTimeConstant = .82;
    tapeLP = c.createBiquadFilter(); tapeLP.type = 'lowpass'; tapeLP.Q.value = .5; tapeLP.frequency.value = 3200;
    const comp = c.createDynamicsCompressor(); dry = c.createGain(); wet = c.createGain(); conv = c.createConvolver();
    const len = Math.floor(c.sampleRate * 2.4), ir = c.createBuffer(2, len, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); } conv.buffer = ir;
    tapeLP.connect(dry); tapeLP.connect(conv); conv.connect(wet); dry.connect(comp); wet.connect(comp); comp.connect(master); master.connect(an); an.connect(c.destination);
    App.analyser = an; App.musicOut = master;
    const wow = c.createOscillator(), wg = c.createGain(); wow.frequency.value = .22; wg.gain.value = 280; wow.connect(wg); wg.connect(tapeLP.frequency); wow.start();
    applyFx(); newBus(0); return true;
  }
  function applyFx() { const t = T(); tapeLP.frequency.setTargetAtTime(st.cut || t.cut, c.currentTime, .3); const v = st.verb || t.verb; wet.gain.setTargetAtTime(v, c.currentTime, .3); dry.gain.setTargetAtTime(1 - v * .3, c.currentTime, .3); }
  function newBus(fadeIn) { bus = c.createGain(); bus.gain.setValueAtTime(fadeIn ? .0001 : 1, c.currentTime); if (fadeIn) bus.gain.setTargetAtTime(1, c.currentTime + .05, .12); bus.connect(tapeLP); }
  function dropBus() { const o = bus; if (!o) return; o.gain.cancelScheduledValues(c.currentTime); o.gain.setTargetAtTime(0.0001, c.currentTime, .07); setTimeout(() => { try { o.disconnect(); } catch (e) {} }, 700); }
  const env = (g, t, a, d, v) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
  function osc(type, f, t, d, v, a = .01, tgt) { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; o.detune.value = rand(-7, 7); env(g, t, a, d, v); o.connect(g); g.connect(tgt || bus); o.start(t); o.stop(t + a + d + .05); return { o, g }; }
  function voice(v, m, t, d, vel) {
    const f = mtof(m);
    if (v === 'rhodes') { osc('sine', f, t, d, vel, .006); osc('sine', f * 2, t, Math.min(d, .5), vel * .3, .004); osc('triangle', f * 4, t, .09, vel * .12, .002); }
    else if (v === 'pad') { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1300; lp.connect(bus); [-7, 7].forEach(dt => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt + rand(-3, 3); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vel * .45, t + Math.min(.5, d * .3)); g.gain.setValueAtTime(vel * .45, t + d * .7); g.gain.linearRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(lp); o.start(t); o.stop(t + d + .05); }); }
    else if (v === 'pluck') { const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(3600, t); lp.frequency.exponentialRampToValueAtTime(500, t + .3); lp.connect(bus); const o = c.createOscillator(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.value = f; env(g, t, .004, Math.min(d, .7), vel * .6); o.connect(g); g.connect(lp); o.start(t); o.stop(t + d + .1); osc('triangle', f, t, Math.min(d, .5), vel * .5, .004); }
    else if (v === 'bell') { [[1, 1], [2.76, .35], [5.4, .15]].forEach(([k, a]) => osc('sine', f * k, t, Math.min(d, 1.6) / k ** .5, vel * a * .8, .003)); }
    else if (v === 'organ') { [[1, 1], [2, .5], [3, .25]].forEach(([k, a]) => osc('sine', f * k, t, d, vel * a * .55, .04)); }
    else if (v === 'flute') { const o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = 'sine'; o.frequency.value = f; l.frequency.value = 5; lg.gain.value = f * .008; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vel * .8, t + .08); g.gain.setValueAtTime(vel * .8, t + d * .6); g.gain.linearRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(bus); o.start(t); l.start(t); o.stop(t + d + .05); l.stop(t + d + .05); }
    else if (v === 'chip') { const o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = f; env(g, t, .003, Math.min(d, .3), vel * .22); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + .05); }
  }
  function bass(m, t, d, vel, kind) { const f = mtof(m); osc('sine', f, t, d, vel * .9, .01); if (kind === 'pluck') osc('triangle', f * 2, t, .15, vel * .25, .004); }
  function kick(t, v) { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(135, t); o.frequency.exponentialRampToValueAtTime(42, t + .12); env(g, t, .002, .32, v); o.connect(g); g.connect(bus); o.start(t); o.stop(t + .36); }
  function nz(t, d, v, f, type = 'highpass', q = .7) { const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = noiseBuf; fl.type = type; fl.frequency.value = f; fl.Q.value = q; env(g, t, .001, d, v); s.connect(fl); fl.connect(g); g.connect(bus); s.start(t, Math.random() * 3); s.stop(t + d + .03); }
  const snare = (t, v) => { nz(t, .16, v * .5, 1500, 'bandpass', 1); osc('triangle', 185, t, .09, v * .3, .002); };
  const rim = (t, v) => { osc('square', 800, t, .03, v * .12, .001); nz(t, .04, v * .25, 2500, 'bandpass', 2); };
  /* a chord's melody for one bar, deterministic per track (so phrases repeat like a real song) */
  function makeBar(tr, chord, barN) {
    const rep = Math.floor(barN / (tr.prog.length * (tr.bars || 1))), ph = [0, 0, 1, 0, 0, 1, 2, 0][rep % 8], r = mul(hashS(tr.id) + ph * 131 + (barN % (tr.prog.length * (tr.bars || 1))) * 17);
    const base = 60 + ((tr.root + chord[0]) % 12), ct = Q[chord[1]].map(x => base + 12 + x), sc = SC[tr.scale].map(x => 60 + tr.root + x), ev = []; let s = 0;
    while (s < 16) { const on = r() < (s % 2 === 0 ? tr.mel.d : tr.mel.d * .45); if (!on) { s++; continue; } const len = pick([2, 3, 4, 6].slice(0, 3 + (r() > .5 ? 1 : 0))); let m = r() < .62 ? ct[Math.floor(r() * ct.length)] : sc[Math.floor(r() * sc.length)] + 12; while (m > 86) m -= 12; while (m < 62) m += 12; ev[s] = [m, len]; s += len; }
    return ev;
  }
  function sched() {
    const tr = T(), sd = 60 / (tr.bpm * st.tempo) / 4, dp = DR[tr.drums], per = tr.bars || 1, len = tr.prog.length * per, total = len * st.loops;
    while (nextT < c.currentTime + .16) {
      const s = step, chord = tr.prog[Math.floor(bar / per) % tr.prog.length], t = nextT + (s % 2 ? sd * tr.swing : 0), base = 48 + ((tr.root + chord[0]) % 12), iv = Q[chord[1]], first = bar % per === 0;
      if (s === 0) { barEv = makeBar(tr, chord, bar); if (bar === total - 1 && st.auto) { bus.gain.cancelScheduledValues(t); bus.gain.setTargetAtTime(.0001, t + sd * 2, sd * 5); } }
      const padV = tr.voice === 'pad';
      if (s === 0 && first) { if (padV || tr.arp) iv.forEach((x, i) => voice('pad', base + 12 + x - (x > 12 ? 12 : 0), t + i * .01, sd * 16 * per * .97, padV ? .5 : .2)); else iv.forEach((x, i) => voice(tr.voice, base + 12 + x - (x > 12 ? 12 : 0), t + i * .012, sd * 16 * per * .95, .3)); }
      if (tr.arp && s % 2 === 0) { const k = (s / 2) % 8, ix = [0, 1, 2, 3, 2, 1, 2, 3][k] % iv.length; voice(padV ? 'pluck' : tr.voice, base + 12 + iv[ix] + (k > 3 ? 12 : 0), t, sd * 3, .2); }
      if (tr.bass !== 'none' && ((s === 0 && first) || (s === 10 && Math.random() < .75) || (s === 6 && Math.random() < .3) || (s === 14 && Math.random() < .15))) bass(base - 12 + (s === 14 ? 7 : 0), t, sd * (s === 0 ? 6 : 3), .26, tr.bass);
      if (barEv[s]) voice(tr.mel.v, barEv[s][0], t, sd * barEv[s][1] * 1.4, tr.mel.v === 'bell' ? .22 : .2);
      if (dp.k[s] && Math.random() < (dp.k[s] === 1 ? 1 : dp.k[s])) kick(t, .5);
      if (dp.s && dp.s[s] && Math.random() < (dp.s[s] === 1 ? 1 : dp.s[s])) snare(t, .8);
      if (dp.r && dp.r[s]) rim(t, .9);
      if (dp.h[s] && Math.random() < .93) nz(t, .035, dp.h[s] * (s % 4 === 0 ? .15 : .09) * rand(.7, 1.2), 7000);
      if (dp.o[s] && Math.random() < dp.o[s]) nz(t, .16, .08, 6500);
      if (Math.random() < .035) nz(t, .006, .3, 3500);
      nextT += sd; step = (step + 1) % 16;
      if (step === 0) { bar++; if (bar >= total) { endOfTrack(); return; } }
    }
  }
  function endOfTrack() {
    if (st.repeat === 'one') { bar = 0; newBusSwap(); return; }
    if (!st.auto) { stop(); return; }
    if (st.repeat === 'off' && !st.shuffle && st.track === TRACKS.length - 1) { stop(); return; }
    next(true);
  }
  function newBusSwap() { dropBus(); newBus(1); }
  function start(i, soft) {
    if (!init()) { toast('Audio is not supported in this browser'); return; }
    if (i != null && i !== st.track) { hist.push(st.track); if (hist.length > 30) hist.shift(); st.track = i; }
    if (playing) dropBus(); newBus(1); applyFx(); step = 0; bar = 0; barEv = []; nextT = c.currentTime + .12;
    clearInterval(timer); timer = setInterval(sched, 25); playing = true; master.gain.cancelScheduledValues(c.currentTime); master.gain.setTargetAtTime(st.vol, c.currentTime, .1);
    keepAlive(true); save(); emit();
  }
  function play() { if (playing) return; start(); }
  function pause() { if (!playing || !c) return; playing = false; clearInterval(timer); timer = null; master.gain.cancelScheduledValues(c.currentTime); master.gain.setTargetAtTime(.0001, c.currentTime, .12); dropBus(); keepAlive(false); save(); emit(); }
  function stop() { pause(); step = 0; bar = 0; }
  function pickNext() { const n = TRACKS.length; if (st.shuffle) { let j; do { j = ri(0, n - 1); } while (j === st.track && n > 1); return j; } return (st.track + 1) % n; }
  function next() { start(pickNext()); }
  function prev() { if (bar > 3 && playing) { start(st.track); return; } const j = hist.length ? hist.pop() : (st.track - 1 + TRACKS.length) % TRACKS.length; st.track = j; start(j); }
  function playTrack(i) { start(i); toast('🎵 ' + TRACKS[i].icon + ' ' + TRACKS[i].name); }
  function set(k, v) { st[k] = v; save(); if (c && ['cut', 'verb'].includes(k)) applyFx(); if (k === 'vol' && c && playing) master.gain.setTargetAtTime(v, c.currentTime, .05); emit(); }
  function sleepTimer(min) { clearTimeout(sleepT); if (!min) { toast('Sleep timer off'); return; } sleepT = setTimeout(() => { if (c && playing) { master.gain.setTargetAtTime(.0001, c.currentTime, 4); setTimeout(pause, 9000); } toast('😴 Sleep timer: fading out'); }, min * 60000); toast(`Sleep timer: ${min} min`); }
  /* --- OS media controls / lock-screen + a silent <audio> keeps mobile browsers from killing the sound in the background --- */
  function keepAlive(on) {
    try {
      if (!keep) { keep = document.createElement('audio'); keep.loop = true; keep.setAttribute('aria-hidden', 'true'); keep.volume = .01; const r = 8000, n = r, b = new DataView(new ArrayBuffer(44 + n * 2)); const w = (o, s) => [...s].forEach((ch, i) => b.setUint8(o + i, ch.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, r, true); b.setUint32(28, r * 2, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 2, true); keep.src = URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' })); document.body.appendChild(keep); }
      if (on) keep.play().catch(() => {}); else keep.pause();
    } catch (e) {}
  }
  function mediaUpdate() {
    try {
      if (!('mediaSession' in navigator)) return; const t = T();
      navigator.mediaSession.metadata = new MediaMetadata({ title: t.name, artist: S.name + ' FM', album: 'Lofi Radio', artwork: [{ src: 'assets/icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
      navigator.mediaSession.playbackState = playing ? 'playing' : 'paused';
    } catch (e) {}
  }
  try { if ('mediaSession' in navigator) { const ms = navigator.mediaSession; ms.setActionHandler('play', () => play()); ms.setActionHandler('pause', () => pause()); ms.setActionHandler('stop', () => stop()); ms.setActionHandler('nexttrack', () => next()); ms.setActionHandler('previoustrack', () => prev()); } } catch (e) {}
  return { init, play, pause, stop, toggle() { playing ? pause() : play(); }, next, prev, playTrack, set, sleepTimer, resumeOnGesture() { const go = () => { removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); if (!playing) play(); }; addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); },
    get playing() { return playing; }, get track() { return T(); }, get trackIdx() { return st.track; }, get st() { return st; }, get analyser() { return an; }, get progress() { const tr = T(); return clamp(bar / (tr.prog.length * (tr.bars || 1) * st.loops), 0, 1); }, get ctx() { return c; },
    on(f) { ls.push(f); }, off(f) { const i = ls.indexOf(f); i >= 0 && ls.splice(i, 1); } };
})();
App.Lofi = Lofi;

/* ================================================================= AMBIENCE */
const AMBS = [['rain', '🌧', 'Rain'], ['thunder', '⛈', 'Thunder'], ['wind', '🌬', 'Wind'], ['fire', '🔥', 'Fireplace'], ['cafe', '☕', 'Café'], ['ocean', '🌊', 'Ocean'], ['crickets', '🦗', 'Crickets'], ['keys', '⌨️', 'Typing'], ['fan', '🌀', 'Fan'], ['vinyl', '💿', 'Vinyl']];
const Amb = (() => {
  const lv = Object.assign({}, store.get('amb', {})), ch = {}; let out = null;
  const outNode = () => { const c = audio(); if (!c) return null; buffers(); Lofi.init(); if (!out) { out = c.createGain(); out.gain.value = 1; out.connect(Lofi.analyser || c.destination); } return out; };
  const loop = (buf, c) => { const s = c.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = 0; s.start(0, Math.random() * 3); return s; };
  const filt = (c, type, f, q = .7) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
  const burst = (c, dst, d, v, f, type = 'highpass', q = .8) => { const t = c.currentTime, s = c.createBufferSource(), fl = filt(c, type, f, q), g = c.createGain(); s.buffer = noiseBuf; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(fl); fl.connect(g); g.connect(dst); s.start(t, Math.random() * 3); s.stop(t + d + .02); };
  const ping = (c, dst, f, v, d) => { const t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(dst); o.start(t); o.stop(t + d + .02); };
  const LFO = (c, tgt, hz, depth, type = 'sine') => { const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = hz; g.gain.value = depth; o.connect(g); g.connect(tgt); o.start(); return o; };
  const MK = {
    rain(c, g) { const s = loop(noiseBuf, c); s.connect(filt(c, 'highpass', 700)).connect(filt(c, 'lowpass', 8000)).connect(g); const ev = setInterval(() => { for (let i = 0; i < 3; i++) burst(c, g, .03, .12, ri(3000, 6500), 'bandpass', 3); }, 90); return [s, null, () => clearInterval(ev)]; },
    thunder(c, g) { const t = setInterval(() => { if (Math.random() < .3) { const k = c.createGain(); k.gain.value = 1; k.connect(g); burst(c, k, 3.2, .9, ri(90, 220), 'lowpass', .7); setTimeout(() => burst(c, k, 2.2, .6, 120, 'lowpass'), ri(300, 900)); } }, 6000); return [null, null, () => clearInterval(t)]; },
    wind(c, g) { const s = loop(brownBuf, c), f = filt(c, 'bandpass', 500, 1.1); s.connect(f).connect(g); const l = LFO(c, f.frequency, .07, 320), l2 = LFO(c, g.gain, .11, .25); return [s, [l, l2]]; },
    fire(c, g) { const s = loop(brownBuf, c); s.connect(filt(c, 'lowpass', 420)).connect(g); const ev = setInterval(() => { if (Math.random() < .7) burst(c, g, .02 + Math.random() * .03, rand(.2, .9), ri(1800, 5500), 'bandpass', 2); }, 120); return [s, null, () => clearInterval(ev)]; },
    cafe(c, g) { const s = loop(brownBuf, c), f = filt(c, 'bandpass', 650, .6); s.connect(f).connect(g); const l = LFO(c, f.frequency, .3, 200), l2 = LFO(c, g.gain, .45, .15); const ev = setInterval(() => { if (Math.random() < .35) { const f0 = pick([2800, 3300, 4200, 5100]); ping(c, g, f0, .25, .25); ping(c, g, f0 * 1.5, .12, .18); } }, 2600); return [s, [l, l2], () => clearInterval(ev)]; },
    ocean(c, g) { const s = loop(brownBuf, c); s.connect(filt(c, 'lowpass', 600)).connect(g); const l = LFO(c, g.gain, .1, .55); return [s, [l]]; },
    crickets(c, g) { const o = c.createOscillator(), o2 = c.createOscillator(), m = c.createGain(); o.frequency.value = 4300; o2.frequency.value = 4700; m.gain.value = .0; o.connect(m); o2.connect(m); m.connect(g); const l = LFO(c, m.gain, 6.5, .1, 'square'); o.start(); o2.start(); return [o, [l, o2]]; },
    keys(c, g) { const ev = setInterval(() => { if (Math.random() < .5) { const n = ri(4, 12); for (let i = 0; i < n; i++) setTimeout(() => { burst(c, g, .02, rand(.3, .6), ri(2200, 3500), 'bandpass', 3); ping(c, g, ri(140, 200), .15, .04); }, i * ri(70, 170)); } }, 2500); return [null, null, () => clearInterval(ev)]; },
    fan(c, g) { const s = loop(noiseBuf, c); s.connect(filt(c, 'lowpass', 1300)).connect(g); const o = c.createOscillator(); o.frequency.value = 118; const og = c.createGain(); og.gain.value = .05; o.connect(og); og.connect(g); o.start(); return [s, [o]]; },
    vinyl(c, g) { const s = loop(noiseBuf, c); s.connect(filt(c, 'highpass', 2500)).connect(filt(c, 'lowpass', 9000)).connect(g); const ev = setInterval(() => { if (Math.random() < .6) burst(c, g, .008, rand(.4, 1.4), 3000, 'highpass'); }, 220); return [s, null, () => clearInterval(ev)]; }
  };
  const GAIN = { rain: .35, thunder: 1, wind: .6, fire: .6, cafe: .8, ocean: .7, crickets: .12, keys: .6, fan: .3, vinyl: .12 };
  function set(name, v, silent) {
    lv[name] = v; store.set('amb', lv); const c = audio(); if (!c) return; if (!outNode()) return;
    if (v > 0 && !ch[name]) { const g = c.createGain(); g.gain.value = 0; g.connect(out); const r = MK[name](c, g); ch[name] = { g, src: r[0], extra: r[1] || [], stop: r[2] }; }
    const x = ch[name]; if (!x) return; x.g.gain.setTargetAtTime(v * GAIN[name], c.currentTime, .15);
    if (v <= 0) { const o = x; delete ch[name]; setTimeout(() => { try { o.src && o.src.stop(); o.extra.forEach(e => e.stop && e.stop()); o.stop && o.stop(); o.g.disconnect(); } catch (e) {} }, 700); }
    void silent;
  }
  return { list: AMBS, get levels() { return lv; }, set, level: n => lv[n] || 0, restore() { Object.entries(lv).forEach(([k, v]) => v > 0 && MK[k] && set(k, v)); }, stopAll() { AMBS.forEach(a => lv[a[0]] > 0 && set(a[0], 0)); } };
})();
App.Amb = Amb;

/* ================================================================ VISUALIZER */
const Viz = (() => {
  const set = new Set(); let raf = 0;
  function loop() {
    raf = set.size ? requestAnimationFrame(loop) : 0;
    set.forEach(cv => {
      if (!cv.isConnected) { set.delete(cv); return; }
      const g = cv.getContext('2d'), W = cv.width, H = cv.height, an = Lofi.analyser; g.clearRect(0, 0, W, H);
      const n = cv.dataset.bars ? +cv.dataset.bars : 28, data = new Uint8Array(an ? an.frequencyBinCount : n); if (an) an.getByteFrequencyData(data);
      const cs = getComputedStyle(document.documentElement), col = cs.getPropertyValue('--accent').trim() || '#f7a', col2 = cs.getPropertyValue('--accent2').trim() || '#3af', t = performance.now() / 400;
      const grad = g.createLinearGradient(0, H, 0, 0); grad.addColorStop(0, col); grad.addColorStop(1, col2); g.fillStyle = grad;
      for (let i = 0; i < n; i++) { const v = Lofi.playing ? data[Math.floor(i * 1.6)] / 255 : .06 + .04 * Math.sin(t + i * .5); const bh = Math.max(2, v * H * .98), x = i * (W / n); g.fillRect(x + 1, H - bh, Math.max(1, W / n - 2), bh); }
    });
  }
  return { attach(cv) { set.add(cv); if (!raf) loop(); } };
})();
App.Viz = Viz;

/* ============================================================== FLOATING RADIO */
const Radio = (() => {
  let el, st = Object.assign({ x: .98, y: .9, open: false, hidden: false }, store.get('radiopos', {})), drag = null, moved = false;
  const save = () => store.set('radiopos', st);
  function build() {
    el = document.createElement('div'); el.id = 'radio'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'floating radio');
    el.innerHTML = `<button class="rbub" data-r="open" aria-label="open radio (drag me)"><span class="rico">🎵</span><span class="rring"></span></button>
    <div class="rwin"><div class="rbar" data-drag="1"><span>📻 ${h(S.name)} FM</span><span class="rbtns"><button data-r="min" aria-label="minimize">–</button><button data-r="close" aria-label="hide radio">✕</button></span></div>
    <div class="rbody"><div class="rnow"><span class="rico2" id="rIco">🎵</span><div><b id="rTitle">—</b><small id="rSub"></small></div></div>
    <canvas class="rviz" id="rViz" width="260" height="42" data-bars="30" aria-hidden="true"></canvas><div class="rprog"><i id="rProg"></i></div>
    <div class="rctl"><button data-r="prev" aria-label="previous">⏮</button><button data-r="play" class="big" aria-label="play">▶</button><button data-r="next" aria-label="next">⏭</button><button data-r="stop" aria-label="stop">⏹</button></div>
    <div class="rrow"><span aria-hidden="true">🔈</span><input type="range" id="rVol" min="0" max="1" step=".02" aria-label="volume"><button data-r="shuffle" title="shuffle" aria-label="shuffle">🔀</button><button data-r="repeat" title="repeat" aria-label="repeat">🔁</button><button data-r="auto" title="auto-next (keep playing)" aria-label="auto next">♾</button></div>
    <select id="rList" aria-label="choose a track">${TRACKS.map((t, i) => `<option value="${i}">${t.icon} ${h(t.name)}</option>`).join('')}</select>
    <div class="rrow amb">${[['rain', '🌧'], ['cafe', '☕'], ['fire', '🔥'], ['wind', '🌬'], ['ocean', '🌊']].map(([k, i]) => `<button data-amb="${k}" aria-label="toggle ${k} ambience" title="${k}">${i}</button>`).join('')}<a href="music.html" class="rlink">more ›</a></div></div></div>`;
    document.body.appendChild(el); apply(); sync();
    el.addEventListener('click', onClick); el.addEventListener('pointerdown', onDown); el.addEventListener('input', e => { if (e.target.id === 'rVol') Lofi.set('vol', +e.target.value); });
    el.addEventListener('change', e => { if (e.target.id === 'rList') Lofi.playTrack(+e.target.value); });
    addEventListener('resize', apply); App.Viz.attach($('#rViz', el)); Lofi.on(sync);
    setInterval(() => { const p = $('#rProg', el); if (p) p.style.width = Lofi.progress * 100 + '%'; }, 600);
  }
  function apply() { if (!el) return; el.classList.toggle('open', st.open); el.classList.toggle('hidden', st.hidden); el.classList.toggle('playing', Lofi.playing); const r = el.getBoundingClientRect(), W = innerWidth, H = innerHeight, w = r.width || 56, hh = r.height || 56; el.style.left = clamp(st.x * W, 4, Math.max(4, W - w - 4)) + 'px'; el.style.top = clamp(st.y * H, 4, Math.max(4, H - hh - 52)) + 'px'; }
  function sync() { if (!el) return; el.classList.toggle('playing', Lofi.playing); const t = Lofi.track, s = Lofi.st; const q = (k, f) => { const x = $(k, el); x && f(x); };
    q('#rTitle', x => x.textContent = t.name); q('#rIco', x => x.textContent = t.icon); q('.rbub .rico', x => x.textContent = Lofi.playing ? t.icon : '🎵'); q('#rSub', x => x.textContent = `${t.bpm} bpm · track ${Lofi.trackIdx + 1}/${TRACKS.length}`);
    q('[data-r=play]', x => { x.textContent = Lofi.playing ? '⏸' : '▶'; x.setAttribute('aria-label', Lofi.playing ? 'pause' : 'play'); }); q('#rVol', x => x.value = s.vol); q('#rList', x => x.value = Lofi.trackIdx);
    q('[data-r=shuffle]', x => x.classList.toggle('on', !!s.shuffle)); q('[data-r=repeat]', x => { x.classList.toggle('on', s.repeat !== 'off'); x.textContent = s.repeat === 'one' ? '🔂' : '🔁'; }); q('[data-r=auto]', x => x.classList.toggle('on', !!s.auto));
    $$('[data-amb]', el).forEach(b => b.classList.toggle('on', Amb.level(b.dataset.amb) > 0)); }
  function onClick(e) {
    if (moved) { moved = false; return; }
    const b = e.target.closest('[data-r],[data-amb]'); if (!b) return; SFX.play('click');
    if (b.dataset.amb) { const k = b.dataset.amb; Amb.set(k, Amb.level(k) > 0 ? 0 : .6); sync(); return; }
    const k = b.dataset.r, s = Lofi.st;
    if (k === 'open') { st.open = true; } else if (k === 'min') { st.open = false; } else if (k === 'close') { st.hidden = true; toast('Radio hidden — bring it back with the 📻 button in the bottom bar'); }
    else if (k === 'play') Lofi.toggle(); else if (k === 'next') Lofi.next(); else if (k === 'prev') Lofi.prev(); else if (k === 'stop') Lofi.stop();
    else if (k === 'shuffle') { Lofi.set('shuffle', !s.shuffle); toast(s.shuffle ? '🔀 shuffle on' : 'shuffle off'); } else if (k === 'repeat') { Lofi.set('repeat', s.repeat === 'all' ? 'one' : s.repeat === 'one' ? 'off' : 'all'); toast('repeat: ' + s.repeat); }
    else if (k === 'auto') { Lofi.set('auto', !s.auto); toast(s.auto ? '♾ keeps playing track after track' : 'will stop after this track'); }
    save(); apply(); sync();
  }
  function onDown(e) {
    const hd = e.target.closest('[data-drag],.rbub'); if (!hd || e.target.closest('button[data-r]:not(.rbub)')) return; if (e.button) return;
    const r = el.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top, sx: e.clientX, sy: e.clientY }; moved = false; hd.setPointerCapture && hd.setPointerCapture(e.pointerId);
    const mv = ev => { if (!drag) return; if (!moved && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 5) return; moved = true; el.classList.add('dragging'); const w = el.offsetWidth, hh = el.offsetHeight; el.style.left = clamp(ev.clientX - drag.dx, 4, innerWidth - w - 4) + 'px'; el.style.top = clamp(ev.clientY - drag.dy, 4, innerHeight - hh - 50) + 'px'; };
    const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); el.classList.remove('dragging'); if (moved) { const q = el.getBoundingClientRect(); st.x = q.left / innerWidth; st.y = q.top / innerHeight; save(); setTimeout(() => moved = false, 50); } drag = null; };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  return { init() { build(); }, toggle() { if (!el) return; if (st.hidden) { st.hidden = false; st.open = true; } else st.open = !st.open; save(); apply(); sync(); SFX.play('open'); }, show() { if (!el) return; st.hidden = false; st.open = true; save(); apply(); sync(); } };
})();
App.Radio = Radio;

Object.assign(App, { SFX, audioCtx: () => audio(), sfxOut: () => sfxBus, noiseBuffer: () => { audio(); buffers(); return noiseBuf; }, mtof });
document.addEventListener('DOMContentLoaded', () => {
  Radio.init();
  const rs = store.get('radio', {}); if (rs.playing) { Lofi.resumeOnGesture(); toast('🎵 Tap anywhere to resume your music'); }
  if (Object.values(store.get('amb', {})).some(v => v > 0)) { const go = () => { removeEventListener('pointerdown', go, true); Amb.restore(); }; addEventListener('pointerdown', go, true); }
});
})();
