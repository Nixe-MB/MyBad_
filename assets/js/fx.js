/* ===========================================================================
   fx.js — visuals:
   • Art      clover / stickers / generated artwork (8 styles)
   • Cat      configurable cat artist (face + walking sprites) used by mascot, pet and Cat Maker
   • FX       cursor trail, falling glyphs, confetti, clover rain, sticker storm
   • BG       animated wallpapers (stars, rain, sakura, clover, bubbles, fireflies, snow, matrix, synthwave, waves)
   • Pet      the walking desk cat (drag it, pet it, feed it)
   • Doodle   draw on top of any page
   =========================================================================== */
(function () {
'use strict';
const { S, $, $$, h, rand, ri, pick, clamp, store, toast, SFX, settings, onApply, download } = App;
let _uid = 0; const uid = () => 'u' + (++_uid) + Math.floor(Math.random() * 1e4);
const rng = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
/* ---- shared, cached theme colours (never read computed style inside a frame loop) ---- */
const Col = { accent: '#ff7aa8', accent2: '#3aa0ff', mute: '#888' };
const _cc = {};
const css = n => _cc[n] || (_cc[n] = getComputedStyle(document.documentElement).getPropertyValue(n).trim());
function refreshCols() { for (const k in _cc) delete _cc[k]; Col.accent = css('--accent') || Col.accent; Col.accent2 = css('--accent2') || Col.accent2; Col.mute = css('--mute') || Col.mute; }
onApply(refreshCols);
App.Col = Col; App.refreshCols = refreshCols;

/* ---- Perf: adaptive quality governor. q = 1 (full) … .3 (minimum). "auto" lowers it when frames get slow,
        and slowly raises it again when things are smooth. Everything that spawns particles scales with q. ---- */
const Perf = (() => {
  const MIN = .3; let q = 1, avg = 16.7, lastT = 0, lastAdj = 0, goodSince = 0;
  const fixed = () => settings.perf === 'low' ? .4 : settings.perf === 'high' ? 1 : 0;
  return {
    get q() { return fixed() || q; },
    get fps() { return Math.min(144, Math.round(1000 / avg)); },
    tick(now) {
      const dt = now - lastT; lastT = now; if (dt < 4 || dt > 250 || fixed()) return;
      avg += (dt - avg) * .06;
      if (avg > 27 && q > MIN && now - lastAdj > 1500) { q = Math.max(MIN, q * .75); lastAdj = now; goodSince = 0; }
      else if (avg < 19) { if (!goodSince) goodSince = now; else if (now - goodSince > 6000 && q < 1) { q = Math.min(1, q * 1.2); goodSince = now; } }
      else goodSince = 0;
    },
    scale(n, min = 1) { return Math.max(min, Math.round(n * this.q)); }
  };
})();
App.Perf = Perf;

/* ---- Spr: tiny sprite cache so emoji/glyphs are rasterised once, then blitted with drawImage ---- */
const Spr = (() => {
  const M = new Map();
  return {
    get(ch, px, col, font) {
      px = Math.max(8, Math.round(px / 2) * 2); const k = ch + '|' + px + '|' + col + '|' + font; let s = M.get(k); if (s) return s;
      const d = Math.min(devicePixelRatio || 1, 2), sz = Math.ceil(px * 1.7), c = document.createElement('canvas'); c.width = c.height = Math.ceil(sz * d);
      const x = c.getContext('2d'); x.scale(d, d); x.font = px + 'px ' + font; x.textAlign = 'center'; x.textBaseline = 'middle'; if (col) x.fillStyle = col; x.fillText(ch, sz / 2, sz / 2);
      if (M.size > 400) M.clear(); s = { c, sz }; M.set(k, s); return s;
    },
    put(g, D, s, x, y, rot) { const c = Math.cos(rot) * D, n = Math.sin(rot) * D; g.setTransform(c, n, -n, c, x * D, y * D); g.drawImage(s.c, -s.sz / 2, -s.sz / 2, s.sz, s.sz); }
  };
})();

/* ============================================================== ART LIBRARY */
const Art = {
  /* four-leaf (or three-leaf) clover */
  clover(leaves = 4, o = {}) {
    const u = uid(), n = leaves, step = 360 / n, rot = o.rot || 45;
    const leaf = `<path d="M0 -3 C -9 -10 -26 -14 -24 -30 C -22 -43 -5 -42 0 -30 C 5 -42 22 -43 24 -30 C 26 -14 9 -10 0 -3Z" fill="url(#g${u})" stroke="#0e5a2c" stroke-width="2" stroke-linejoin="round"/><path d="M0 -6 L0 -30" stroke="#a6f0b8" stroke-width="1.6" stroke-linecap="round" opacity=".8"/><path d="M-10 -20 Q-14 -28 -12 -33" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".45"/>`;
    return `<svg viewBox="-50 -50 100 112" class="clv ${o.cls || ''}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${n}-leaf clover"><defs><radialGradient id="g${u}" cx="40%" cy="30%" r="85%"><stop offset="0" stop-color="#7dffa0"/><stop offset=".55" stop-color="#22c55e"/><stop offset="1" stop-color="#0f7a38"/></radialGradient></defs><path d="M2 2 C 8 22 6 40 14 56" stroke="#0e5a2c" stroke-width="5" fill="none" stroke-linecap="round"/><path d="M2 2 C 8 22 6 40 14 56" stroke="#34d36a" stroke-width="2.4" fill="none" stroke-linecap="round"/>${Array.from({ length: n }, (_, i) => `<g transform="rotate(${rot + i * step})">${leaf}</g>`).join('')}<circle r="3.4" fill="#0e5a2c"/></svg>`;
  },
  stickers: {
    clover: () => Art.clover(4), paw: () => `<svg viewBox="0 0 48 48"><g fill="#ff7aa8" stroke="#fff" stroke-width="3" paint-order="stroke"><ellipse cx="24" cy="31" rx="11" ry="9"/><ellipse cx="9" cy="22" rx="5" ry="6.5"/><ellipse cx="18" cy="11" rx="5" ry="6.5"/><ellipse cx="30" cy="11" rx="5" ry="6.5"/><ellipse cx="39" cy="22" rx="5" ry="6.5"/></g></svg>`,
    star: () => `<svg viewBox="0 0 48 48"><path d="M24 3l6.5 13.5 14.5 2-10.5 10.3 2.6 14.7L24 36.5 10.9 43.5l2.6-14.7L3 18.5l14.5-2z" fill="#ffd23f" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/></svg>`,
    heart: () => `<svg viewBox="0 0 48 48"><path d="M24 42C6 29 4 18 10 11c5-5 12-3 14 3 2-6 9-8 14-3 6 7 4 18-14 31z" fill="#ff4f6d" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/><path d="M13 16q2-4 6-3" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".7"/></svg>`,
    sakura: () => `<svg viewBox="0 0 48 48"><g fill="#ffb7d0" stroke="#fff" stroke-width="2.6" paint-order="stroke">${[0, 72, 144, 216, 288].map(a => `<path transform="rotate(${a} 24 24)" d="M24 24 C14 16 15 4 24 6 C33 4 34 16 24 24Z"/>`).join('')}</g><circle cx="24" cy="24" r="3" fill="#ff7aa8"/></svg>`,
    cassette: () => `<svg viewBox="0 0 48 48"><rect x="3" y="9" width="42" height="30" rx="4" fill="#3aa0ff" stroke="#fff" stroke-width="3" paint-order="stroke"/><rect x="9" y="14" width="30" height="12" rx="2" fill="#fff"/><circle cx="17" cy="20" r="4" fill="#222"/><circle cx="31" cy="20" r="4" fill="#222"/><path d="M12 39l4-8h16l4 8z" fill="#1c6fc0"/></svg>`,
    floppy: () => `<svg viewBox="0 0 48 48"><path d="M6 6h31l6 6v30H6z" fill="#8e6cf5" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/><rect x="13" y="6" width="19" height="12" fill="#e8e4ff"/><rect x="25" y="8" width="4" height="8" fill="#8e6cf5"/><rect x="11" y="26" width="26" height="16" rx="2" fill="#fff"/></svg>`,
    headphones: () => `<svg viewBox="0 0 48 48"><path d="M8 30V24a16 16 0 0 1 32 0v6" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M8 30V24a16 16 0 0 1 32 0v6" fill="none" stroke="#333" stroke-width="4" stroke-linecap="round"/><rect x="5" y="28" width="9" height="14" rx="4" fill="#ff7aa8" stroke="#fff" stroke-width="2.6" paint-order="stroke"/><rect x="34" y="28" width="9" height="14" rx="4" fill="#ff7aa8" stroke="#fff" stroke-width="2.6" paint-order="stroke"/></svg>`,
    moon: () => `<svg viewBox="0 0 48 48"><path d="M32 5a19 19 0 1 0 11 29A15 15 0 0 1 32 5z" fill="#ffe9a8" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/><circle cx="20" cy="22" r="2.4" fill="#e8c76a"/><circle cx="26" cy="32" r="3" fill="#e8c76a"/></svg>`,
    coffee: () => `<svg viewBox="0 0 48 48"><path d="M8 18h26v14a9 9 0 0 1-9 9h-8a9 9 0 0 1-9-9z" fill="#fff" stroke="#fff" stroke-width="3"/><path d="M8 18h26v14a9 9 0 0 1-9 9h-8a9 9 0 0 1-9-9z" fill="#c68b59"/><path d="M34 21h4a5 5 0 0 1 0 11h-4" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M34 21h4a5 5 0 0 1 0 11h-4" fill="none" stroke="#c68b59" stroke-width="3" stroke-linecap="round"/><path d="M15 5q-3 4 0 8M23 4q-3 4 0 8" stroke="#aaa" stroke-width="2.4" fill="none" stroke-linecap="round"/></svg>`,
    catface: () => `<svg viewBox="0 0 48 48"><path d="M7 20L9 4l11 7h8l11-7 2 16c3 14-8 24-17 24S4 34 7 20z" fill="#222" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/><path d="M24 22c-6 4-9 10-8 16 4 3 12 3 16 0 1-6-2-12-8-16z" fill="#fff"/><circle cx="16" cy="25" r="3" fill="#e9f26b"/><circle cx="32" cy="25" r="3" fill="#e9f26b"/><path d="M21 32h6l-3 3z" fill="#ff8fb1"/></svg>`,
    bolt: () => `<svg viewBox="0 0 48 48"><path d="M27 3L9 27h12l-3 18 21-26H26z" fill="#ffd23f" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/></svg>`,
    ghost: () => `<svg viewBox="0 0 48 48"><path d="M8 42V22a16 16 0 0 1 32 0v20l-6-5-5 5-5-5-5 5-5-5z" fill="#fff" stroke="#bbb" stroke-width="2"/><circle cx="19" cy="22" r="3" fill="#222"/><circle cx="29" cy="22" r="3" fill="#222"/><ellipse cx="24" cy="30" rx="3" ry="4" fill="#222"/></svg>`,
    cherry: () => `<svg viewBox="0 0 48 48"><path d="M16 36C16 22 22 12 34 6M32 36C32 22 30 14 34 6" stroke="#2a8c3c" stroke-width="3" fill="none"/><circle cx="14" cy="37" r="8" fill="#e5304f" stroke="#fff" stroke-width="2.6" paint-order="stroke"/><circle cx="33" cy="37" r="8" fill="#e5304f" stroke="#fff" stroke-width="2.6" paint-order="stroke"/></svg>`
  },
  sticker(n) { return (this.stickers[n] || this.stickers.star)(); },
  names() { return Object.keys(this.stickers); },
  /* ---- generated artwork: 8 styles, deterministic per seed ---- */
  gen(seed, style) {
    const r = rng(seed * 7919 + 13), hue = Math.floor(r() * 360), W = 400, H = 300, id = uid();
    const styles = ['sunset', 'circuit', 'aurora', 'iso', 'clovers', 'pixel', 'waves', 'memphis'];
    const st = style || styles[seed % styles.length]; let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="generated ${st} artwork ${seed}" preserveAspectRatio="xMidYMid slice">`;
    const hsl = (hh, ss, ll, a = 1) => `hsla(${(hh + 360) % 360},${ss}%,${ll}%,${a})`;
    if (st === 'sunset') {
      s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hsl(hue + 230, 55, 14)}"/><stop offset=".55" stop-color="${hsl(hue, 70, 45)}"/><stop offset="1" stop-color="${hsl(hue + 40, 85, 65)}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
      for (let i = 0; i < 40; i++) s += `<circle cx="${r() * W | 0}" cy="${r() * 120 | 0}" r="${r() * 1.3 + .3}" fill="#fff" opacity="${(r() * .7 + .2).toFixed(2)}"/>`;
      s += `<circle cx="${140 + r() * 120 | 0}" cy="170" r="62" fill="${hsl(hue + 30, 95, 78)}"/>`; for (let i = 0; i < 6; i++) s += `<rect x="0" y="${150 + i * 14}" width="${W}" height="${2 + i * 1.2}" fill="${hsl(hue, 70, 40)}" opacity=".9"/>`;
      for (let l = 0; l < 3; l++) { let d = `M0 ${H}`; const base = 190 + l * 34; for (let x = 0; x <= W; x += 20) d += `L${x} ${base - Math.sin(x / (50 + l * 20) + l + r() * 2) * (14 + l * 6) - r() * 10}`; s += `<path d="${d}L${W} ${H}Z" fill="${hsl(hue + 230 + l * 8, 40, 12 + l * 6)}"/>`; }
    } else if (st === 'circuit') {
      s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hsl(hue, 45, 14)}"/><stop offset="1" stop-color="${hsl(hue + 60, 55, 30)}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
      for (let i = 0; i < 7; i++) s += `<circle cx="${r() * W | 0}" cy="${r() * H | 0}" r="${20 + r() * 70 | 0}" fill="${hsl(hue + r() * 120, 70, 60, .12)}"/>`;
      for (let i = 0; i < 14; i++) { let x = (r() * 20 | 0) * 20, y = (r() * 15 | 0) * 20, d = `M${x} ${y}`; const c = hsl(hue + 150 + r() * 60, 80, 70); for (let k = 0; k < 4; k++) { if (r() < .5) x += ((r() * 6 | 0) - 2) * 20; else y += ((r() * 6 | 0) - 2) * 20; d += `L${x} ${y}`; } s += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" opacity=".85"/><circle cx="${x}" cy="${y}" r="5" fill="${c}"/><circle cx="${x}" cy="${y}" r="2" fill="#000"/>`; }
      for (let i = 0; i < 3; i++) { const x = r() * 320 | 0, y = 30 + r() * 200 | 0; s += `<rect x="${x}" y="${y}" width="60" height="30" rx="3" fill="#111" stroke="#ddd" stroke-width="2"/>` + [0, 1, 2, 3].map(k => `<rect x="${x + 6 + k * 14}" y="${y - 6}" width="6" height="6" fill="#ddd"/><rect x="${x + 6 + k * 14}" y="${y + 30}" width="6" height="6" fill="#ddd"/>`).join('') + `<circle cx="${x + 8}" cy="${y + 8}" r="3" fill="#ddd"/>`; }
    } else if (st === 'aurora') {
      s += `<rect width="${W}" height="${H}" fill="${hsl(hue + 220, 50, 7)}"/>`;
      for (let i = 0; i < 50; i++) s += `<circle cx="${r() * W | 0}" cy="${r() * 200 | 0}" r="${r() * 1.2 + .3}" fill="#fff" opacity="${(r() * .8).toFixed(2)}"/>`;
      for (let k = 0; k < 4; k++) { let d = `M0 ${70 + k * 18}`; for (let x = 0; x <= W; x += 25) d += `L${x} ${70 + k * 18 + Math.sin(x / 55 + k * 1.3 + r()) * 28}`; d += `L${W} ${H}L0 ${H}Z`; s += `<defs><linearGradient id="${id}${k}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hsl(hue + k * 40, 85, 62, .7)}"/><stop offset="1" stop-color="${hsl(hue + k * 40, 85, 62, 0)}"/></linearGradient></defs><path d="${d}" fill="url(#${id}${k})"/>`; }
      let d = `M0 ${H}`; for (let x = 0; x <= W; x += 20) d += `L${x} ${230 - Math.abs(Math.sin(x / 70 + r())) * 60 - r() * 14}`; s += `<path d="${d}L${W} ${H}Z" fill="#05060c"/>`;
    } else if (st === 'iso') {
      s += `<rect width="${W}" height="${H}" fill="${hsl(hue, 35, 92)}"/>`; const cw = 34;
      for (let gy = 0; gy < 18; gy++) for (let gx = 0; gx < 13; gx++) { if (r() < .3) continue; const x = -10 + gx * cw + (gy % 2) * cw / 2, y = 20 + gy * cw * .52, hh = 8 + r() * 24, c = hue + r() * 80;
        s += `<path d="M${x} ${y - hh}l${cw / 2} ${cw * .26}l${-cw / 2} ${cw * .26}l${-cw / 2} ${-cw * .26}z" fill="${hsl(c, 70, 72)}"/><path d="M${x - cw / 2} ${y - hh + cw * .26}l${cw / 2} ${cw * .26}v${hh}l${-cw / 2} ${-cw * .26}z" fill="${hsl(c, 70, 50)}"/><path d="M${x + cw / 2} ${y - hh + cw * .26}l${-cw / 2} ${cw * .26}v${hh}l${cw / 2} ${-cw * .26}z" fill="${hsl(c, 70, 38)}"/>`; }
    } else if (st === 'clovers') {
      s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hsl(120, 50, 22)}"/><stop offset="1" stop-color="${hsl(150, 55, 38)}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
      for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, sc = .25 + r() * .6, a = r() * 90, leaf = r() < .12 ? 4 : 3; s += `<g transform="translate(${x | 0} ${y | 0}) rotate(${a | 0}) scale(${sc.toFixed(2)})" opacity="${(.45 + r() * .55).toFixed(2)}">${Array.from({ length: leaf }, (_, k) => `<path transform="rotate(${k * 360 / leaf})" d="M0 -3 C -9 -10 -26 -14 -24 -30 C -22 -43 -5 -42 0 -30 C 5 -42 22 -43 24 -30 C 26 -14 9 -10 0 -3Z" fill="${hsl(120 + r() * 30, 65, 52)}"/>`).join('')}</g>`; }
    } else if (st === 'pixel') {
      s += `<rect width="${W}" height="${H}" fill="${hsl(hue + 200, 50, 16)}"/>`; const P2 = 10;
      for (let i = 0; i < 40; i++) s += `<rect x="${(r() * 40 | 0) * P2}" y="${(r() * 16 | 0) * P2}" width="${P2 / 2}" height="${P2 / 2}" fill="#fff" opacity="${(r() * .8 + .2).toFixed(2)}"/>`;
      const mx = (4 + r() * 30 | 0) * P2; for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (xx * xx + yy * yy <= 9) s += `<rect x="${mx + xx * P2}" y="${60 + yy * P2}" width="${P2}" height="${P2}" fill="${hsl(hue + 40, 80, 85)}"/>`;
      for (let l = 0; l < 3; l++) { const col = hsl(hue + 230, 40 + l * 5, 12 + l * 9); let hgt = 5 + l; for (let xx = 0; xx < 40; xx++) { hgt = clamp(hgt + (r() < .5 ? 1 : -1) * (r() < .6 ? 1 : 0), 3, 12); const top = H - (hgt + (2 - l) * 3) * P2; s += `<rect x="${xx * P2}" y="${top}" width="${P2}" height="${H - top}" fill="${col}"/>`; } }
    } else if (st === 'waves') {
      s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hsl(hue, 70, 75)}"/><stop offset="1" stop-color="${hsl(hue + 40, 70, 40)}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#${id})"/>`;
      for (let k = 0; k < 7; k++) { let d = `M0 ${H}`; for (let x = 0; x <= W; x += 10) d += `L${x} ${90 + k * 28 + Math.sin(x / (30 + k * 6) + k * 1.7 + seed) * (10 + k * 2)}`; s += `<path d="${d}L${W} ${H}Z" fill="${hsl(hue + 200 - k * 12, 65, 70 - k * 8, .85)}"/>`; }
    } else {
      s += `<rect width="${W}" height="${H}" fill="${hsl(hue, 80, 90)}"/>`;
      for (let i = 0; i < 34; i++) { const x = r() * W, y = r() * H, c = hsl(hue + r() * 300, 80, 60), k = r(); if (k < .3) s += `<circle cx="${x | 0}" cy="${y | 0}" r="${8 + r() * 18 | 0}" fill="${c}"/>`; else if (k < .55) s += `<path d="M${x | 0} ${y | 0}l${20 + r() * 20 | 0} 0l-12 ${22 + r() * 14 | 0}z" fill="${c}"/>`; else if (k < .8) s += `<path d="M${x | 0} ${y | 0}q10 -16 20 0t20 0t20 0" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/>`; else s += `<rect x="${x | 0}" y="${y | 0}" width="${14 + r() * 20 | 0}" height="${14 + r() * 20 | 0}" fill="none" stroke="${c}" stroke-width="5" transform="rotate(${r() * 60 | 0} ${x | 0} ${y | 0})"/>`; }
    }
    return s + '</svg>';
  }
};
App.Art = Art; App.genArt = Art.gen.bind(Art);

/* ================================================================ CAT ARTIST */
const FURS = { tux: ['#17171c', '#ffffff'], orange: ['#e8892b', '#fff1de'], gray: ['#7d8591', '#e9edf2'], cream: ['#f1dcb8', '#fffaf0'], black: ['#16161a', '#16161a'], white: ['#f4f4f4', '#ffffff'], brown: ['#6b4a35', '#e9d5bd'], blue: ['#6d86a8', '#e8f0fa'], pink: ['#ffb7d0', '#fff0f6'] };
const Cat = {
  defaults: { pat: 'tux', fur: '#17171c', acc: '#ffffff', eye: '#e9f26b', expr: 'hearts', accs: 'none', bg: 'none' },
  my() { return Object.assign({}, this.defaults, store.get('mycat', {})); },
  FURS,
  shade(hex, k = .78) { const n = parseInt(hex.slice(1), 16), c = x => clamp(Math.round(x * k), 0, 255); return '#' + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(x => c(x).toString(16).padStart(2, '0')).join(''); },
  /* front-facing head (viewBox 0 0 200 190) */
  face(p = this.my(), o = {}) {
    const u = uid(), fur = p.fur, acc = p.acc, eye = p.eye, pat = p.pat, ex = p.expr, ear = '#ffb4c8', ink = '#14141a', dark = this.shade(fur, .55);
    let pt = '';
    if (pat === 'tux') pt = `<path d="M100 50 C84 88 68 108 58 142 C80 176 120 176 142 142 C132 108 116 88 100 50Z" fill="${acc}"/>`;
    else if (pat === 'bicolor') pt = `<rect x="100" y="30" width="110" height="160" fill="${acc}"/><ellipse cx="100" cy="146" rx="30" ry="22" fill="${acc}"/>`;
    else if (pat === 'tabby') pt = `<g stroke="${dark}" stroke-width="6" stroke-linecap="round" fill="none" opacity=".75"><path d="M100 52v22M84 56l4 18M116 56l-4 18"/><path d="M30 112l22 4M30 128l22-2M170 112l-22 4M170 128l-22-2"/></g><ellipse cx="100" cy="146" rx="30" ry="22" fill="${acc}" opacity=".7"/>`;
    else if (pat === 'calico') pt = `<ellipse cx="62" cy="84" rx="34" ry="28" fill="#e8892b"/><ellipse cx="150" cy="100" rx="28" ry="32" fill="#2a2a30"/><ellipse cx="100" cy="148" rx="30" ry="22" fill="${acc}"/>`;
    else if (pat === 'siamese') pt = `<ellipse cx="100" cy="128" rx="44" ry="46" fill="#5b4636" opacity=".78"/><ellipse cx="100" cy="150" rx="22" ry="16" fill="${acc}" opacity=".9"/>`;
    else pt = `<ellipse cx="100" cy="148" rx="30" ry="22" fill="${acc}" opacity=".4"/>`;
    const earC = pat === 'siamese' ? '#5b4636' : fur;
    const eyes = {
      hearts: `<g class="eye"><path d="M-4 5C-14-4-14-14-7-14c3 0 5 2 7 4 2-2 4-4 7-4 7 0 7 10-3 19z" fill="${ink}" transform="translate(0 2)"/></g>`,
      happy: `<g class="eye"><ellipse rx="5" ry="10" fill="${ink}"/><circle cx="-2" cy="-4" r="2.6" fill="#fff"/></g>`,
      surprised: `<g class="eye"><circle r="5" fill="${ink}"/><circle cx="-2" cy="-2" r="2" fill="#fff"/></g>`,
      smug: `<g class="eye"><ellipse rx="5" ry="8" fill="${ink}"/></g>`
    };
    const iris = (x, y, big) => ex === 'sleepy' ? `<path d="M${x - 17} ${y} q17 16 34 0" stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"/>` : ex === 'love' ? `<path transform="translate(${x} ${y + 6}) scale(1.5)" d="M0 8C-14-4-14-16-6-16c3 0 5 2 6 4 1-2 3-4 6-4 8 0 8 12-6 24z" fill="#ff3d6e"/>` :
      `<circle cx="${x}" cy="${y}" r="${big ? 21 : 17}" fill="${eye}" stroke="${ink}" stroke-width="4"/><g transform="translate(${x} ${y})">${eyes[ex] || eyes.happy}</g>${ex === 'smug' ? `<path d="M${x - 19} ${y - 3} L${x + 19} ${y - 3} L${x + 19} ${y - 22} L${x - 19} ${y - 22}Z" fill="${fur}"/><path d="M${x - 19} ${y - 3}h38" stroke="${ink}" stroke-width="4"/>` : ''}`;
    const rE = ex === 'wink' ? `<path d="M115 112 q17-14 34 0" stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"/>` : iris(132, 110, ex === 'surprised');
    const lE = ex === 'wink' ? iris(68, 110) : iris(68, 110, ex === 'surprised');
    const mouth = ex === 'surprised' ? `<ellipse cx="100" cy="160" rx="7" ry="9" fill="#5a1a2a" stroke="${ink}" stroke-width="3"/>` : ex === 'smug' ? `<path d="M100 148 Q100 158 112 158 M100 148 Q100 156 90 154" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>` : `<path d="M100 148 Q100 160 86 158 M100 148 Q100 160 114 158" stroke="${ink}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
    const blush = ['happy', 'hearts', 'love', 'wink'].includes(ex) ? `<ellipse cx="46" cy="140" rx="12" ry="7" fill="#ff7aa8" opacity=".38"/><ellipse cx="154" cy="140" rx="12" ry="7" fill="#ff7aa8" opacity=".38"/>` : '';
    const A = {
      bow: `<g transform="translate(150 50) rotate(18)"><path d="M0 0L-22-14v28zM0 0L22-14v28z" fill="#ff4f8b" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><circle r="6" fill="#ff7aa8" stroke="${ink}" stroke-width="3"/></g>`,
      tophat: `<g transform="translate(100 34)"><ellipse rx="48" ry="9" fill="#222" stroke="${ink}" stroke-width="3"/><rect x="-30" y="-52" width="60" height="52" rx="4" fill="#222" stroke="${ink}" stroke-width="3"/><rect x="-30" y="-16" width="60" height="10" fill="#c0392b"/></g>`,
      glasses: `<g fill="none" stroke="${ink}" stroke-width="5"><circle cx="68" cy="110" r="25"/><circle cx="132" cy="110" r="25"/><path d="M93 108h14M43 104l-14-8M157 104l14-8"/></g><g fill="#fff" opacity=".18"><circle cx="68" cy="110" r="23"/><circle cx="132" cy="110" r="23"/></g>`,
      sunglasses: `<g stroke="${ink}" stroke-width="4" fill="#111"><rect x="38" y="94" width="52" height="30" rx="12"/><rect x="110" y="94" width="52" height="30" rx="12"/><path d="M90 104h20" fill="none"/></g><path d="M46 100l14 0M118 100l14 0" stroke="#fff" stroke-width="3" opacity=".4"/>`,
      headphones: `<path d="M26 112 C20 36 180 36 174 112" fill="none" stroke="#2a2a33" stroke-width="12" stroke-linecap="round"/><rect x="12" y="94" width="26" height="44" rx="12" fill="#ff7aa8" stroke="${ink}" stroke-width="4"/><rect x="162" y="94" width="26" height="44" rx="12" fill="#ff7aa8" stroke="${ink}" stroke-width="4"/>`,
      clover: `<g transform="translate(150 42) scale(.55)">${Art.clover(4).replace(/^<svg[^>]*>/, '').replace('</svg>', '')}</g>`,
      crown: `<path d="M62 46L70 14l18 20 12-26 12 26 18-20 8 32z" fill="#ffd23f" stroke="${ink}" stroke-width="4" stroke-linejoin="round"/><circle cx="100" cy="30" r="4" fill="#e5304f"/>`,
      flower: `<g transform="translate(60 48)">${[0, 72, 144, 216, 288].map(a => `<ellipse transform="rotate(${a})" cy="-10" rx="7" ry="11" fill="#ff9ec8" stroke="${ink}" stroke-width="2"/>`).join('')}<circle r="6" fill="#ffd23f" stroke="${ink}" stroke-width="2"/></g>`,
      partyhat: `<g transform="translate(100 40)"><path d="M-26 8L0-58L26 8z" fill="#7c5cff" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/><circle cy="-58" r="7" fill="#ffd23f"/><path d="M-16-14l32 0M-10-34l20 0" stroke="#fff" stroke-width="4" opacity=".7"/></g>`,
      scarf: `<path d="M44 160 Q100 190 156 160 L162 178 Q100 204 38 178z" fill="#e5304f" stroke="${ink}" stroke-width="3.5"/><path d="M130 176l8 24 18-4-6-22z" fill="#e5304f" stroke="${ink}" stroke-width="3.5"/>`
    }[p.accs] || '';
    const bgc = p.bg && p.bg !== 'none' ? `<circle cx="100" cy="100" r="98" fill="${p.bg}" opacity=".9"/>` : '';
    return `<svg viewBox="0 0 200 190" class="${o.cls || ''}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${o.label || 'cat face'}"><defs><clipPath id="c${u}"><ellipse cx="100" cy="112" rx="80" ry="64"/></clipPath><radialGradient id="r${u}" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></radialGradient></defs>${bgc}
    <path d="M32 80 L38 10 L94 46Z" fill="${earC}" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/><path d="M168 80 L162 10 L106 46Z" fill="${earC}" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/><path d="M45 62 L49 28 L76 46Z" fill="${ear}"/><path d="M155 62 L151 28 L124 46Z" fill="${ear}"/>
    <ellipse cx="100" cy="112" rx="80" ry="64" fill="${pat === 'siamese' ? acc : fur}"/><g clip-path="url(#c${u})">${pt}</g><ellipse cx="100" cy="112" rx="80" ry="64" fill="url(#r${u})"/><ellipse cx="100" cy="112" rx="80" ry="64" fill="none" stroke="${ink}" stroke-width="5"/>
    ${blush}${lE}${rE}<path d="M88 133 L112 133 L100 146Z" fill="#ff8fb1" stroke="${ink}" stroke-width="3" stroke-linejoin="round"/>${mouth}<g stroke="#fff" stroke-width="2.6" stroke-linecap="round" opacity=".92"><path d="M58 146L14 138M58 154L14 160M142 146L186 138M142 154L186 160"/></g>${A}</svg>`;
  },
  /* side-view sprite that faces RIGHT (viewBox 0 0 130 80). pose: walk | sit | sleep */
  sprite(pose = 'walk', p = null, w = 84) {
    p = p || this.my(); const u = uid(), fur = p.fur, acc = p.acc, eye = p.eye, pat = p.pat, shade = this.shade(fur, .72), ink = '#14141a', pawC = pat === 'tux' || pat === 'bicolor' || pat === 'siamese' || pat === 'calico' ? acc : fur;
    const stripes = pat === 'tabby' ? `<g stroke="${this.shade(fur, .55)}" stroke-width="3" stroke-linecap="round" opacity=".7"><path d="M40 28v10M50 27v12M60 27v12M70 28v11M80 30v9"/></g>` : '';
    const patch = pat === 'calico' ? `<ellipse cx="46" cy="38" rx="14" ry="9" fill="#e8892b"/><ellipse cx="74" cy="44" rx="11" ry="8" fill="#2a2a30"/>` : '';
    const belly = (pat === 'tux' || pat === 'bicolor' || pat === 'siamese') ? `<ellipse cx="62" cy="56" rx="30" ry="8" fill="${acc}"/><path d="M80 34 Q96 38 94 50 Q84 58 72 56Z" fill="${acc}"/>` : '';
    const head = (hx, hy, closed) => {
      const blaze = pat === 'tux' ? `<path d="M0 -15 C-4 -5 0 4 9 11 C16 6 13 -3 7 -15Z" fill="${acc}"/>` : pat === 'siamese' ? `<ellipse cx="7" cy="3" rx="11" ry="9" fill="#5b4636" opacity=".8"/>` : pat === 'bicolor' ? `<path d="M2 -15 C-2 0 2 8 10 12 L16 -4 L8 -15Z" fill="${acc}"/>` : `<ellipse cx="8" cy="6" rx="8" ry="6" fill="${acc}" opacity=".55"/>`;
      const eyeSvg = closed ? `<path d="M2 -2 q4 4 8 0" stroke="${ink}" stroke-width="1.8" fill="none" stroke-linecap="round"/>` : `<ellipse cx="6" cy="-2" rx="3.6" ry="4.4" fill="${eye}" stroke="${ink}" stroke-width="1.2"/><ellipse cx="6.6" cy="-2" rx="1.4" ry="3.2" fill="${ink}"/><circle cx="5.4" cy="-3.6" r="1" fill="#fff"/>`;
      return `<g transform="translate(${hx} ${hy})"><path d="M-11 -9 L-10 -25 L3 -14Z" fill="${pat === 'siamese' ? '#5b4636' : shade}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><path d="M2 -14 L12 -26 L15 -7Z" fill="${pat === 'siamese' ? '#5b4636' : fur}" stroke="${ink}" stroke-width="1.6" stroke-linejoin="round"/><path d="M5 -15 L11 -22 L12 -11Z" fill="#ffb4c8"/>
        <clipPath id="h${u}${hx}"><circle r="14.5"/></clipPath><circle r="14.5" fill="${pat === 'siamese' ? acc : fur}" stroke="${ink}" stroke-width="2"/><g clip-path="url(#h${u}${hx})">${blaze}</g>${eyeSvg}<path d="M12 1.5 L17 1.5 L14.5 4.5Z" fill="#ff8fb1" stroke="${ink}" stroke-width="1" stroke-linejoin="round"/><path d="M14.5 4.5 q0 3 -3 3 M14.5 4.5 q0 3 3 3" stroke="${ink}" stroke-width="1.1" fill="none"/><g stroke="#fff" stroke-width="1" opacity=".9"><path d="M12 6L26 3M12 8L26 10"/></g></g>`;
    };
    const leg = (cls, x, y, c, pv) => `<g class="lg ${cls}" style="transform-origin:${x + 4}px ${y + 2}px"><rect x="${x}" y="${y}" width="8" height="20" rx="4" fill="${c}" stroke="${ink}" stroke-width="1.6"/><rect x="${x - .5}" y="${y + 13}" width="9" height="8" rx="4" fill="${pv}" stroke="${ink}" stroke-width="1.6"/></g>`;
    let inner = '';
    if (pose === 'walk') {
      inner = `<g class="cb"><path class="tail" d="M26 44 C9 44 3 26 14 13" fill="none" stroke="${ink}" stroke-width="9.5" stroke-linecap="round" style="transform-origin:26px 44px"/><path class="tail" d="M26 44 C9 44 3 26 14 13" fill="none" stroke="${fur}" stroke-width="6.5" stroke-linecap="round" style="transform-origin:26px 44px"/>
      ${leg('l2', 33, 50, shade, pat === 'tux' ? acc : shade)}${leg('l4', 80, 50, shade, pat === 'tux' ? acc : shade)}
      <clipPath id="b${u}"><path d="M20 44 C20 30 40 25 58 25 C78 25 96 30 96 44 C96 57 78 61 58 61 C40 61 20 57 20 44Z"/></clipPath><path d="M20 44 C20 30 40 25 58 25 C78 25 96 30 96 44 C96 57 78 61 58 61 C40 61 20 57 20 44Z" fill="${fur}" stroke="${ink}" stroke-width="2.2"/><g clip-path="url(#b${u})">${belly}${patch}${stripes}</g>
      ${leg('l1', 27, 50, fur, pawC)}${leg('l3', 74, 50, fur, pawC)}${head(100, 28)}</g>`;
    } else if (pose === 'sit') {
      inner = `<path d="M30 66 C46 80 76 78 84 66" fill="none" stroke="${ink}" stroke-width="9.5" stroke-linecap="round" class="tail"/><path d="M30 66 C46 80 76 78 84 66" fill="none" stroke="${fur}" stroke-width="6.5" stroke-linecap="round" class="tail"/>
      <ellipse cx="44" cy="55" rx="22" ry="17" fill="${fur}" stroke="${ink}" stroke-width="2.2"/><path d="M40 48 C44 30 66 22 80 30 C88 40 86 58 78 68 L52 68 C46 66 42 58 40 48Z" fill="${fur}" stroke="${ink}" stroke-width="2.2"/>${pat === 'tux' ? `<path d="M70 32 C84 36 86 56 78 68 L64 68 C68 56 68 44 70 32Z" fill="${acc}"/>` : ''}${pat === 'tabby' ? `<g stroke="${this.shade(fur, .55)}" stroke-width="3" opacity=".7"><path d="M34 46v10M42 44v12"/></g>` : ''}
      <rect x="62" y="48" width="8" height="21" rx="4" fill="${fur}" stroke="${ink}" stroke-width="1.6"/><rect x="61.5" y="61" width="9" height="9" rx="4.5" fill="${pawC}" stroke="${ink}" stroke-width="1.6"/><rect x="72" y="50" width="8" height="19" rx="4" fill="${fur}" stroke="${ink}" stroke-width="1.6"/><rect x="71.5" y="61" width="9" height="9" rx="4.5" fill="${pawC}" stroke="${ink}" stroke-width="1.6"/>${head(80, 22)}`;
    } else {
      inner = `<path d="M30 56 C14 62 22 74 46 72" fill="none" stroke="${ink}" stroke-width="9.5" stroke-linecap="round"/><path d="M30 56 C14 62 22 74 46 72" fill="none" stroke="${fur}" stroke-width="6.5" stroke-linecap="round"/>
      <path d="M20 58 C20 40 44 34 62 36 C86 38 100 46 98 60 C96 72 76 74 56 74 C36 74 20 70 20 58Z" fill="${fur}" stroke="${ink}" stroke-width="2.2"/>${pat === 'tux' ? `<path d="M76 40 C92 44 100 52 98 62 C92 72 78 74 66 72 C74 62 76 52 76 40Z" fill="${acc}"/>` : ''}${pat === 'tabby' ? `<g stroke="${this.shade(fur, .55)}" stroke-width="3" opacity=".7"><path d="M36 42v10M46 40v12M56 40v12"/></g>` : ''}${head(88, 54, true)}<rect x="70" y="66" width="22" height="9" rx="4.5" fill="${pawC}" stroke="${ink}" stroke-width="1.6"/>`;
    }
    return `<svg viewBox="0 0 130 82" width="${w}" height="${Math.round(w * 82 / 130)}" class="catsvg pose-${pose}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${inner}</svg>`;
  }
};
App.Cat = Cat;

/* ================================================================== MASCOT */
const Mascot = {
  svg() { return Cat.face(Cat.my(), { cls: 'mascot rough', label: 'Your cat mascot. Click me!' }); },
  bind(root = document) {
    $$('.mascot', root).forEach(m => {
      if (m.dataset.b) return; m.dataset.b = 1; m.setAttribute('tabindex', '0');
      const move = e => { if (!m.isConnected) { removeEventListener('pointermove', move); return; } const r = m.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, a = Math.atan2(e.clientY - cy, e.clientX - cx), d = Math.min(5, Math.hypot(e.clientX - cx, e.clientY - cy) / 40);
        $$('.eye', m).forEach(x => x.style.transform = `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px)`); };
      addEventListener('pointermove', move, { passive: true });
      const act = () => { SFX.play('meow'); m.classList.remove('boing'); void m.getBoundingClientRect(); m.classList.add('boing'); const r = m.getBoundingClientRect(); FX.burst(r.left + r.width / 2, r.top + r.height / 2, 22); const b = $('#bubble'); b && (b.textContent = pick(S.quotes) + ' ' + pick(S.kaomoji)); };
      m.addEventListener('click', act); m.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(); } });
    });
  }
};
App.Mascot = Mascot;

/* ====================================================================== FX */
const FX = (() => {
  let cv, g, W, H, D = 1, P = [], Q = [], last = 0, run = false, ptr = { x: -99, y: -99, t: 0 }, fallIv = 0, storming = false, rs = 0;
  const GL = { sparkle: ['✦', '✧', '★', '·'], paw: ['🐾'], bits: ['0', '1'], heart: ['♥', '♡'], clover: ['☘', '🍀'], star: ['⭐', '✨'] };
  const FALL = { low: ['✿', '☘', '0', '1', '·', '❄'], high: ['✿', '☘', '🍀', '0', '1', '🐾', '♪', '★', '❄', '{ }', ';'] };
  const maxP = () => Perf.scale(260, 60), calm = () => settings.anim === 'off';
  function size() { if (!cv) return; D = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; cv.width = Math.ceil(W * D); cv.height = Math.ceil(H * D); }
  function sync() {
    clearInterval(fallIv); fallIv = 0; if (settings.particles === 'off' || calm()) return;
    fallIv = setInterval(() => { if (!document.hidden) fall(); }, settings.particles === 'high' ? 420 : 1100);
  }
  function init() {
    cv = $('#fx'); if (!cv) return; g = cv.getContext('2d'); size();
    addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(size, 150); });
    addEventListener('pointermove', e => {
      if (settings.trail === 'off' || e.pointerType === 'touch') return;
      const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
      if (dx * dx + dy * dy > 220 && e.timeStamp - ptr.t > 28) { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = e.timeStamp; emit(e.clientX, e.clientY); }
    }, { passive: true });
    addEventListener('pointerdown', e => { if (e.target.closest('.btn,.tab,a,button')) ring(e.clientX, e.clientY); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && (P.length || Q.length)) start(); });
    sync(); onApply(sync);
  }
  function emit(x, y) {
    if (P.length > maxP()) return; const set = GL[settings.trail] || GL.sparkle;
    P.push({ t: 'g', x, y, vx: rand(-.6, .6), vy: rand(-.8, .2), life: 1, dec: .02, ch: pick(set), s: ri(6, 11) * 2, rot: 0, vr: rand(-.1, .1) }); start();
  }
  function ring(x, y) { if (P.length > maxP()) return; P.push({ t: 'r', x, y, r: 4, life: 1, dec: .045 }); start(); }
  function burst(x = innerWidth / 2, y = innerHeight / 3, n = 70) {
    n = Math.min(160, Perf.scale(n, 12)); if (calm()) n = Math.min(n, 18);
    const cols = ['#ff7aa8', '#3aa0ff', '#ffd23f', '#2fbf71', '#c9a7ff', '#fff'];
    for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), sp = rand(3, 11); P.push({ t: 'c', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 4, life: 1, dec: .008, w: rand(5, 10), col: pick(cols), rot: rand(0, 6), vr: rand(-.3, .3), grav: .25 }); }
    start();
  }
  function cloverRain(n = 60) {
    n = Perf.scale(n, 14); if (calm()) n = 14; const now = performance.now();
    for (let i = 0; i < n; i++) Q.push({ at: now + i * 45, p: { t: 'x', x: rand(0, innerWidth), y: -30, vx: rand(-.5, .5), vy: rand(2, 5), life: 1, dec: .0014, ch: pick(['🍀', '☘️', '🍀', '✨']), s: ri(9, 17) * 2, rot: rand(0, 6), vr: rand(-.06, .06), ph: rand(0, 6) } });
    start();
  }
  function fall() {
    const set = FALL[settings.particles]; if (!set) return; let c = 0; for (const p of P) if (p.t === 'f') c++;
    if (c > Perf.scale(settings.particles === 'high' ? 42 : 14, 4)) return;
    P.push({ t: 'f', x: rand(0, W), y: -20, vx: rand(-.3, .3), vy: rand(.5, 1.6), life: 1, dec: .0008, ch: pick(set), s: ri(6, 12) * 2, rot: rand(0, 6), vr: rand(-.02, .02), ph: rand(0, 6) }); start();
  }
  function stickerStorm() {
    if (storming || calm()) return; storming = true; const names = Art.names(), n = Perf.scale(16, 6);
    for (let i = 0; i < n; i++) setTimeout(() => { const d = document.createElement('div'); d.className = 'sticker-fall'; d.innerHTML = Art.sticker(pick(names)); d.style.cssText = `left:${rand(2, 94)}vw;animation-duration:${rand(3, 6)}s;width:${ri(36, 64)}px`; document.body.appendChild(d); setTimeout(() => d.remove(), 6500); }, i * 140);
    setTimeout(() => { storming = false; }, n * 140 + 6600);
  }
  function start() { if (run || !g) return; run = true; last = performance.now(); requestAnimationFrame(tick); }
  function tick(now) { try { frame(now); } catch (e) { P.length = 0; Q.length = 0; run = false; console.error('FX frame failed', e); } }
  function frame(now) {
    Perf.tick(now); const dt = Math.max(0, Math.min(50, now - last)); last = now; const k = dt / 16;   // rAF timestamps can precede performance.now(): never allow a negative step
    for (let i = Q.length - 1; i >= 0; i--) if (Q[i].at <= now) { P.push(Q[i].p); Q.splice(i, 1); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
    const fcol = Col.mute, acc = Col.accent;
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.life -= p.dec * k;
      if (p.life <= 0 || p.y > H + 50) { P[i] = P[P.length - 1]; P.pop(); continue; }
      g.globalAlpha = p.life > 1 ? 1 : p.life;
      switch (p.t) {
        case 'g': p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k; Spr.put(g, D, Spr.get(p.ch, p.s, acc, 'sans-serif'), p.x, p.y, p.rot); break;
        case 'r': p.r += 3 * k; g.setTransform(D, 0, 0, D, 0, 0); g.strokeStyle = fcol; g.lineWidth = 2; g.beginPath(); g.arc(p.x, p.y, Math.max(0, p.r), 0, 6.3); g.stroke(); break;
        case 'c': { p.vy += p.grav * k; p.vx *= .99; p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k; const c = Math.cos(p.rot) * D, n = Math.sin(p.rot) * D; g.setTransform(c, n, -n, c, p.x * D, p.y * D); g.fillStyle = p.col; g.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2); break; }
        case 'x': p.ph += .03 * k; p.x += p.vx * k + Math.sin(p.ph) * 1.1 * k; p.y += p.vy * k; p.rot += p.vr * k; Spr.put(g, D, Spr.get(p.ch, p.s, '', 'serif'), p.x, p.y, p.rot); break;
        default: p.ph += .02 * k; p.x += p.vx * k + Math.sin(p.ph) * .6 * k; p.y += p.vy * k; p.rot += p.vr * k; g.globalAlpha = Math.min(.5, g.globalAlpha); Spr.put(g, D, Spr.get(p.ch, p.s, fcol, 'monospace'), p.x, p.y, p.rot);
      }
    }
    g.globalAlpha = 1; g.setTransform(1, 0, 0, 1, 0, 0);
    if (!document.hidden && (P.length || Q.length)) requestAnimationFrame(tick); else run = false;
  }
  return { init, burst, start, ring, size, cloverRain, stickerStorm, sync, count: () => P.length };
})();
App.FX = FX;

/* ============================================================ BACKGROUNDS (canvas) */
const BG = (() => {
  let cv, g, W, H, D = 1, mode = 'blur', items = [], raf = 0, last = 0, t = 0, acc = 0, mxAcc = 0, stat = null, glow = null, rs = 0, lan = null, px = -999, py = -999; const segs = [[], [], []];
  const CANVAS = ['stars', 'rain', 'sakura', 'clover', 'bubbles', 'fireflies', 'snow', 'matrix', 'synth', 'waves', 'constellation', 'lanterns'];
  const mobile = () => innerWidth < 760, TAU = 6.2832;
  const lim = () => Math.max(8, Math.ceil(items.length * Math.min(1, Perf.q * 1.2 + .1)));
  const CH = () => String.fromCharCode(0x30A0 + ri(0, 95));
  function size() {
    if (!cv) return; D = Math.min(devicePixelRatio || 1, mobile() ? 1 : 1.5); W = innerWidth; H = innerHeight; cv.width = Math.ceil(W * D); cv.height = Math.ceil(H * D); stat = null; seed();
    if (!raf && CANVAS.includes(mode)) { mxAcc = 1e9; draw(1, 100); }
  }
  function seed() {
    items = []; const k = mobile() ? .5 : 1;
    const n = { stars: 130, rain: 120, sakura: 38, clover: 26, bubbles: 34, fireflies: 40, snow: 90, matrix: 0, synth: 0, waves: 0, constellation: 56, lanterns: 15 }[mode] * k | 0;
    for (let i = 0; i < n; i++) { const z = rand(.2, 1); items.push({ x: rand(0, W), y: rand(0, H), z, s: rand(.5, 1.6), a: rand(0, 6.28), v: rand(.3, 1), col: mode === 'sakura' ? `rgba(255,${150 + z * 60 | 0},${190 + z * 40 | 0},.8)` : '' }); }
    if (mode === 'matrix') { const c = Math.ceil(W / 18); items = Array.from({ length: c }, () => rand(-40, 0)); }
  }
  function mkGlow() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,240,140,1)'); gr.addColorStop(1, 'rgba(255,240,140,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c; }
  function mkLantern(h) {   // pre-rendered glowing paper lantern (drawn with drawImage each frame — no gradients per frame)
    const c = document.createElement('canvas'); c.width = 72; c.height = 110; const x = c.getContext('2d'), gr = x.createRadialGradient(36, 50, 4, 36, 50, 36); gr.addColorStop(0, `hsla(${h},100%,70%,.9)`); gr.addColorStop(1, `hsla(${h},100%,60%,0)`); x.fillStyle = gr; x.fillRect(0, 0, 72, 110);
    x.strokeStyle = 'rgba(255,230,190,.8)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(36, 4); x.lineTo(36, 24); x.stroke(); x.fillStyle = `hsl(${h},90%,55%)`; x.strokeStyle = `hsl(${h},90%,32%)`; x.lineWidth = 2;
    x.beginPath(); (x.roundRect || x.rect).call(x, 22, 24, 28, 38, 10); x.fill(); x.stroke(); x.fillStyle = `hsl(${h},95%,78%)`; x.beginPath(); x.ellipse(36, 43, 7, 14, 0, 0, 6.3); x.fill(); x.fillStyle = `hsl(${h},90%,32%)`; x.fillRect(27, 20, 18, 5); x.fillRect(27, 61, 18, 5); x.beginPath(); x.moveTo(33, 66); x.lineTo(33, 82); x.moveTo(39, 66); x.lineTo(39, 86); x.stroke(); return c;
  }
  function mkSynth() {
    stat = document.createElement('canvas'); stat.width = cv.width; stat.height = cv.height; const x = stat.getContext('2d'); x.setTransform(D, 0, 0, D, 0, 0);
    const hz = H * .55, gr = x.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1a0536'); gr.addColorStop(.55, '#7a1f7a'); gr.addColorStop(.56, '#10042a'); gr.addColorStop(1, '#2a0a50'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
    const sg = x.createLinearGradient(0, hz - 140, 0, hz); sg.addColorStop(0, '#ffe34d'); sg.addColorStop(1, '#ff3d9a'); x.fillStyle = sg; x.beginPath(); x.arc(W / 2, hz - 10, Math.min(130, W * .22), Math.PI, 0); x.fill();
    x.fillStyle = '#10042a'; for (let i = 0; i < 6; i++) x.fillRect(W / 2 - 140, hz - 8 - i * 18, 280, 2 + i * 1.6);
  }
  function setMode(m) {
    mode = m; lan = null; if (!cv) return; const on = CANVAS.includes(m); cv.style.display = on ? 'block' : 'none'; stat = null;
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
    if (!on) { if (raf) { cancelAnimationFrame(raf); raf = 0; } return; }
    seed(); mxAcc = 1e9;
    if (settings.anim === 'off') { if (raf) { cancelAnimationFrame(raf); raf = 0; } for (let i = 0, n = m === 'matrix' ? 18 : 1; i < n; i++) { mxAcc = 1e9; draw(1, 100); } return; }
    if (!raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  function loop(now) {
    raf = 0; if (!CANVAS.includes(mode) || document.hidden || settings.anim === 'off') return; raf = requestAnimationFrame(loop);
    Perf.tick(now); const dt = Math.max(0, Math.min(80, now - last)); last = now; acc += dt; if (acc < (Perf.q < .5 ? 46 : 30)) return;
    const d = acc; acc = 0; t += d / 1000; draw(Math.min(3, d / 16.7), d);
  }
  function matrix(ms) {
    mxAcc += ms; if (mxAcc < 90) return; mxAcc = 0;
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
    g.font = '16px monospace'; g.fillStyle = 'rgba(120,255,160,.95)'; const n = Math.min(items.length, lim());
    for (let i = 0; i < n; i++) { const y = items[i]; if (y > 0) g.fillText(CH(), i * 18, y * 18); items[i] = y * 18 > H + 40 && Math.random() > .96 ? rand(-30, 0) : y + 1; }
  }
  function draw(k, ms) {
    g.setTransform(D, 0, 0, D, 0, 0);
    if (mode === 'matrix') return matrix(ms);
    g.clearRect(0, 0, W, H); const n = Math.min(items.length, lim());
    if (mode === 'stars') {
      g.fillStyle = '#fff';
      for (let i = 0; i < n; i++) { const s = items[i]; s.x -= .08 * s.z * k; s.y += .05 * s.z * k; if (s.x < 0) s.x = W; if (s.y > H) s.y = 0; g.globalAlpha = .35 + .65 * Math.abs(Math.sin(t * s.v * 2 + s.a)); g.beginPath(); g.arc(s.x, s.y, s.s * s.z * 1.4, 0, TAU); g.fill(); }
      g.globalAlpha = 1; if (Math.random() < .004) items.shoot = { x: rand(0, W), y: rand(0, H / 2), l: 0 };
      const sh = items.shoot; if (sh) { sh.l += 12 * k; sh.x += 10 * k; sh.y += 5 * k; const gr = g.createLinearGradient(sh.x - sh.l, sh.y - sh.l / 2, sh.x, sh.y); gr.addColorStop(0, 'transparent'); gr.addColorStop(1, '#fff'); g.strokeStyle = gr; g.lineWidth = 2; g.beginPath(); g.moveTo(sh.x - sh.l, sh.y - sh.l / 2); g.lineTo(sh.x, sh.y); g.stroke(); if (sh.l > 120) items.shoot = null; }
    } else if (mode === 'rain') {
      g.strokeStyle = 'rgba(170,200,255,.45)'; g.lineWidth = 1.2; g.beginPath();
      for (let i = 0; i < n; i++) { const s = items[i]; s.y += (9 + s.z * 12) * k; s.x -= 2 * k; if (s.y > H) { s.y = -20; s.x = rand(0, W + 60); } g.moveTo(s.x, s.y); g.lineTo(s.x + 3, s.y + 12 + s.z * 10); } g.stroke();
    } else if (mode === 'sakura') {
      for (let i = 0; i < n; i++) { const s = items[i]; s.a += .02 * k; s.y += (.7 + s.z) * k; s.x += (Math.sin(s.a) * .8 + .3) * k; if (s.y > H + 20) { s.y = -20; s.x = rand(0, W); } if (s.x > W + 20) s.x = -20; const c = Math.cos(s.a) * D, sn = Math.sin(s.a) * D; g.setTransform(c, sn, -sn, c, s.x * D, s.y * D); g.fillStyle = s.col; g.beginPath(); g.ellipse(0, 0, 7 * s.s, 4 * s.s, 0, 0, TAU); g.fill(); }
    } else if (mode === 'clover') {
      for (let i = 0; i < n; i++) { const s = items[i]; s.a += .006 * k; s.y -= (.25 + s.z * .4) * k; s.x += Math.sin(t + s.a * 3) * .3 * k; if (s.y < -30) { s.y = H + 30; s.x = rand(0, W); } g.globalAlpha = .35 + s.z * .5; Spr.put(g, D, Spr.get('🍀', 16 + s.z * 28, '', 'serif'), s.x, s.y, Math.sin(s.a * 4) * .5); }
    } else if (mode === 'bubbles') {
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.6; g.fillStyle = 'rgba(255,255,255,.08)';
      for (let i = 0; i < n; i++) { const s = items[i]; s.y -= (.3 + s.z * .8) * k; s.x += Math.sin(t * s.v + s.a) * .4 * k; if (s.y < -40) { s.y = H + 40; s.x = rand(0, W); } const r = 8 + s.z * 30; g.beginPath(); g.arc(s.x, s.y, r, 0, TAU); g.fill(); g.stroke(); }
      g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); for (let i = 0; i < n; i++) { const s = items[i], r = 8 + s.z * 30; g.moveTo(s.x - r * .35 + r * .18, s.y - r * .35); g.arc(s.x - r * .35, s.y - r * .35, r * .18, 0, TAU); } g.fill();
    } else if (mode === 'fireflies') {
      if (!glow) glow = mkGlow();
      for (let i = 0; i < n; i++) { const s = items[i]; s.a += .01 * k; s.x += Math.cos(s.a * 2 + s.v * 6) * .6 * k; s.y += Math.sin(s.a * 1.7 + s.v * 4) * .5 * k; if (s.x < 0) s.x = W; if (s.x > W) s.x = 0; if (s.y < 0) s.y = H; if (s.y > H) s.y = 0; g.globalAlpha = .25 + .75 * Math.abs(Math.sin(t * s.v * 2 + s.a)); const r = 14 * s.z + 4; g.drawImage(glow, s.x - r, s.y - r, r * 2, r * 2); }
    } else if (mode === 'snow') {
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath();
      for (let i = 0; i < n; i++) { const s = items[i]; s.a += .01 * k; s.y += (.5 + s.z * 1.2) * k; s.x += Math.sin(s.a) * .6 * k; if (s.y > H + 6) { s.y = -6; s.x = rand(0, W); } const r = 1 + s.z * 2.6; g.moveTo(s.x + r, s.y); g.arc(s.x, s.y, r, 0, TAU); } g.fill();
    } else if (mode === 'constellation') {
      g.fillStyle = Col.accent; g.strokeStyle = Col.accent2; g.lineWidth = 1; segs[0].length = segs[1].length = segs[2].length = 0;
      for (let i = 0; i < n; i++) { const s = items[i]; s.x += Math.cos(s.a) * .25 * s.v * k; s.y += Math.sin(s.a) * .25 * s.v * k; s.a += (Math.random() - .5) * .04;
        const dx = s.x - px, dy = s.y - py, d2 = dx * dx + dy * dy; if (d2 < 19600 && d2 > 1) { const f = (1 - Math.sqrt(d2) / 140) * 1.6 * k, dd = Math.sqrt(d2); s.x += dx / dd * f; s.y += dy / dd * f; }   // gently pushed away from the pointer
        if (s.x < -10) s.x = W + 10; else if (s.x > W + 10) s.x = -10; if (s.y < -10) s.y = H + 10; else if (s.y > H + 10) s.y = -10; }
      for (let i = 0; i < n; i++) { const a = items[i]; for (let j = i + 1; j < n; j++) { const b = items[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy; if (d2 < 19600) { const bk = segs[d2 < 4900 ? 2 : d2 < 10800 ? 1 : 0]; bk.push(a.x, a.y, b.x, b.y); } } }
      for (let b = 0; b < 3; b++) { const sg = segs[b]; if (!sg.length) continue; g.globalAlpha = [.14, .3, .55][b]; g.beginPath(); for (let i = 0; i < sg.length; i += 4) { g.moveTo(sg[i], sg[i + 1]); g.lineTo(sg[i + 2], sg[i + 3]); } g.stroke(); }
      g.globalAlpha = .9; g.beginPath(); for (let i = 0; i < n; i++) { const s = items[i], r = 1.2 + s.z * 1.8; g.moveTo(s.x + r, s.y); g.arc(s.x, s.y, r, 0, TAU); } g.fill();
    } else if (mode === 'lanterns') {
      if (!lan) lan = [mkLantern(18), mkLantern(340), mkLantern(42)];
      for (let i = 0; i < n; i++) { const s = items[i]; s.a += .008 * k; s.y -= (.25 + s.z * .55) * k; s.x += Math.sin(s.a * 3 + s.v * 5) * .35 * k; if (s.y < -120) { s.y = H + 120; s.x = rand(0, W); }
        const sc = .5 + s.z * .9, rot = Math.sin(s.a * 3 + s.v * 5) * .12; g.globalAlpha = .55 + .4 * Math.abs(Math.sin(t * s.v * 1.5 + s.a)); const c = Math.cos(rot) * D, sn = Math.sin(rot) * D; g.setTransform(c, sn, -sn, c, s.x * D, s.y * D); g.drawImage(lan[i % 3], -36 * sc, -4 * sc, 72 * sc, 110 * sc); }
    } else if (mode === 'synth') {
      if (!stat) mkSynth(); g.drawImage(stat, 0, 0, W, H); const hz = H * .55;
      g.strokeStyle = 'rgba(255,60,200,.55)'; g.lineWidth = 1.4; g.beginPath();
      for (let i = -12; i <= 12; i++) { g.moveTo(W / 2 + i * 14, hz); g.lineTo(W / 2 + i * (W / 8), H); }
      const off = (t * .5) % 1; for (let j = 0; j < 12; j++) { const p = Math.pow((j + off) / 12, 2.2), y = hz + p * (H - hz); g.moveTo(0, y); g.lineTo(W, y); } g.stroke();
    } else if (mode === 'waves') {
      g.globalAlpha = .16; const steps = Perf.q < .5 ? 28 : 18;
      for (let k2 = 0; k2 < 5; k2++) { g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + steps; x += steps) g.lineTo(x, H * (.55 + k2 * .09) + Math.sin(x / (110 + k2 * 40) + t * (.5 + k2 * .15) + k2) * (16 + k2 * 6)); g.lineTo(W, H); g.closePath(); g.fillStyle = k2 % 2 ? Col.accent : Col.accent2; g.fill(); }
    }
    g.globalAlpha = 1; g.setTransform(D, 0, 0, D, 0, 0);
  }
  function init() {
    cv = $('#bgc'); if (!cv) return; g = cv.getContext('2d'); size();
    addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; }, { passive: true }); addEventListener('pointerleave', () => { px = py = -999; });
    addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(size, 180); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && CANVAS.includes(mode) && !raf && settings.anim !== 'off') { last = performance.now(); raf = requestAnimationFrame(loop); } });
    setMode(settings.bg);
  }
  return { init, setMode, size, CANVAS };
})();
App.BG = BG;

/* ================================================================== DESK PET */
const Pet = (() => {
  let el, inner, st = 'walk', x = 60, tx = 300, until = 0, dir = 1, py = 0, vy = 0, drag = null, sig = '', raf = 0, last = 0, moved = false;
  const KEY = 'pet', get = () => Object.assign({ name: 'Mochi', fed: Date.now(), played: Date.now(), pats: 0, born: Date.now() }, store.get(KEY, {}));
  const save = d => store.set(KEY, d);
  const stats = () => { const d = get(), now = Date.now(); return { name: d.name, pats: d.pats, age: Math.floor((now - d.born) / 864e5), hunger: Math.max(0, Math.round(100 - (now - d.fed) / 36e5 / 6 * 100)), joy: Math.max(0, Math.round(100 - (now - d.played) / 36e5 / 8 * 100)) }; };
  function act(k) { const d = get(); if (k === 'feed') d.fed = Date.now(); if (k === 'play') d.played = Date.now(); if (k === 'pat') { d.pats++; d.played = Math.max(d.played, Date.now() - 36e5); } save(d); }
  function heart(ch) { if (!el) return; const s = document.createElement('span'); s.className = 'hr'; s.textContent = ch || pick(['♥', '♡', '✦', '🐾', '🍀']); s.style.left = ri(8, 56) + 'px'; el.appendChild(s); setTimeout(() => s.remove(), 1100); }
  function render() { const p = Cat.my(), pose = st === 'walk' ? 'walk' : st === 'sleep' ? 'sleep' : 'sit', key = pose + JSON.stringify(p); if (key === sig) return; sig = key; inner.innerHTML = Cat.sprite(pose, p, 88); }
  function tick(now) {
    raf = requestAnimationFrame(tick); if (!el) return; const dt = Math.min(48, now - last) / 16.7; last = now; const W = innerWidth - 90, t = Date.now();
    if (!drag) {
      if (py > 0 || vy) { vy += .6 * dt; py -= vy * dt; if (py <= 0) { py = 0; if (vy < -3) { } vy = 0; } }
      if (st === 'walk') { const dx = tx - x; if (Math.abs(dx) < 3) { const r = Math.random(); if (r < .45) { st = 'sit'; until = t + ri(2500, 7000); } else if (r < .6) { st = 'sleep'; until = t + ri(6000, 12000); } else tx = rand(10, W); } else { dir = dx > 0 ? 1 : -1; x += dir * 1.5 * dt; } }
      else if (t > until) { st = 'walk'; tx = rand(10, W); }
    }
    x = clamp(x, 0, innerWidth - 80); render();
    el.style.left = x + 'px'; el.style.transform = `translateY(${-py}px)`; inner.style.transform = `scaleX(${dir})`; el.classList.toggle('zz', st === 'sleep'); el.classList.toggle('held', !!drag);
  }
  function sync() {
    if (settings.pet && !el) {
      el = document.createElement('div'); el.id = 'pet'; el.setAttribute('role', 'button'); el.tabIndex = 0; el.setAttribute('aria-label', 'desk cat: click to pet, drag to move'); inner = document.createElement('div'); inner.className = 'petin'; el.appendChild(inner); document.body.appendChild(el);
      const pat = () => { SFX.play('meow'); act('pat'); heart(); heart(); st = 'sit'; until = Date.now() + 3500; vy = -9; py = .1; };
      el.addEventListener('keydown', e => { if (e.key === 'Enter') pat(); });
      el.addEventListener('pointerdown', e => { if (e.button) return; moved = false; drag = { sx: e.clientX, sy: e.clientY, ox: e.clientX - x }; el.setPointerCapture(e.pointerId);
        const mv = ev => { if (!drag) return; if (!moved && Math.hypot(ev.clientX - drag.sx, ev.clientY - drag.sy) < 6) return; moved = true; x = ev.clientX - drag.ox; py = Math.max(0, innerHeight - 52 - ev.clientY - 30); dir = ev.movementX ? Math.sign(ev.movementX) : dir; st = 'sit'; };
        const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); const was = moved; drag = null; if (was) { SFX.play('pop'); st = 'walk'; tx = rand(10, innerWidth - 90); vy = 0; } else pat(); };
        el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); });
      last = performance.now(); raf = requestAnimationFrame(tick);
    } else if (!settings.pet && el) { cancelAnimationFrame(raf); el.remove(); el = null; sig = ''; }
    if (el) sig = '';
  }
  onApply(sync);
  return { stats, act, heart, sync, speak(t) { if (el) { const b = document.createElement('span'); b.className = 'hr'; b.textContent = t; el.appendChild(b); setTimeout(() => b.remove(), 1100); } } };
})();
App.Pet = Pet;

/* ==================================================================== DOODLE */
const Doodle = (() => {
  let cv, g, bar, on = false, tool = 'pen', color = '#111111', size = 4, strokes = [], cur = null, pass = false;
  const COLS = ['#111111', '#ff9f1c', '#2fbf71', '#3aa0ff', '#e5484d', '#ff7aa8', '#ffffff'];
  function ensure() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.id = 'doodle'; cv.setAttribute('aria-label', 'doodle layer'); document.body.appendChild(cv); g = cv.getContext('2d');
    sz(); addEventListener('resize', () => { sz(); redraw(); });
    cv.addEventListener('pointerdown', e => { if (pass) return; cv.setPointerCapture(e.pointerId); cur = { tool, color, size, pts: [[e.clientX, e.clientY]] }; strokes.push(cur); redraw(); });
    cv.addEventListener('pointermove', e => { if (!cur) return; (e.getCoalescedEvents ? e.getCoalescedEvents() : [e]).forEach(x => cur.pts.push([x.clientX, x.clientY])); redraw(); });
    const up = () => { cur = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  function sz() { const r = devicePixelRatio || 1; cv.width = innerWidth * r; cv.height = innerHeight * r; g.setTransform(r, 0, 0, r, 0, 0); }
  function redraw() {
    g.clearRect(0, 0, innerWidth, innerHeight);
    strokes.forEach(s => {
      g.save(); g.lineCap = s.tool === 'hl' ? 'butt' : 'round'; g.lineJoin = 'round'; g.strokeStyle = s.color; g.globalAlpha = s.tool === 'hl' ? .32 : 1; g.globalCompositeOperation = s.tool === 'er' ? 'destination-out' : 'source-over';
      const w = s.tool === 'pen' ? s.size : s.size * 4, p = s.pts;
      if (p.length === 1) { g.fillStyle = s.color; g.beginPath(); g.arc(p[0][0], p[0][1], w / 2, 0, 7); g.fill(); }
      else { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length - 1; i++) g.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2); const l = p[p.length - 1]; g.lineTo(l[0], l[1]); g.lineWidth = w; g.stroke(); }
      g.restore();
    });
  }
  function toolbar() {
    bar = document.createElement('div'); bar.className = 'dbar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'doodle tools');
    bar.innerHTML = `<button class="btn sm on" data-t="pen" title="pen">✏</button><button class="btn sm" data-t="hl" title="highlighter">🖍</button><button class="btn sm" data-t="er" title="eraser">🧽</button>${COLS.map(c => `<button class="sw1 ${c === color ? 'on' : ''}" data-c="${c}" style="background:${c}" aria-label="color ${c}"></button>`).join('')}<input type="range" min="1" max="18" value="${size}" id="dsz" aria-label="brush size" style="width:80px"><button class="btn sm" data-a="undo" title="undo">↶</button><button class="btn sm" data-a="clear" title="clear">🗑</button><button class="btn sm" data-a="pass" title="let me scroll / click the page">✋</button><button class="btn sm" data-a="save" title="save PNG">💾</button><button class="btn sm" data-a="close" title="close">✕</button>`;
    bar.addEventListener('click', e => {
      const t = e.target.closest('[data-t]'), c = e.target.closest('[data-c]'), a = e.target.closest('[data-a]');
      if (t) { tool = t.dataset.t; $$('[data-t]', bar).forEach(x => x.classList.toggle('on', x === t)); }
      if (c) { color = c.dataset.c; if (tool === 'er') tool = 'pen'; $$('[data-c]', bar).forEach(x => x.classList.toggle('on', x === c)); $$('[data-t]', bar).forEach(x => x.classList.toggle('on', x.dataset.t === tool)); }
      if (a) { const k = a.dataset.a;
        if (k === 'undo') { strokes.pop(); redraw(); } else if (k === 'clear') { strokes = []; redraw(); SFX.play('close'); }
        else if (k === 'pass') { pass = !pass; cv.style.pointerEvents = pass ? 'none' : 'auto'; a.classList.toggle('on', pass); toast(pass ? 'Scroll mode — page is clickable. Tap ✋ again to draw.' : 'Drawing mode'); }
        else if (k === 'save') cv.toBlob(b => download('doodle.png', b)); else if (k === 'close') toggle(false); }
    });
    bar.addEventListener('input', e => { if (e.target.id === 'dsz') size = +e.target.value; });
    document.body.appendChild(bar);
  }
  function toggle(v) {
    ensure(); on = v == null ? !on : v; cv.style.display = on ? 'block' : 'none'; pass = false; cv.style.pointerEvents = 'auto';
    if (on) { if (!bar) toolbar(); toast('✏ Doodle mode: draw on the page. Esc to close.'); SFX.play('open'); } else if (bar) { bar.remove(); bar = null; }
  }
  addEventListener('keydown', e => { if (on && e.key === 'Escape') toggle(false); else if (on && (e.ctrlKey || e.metaKey) && e.key === 'z') { strokes.pop(); redraw(); } });
  return { toggle, get on() { return on; } };
})();
App.Doodle = Doodle;

/* ========================================================= tilt + stickers drift */
document.addEventListener('pointermove', e => {
  if (!settings.tilt || e.pointerType === 'touch') return;
  const c = e.target.closest && e.target.closest('.card,.tile.tilt'); const prev = document._tc;
  if (prev && prev !== c) { prev.style.transform = ''; document._tc = null; }
  if (!c) return; const r = c.getBoundingClientRect(), px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
  c.style.transform = `perspective(800px) rotateX(${(-py * 6).toFixed(2)}deg) rotateY(${(px * 6).toFixed(2)}deg) translateY(-3px)`; document._tc = c;
}, { passive: true });
document.addEventListener('pointerleave', () => { if (document._tc) { document._tc.style.transform = ''; document._tc = null; } }, true);
function driftStickers() {
  let box = $('#drift'); if (!settings.stickers) { box && box.remove(); return; } if (box) return;
  box = document.createElement('div'); box.id = 'drift'; box.setAttribute('aria-hidden', 'true');
  ['clover', 'paw', 'star', 'sakura', 'cassette', 'heart', 'headphones', 'moon', 'coffee', 'floppy'].forEach((n, i) => { const d = document.createElement('div'); d.className = 'dr'; d.innerHTML = Art.sticker(n); d.style.cssText = `left:${i % 2 ? rand(1, 7) : rand(90, 97)}vw;top:${rand(4, 88)}vh;width:${ri(34, 58)}px;animation-delay:${-rand(0, 20)}s;animation-duration:${ri(14, 30)}s`; box.appendChild(d); });
  document.body.appendChild(box);
}
onApply(driftStickers);
document.addEventListener('DOMContentLoaded', () => { refreshCols(); FX.init(); BG.init(); Pet.sync(); driftStickers(); });
onApply(() => BG.setMode(settings.bg));
})();
