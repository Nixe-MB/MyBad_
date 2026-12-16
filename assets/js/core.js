/* ===========================================================================
   core.js — utilities, settings, soft navigation, loader/boot, shell wiring, PWA
   Loaded after content.js. Other modules extend window.App.
   =========================================================================== */
(function () {
'use strict';
const S = window.SITE;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => Math.random() * (b - a) + a;
const ri = (a, b) => Math.floor(rand(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const h = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const alive = el => !!(el && el.isConnected);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isNew = (d, days = 14) => { if (!d) return false; const t = Date.parse(d); return !isNaN(t) && (Date.now() - t) / 864e5 <= days; };

/* ---------------- storage (every key starts with "oreo.") ---------------- */
const store = {
  get(k, d) { try { const v = localStorage.getItem('oreo.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('oreo.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem('oreo.' + k); } catch (e) {} },
  all() { const o = {}; try { Object.keys(localStorage).filter(k => k.startsWith('oreo.')).forEach(k => o[k] = localStorage.getItem(k)); } catch (e) {} return o; },
  restore(o) { let n = 0; Object.entries(o || {}).forEach(([k, v]) => { if (k.startsWith('oreo.') && typeof v === 'string') { try { localStorage.setItem(k, v); n++; } catch (e) {} } }); return n; },
  clear() { try { Object.keys(localStorage).filter(k => k.startsWith('oreo.')).forEach(k => localStorage.removeItem(k)); } catch (e) {} }
};

/* ---------------- settings ---------------- */
const DEF = { theme: 'gray', sfx: true, sfxVol: 0.55, sfxPack: 'retro', hover: true, crt: false, trail: reduced ? 'off' : 'sparkle', particles: reduced ? 'off' : 'low',
  cursor: 'paw', boot: 'full', perf: 'auto', meowVoice: 'kitten', font: 1, bg: 'blur', pet: !reduced, tilt: !reduced, anim: reduced ? 'off' : 'normal', stickers: !reduced };
const settings = Object.assign({}, DEF, store.get('settings', {}));
if (settings.cursor === true) settings.cursor = 'paw'; if (settings.cursor === false) settings.cursor = 'default';
if (typeof settings.boot === 'boolean') settings.boot = settings.boot ? 'full' : 'off';
const saveSettings = () => store.set('settings', settings);
const hooks = [];
const THEMES = { gray: 'Flash Gray', night: 'Night Shift', term: 'Phosphor', blue: 'Blueprint', sakura: 'Sakura', vapor: 'Vapor', clover: 'Lucky Clover', sunset: 'Sunset', candy: 'Candy', coffee: 'Coffee', mint: 'Mint Soda', ink: 'Ink & Paper' };
function applySettings() {
  const d = document.documentElement, b = document.body;
  d.dataset.theme = settings.theme; d.dataset.anim = settings.anim; d.style.setProperty('--fs', (16 * settings.font) + 'px');
  b.dataset.bg = settings.bg; b.classList.toggle('crt', !!settings.crt);
  const cur = { paw: '🐾', clover: '🍀', star: '⭐', heart: '💖' }[settings.cursor];
  if (cur) { const svg = encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><text y="22" font-size="22">${cur}</text></svg>`); d.style.setProperty('--cur', `url("data:image/svg+xml,${svg}") 6 6, auto`); b.style.cursor = 'var(--cur)'; } else b.style.cursor = '';
  const meta = $('meta[name=theme-color]'); if (meta) setTimeout(() => { meta.content = getComputedStyle(d).getPropertyValue('--title').trim() || '#000'; }, 30);
  hooks.forEach(f => { try { f(); } catch (e) { console.error(e); } });
}
const setSetting = (k, v) => { settings[k] = v; saveSettings(); applySettings(); };
const setTheme = t => { setSetting('theme', t); App.SFX && App.SFX.play('pop'); };

/* ---------------- toast / modal / download / copy ---------------- */
function toast(msg, ms = 3400) {
  const box = $('#toasts'); if (!box) return;
  const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = msg; box.appendChild(t);
  setTimeout(() => t.classList.add('bye'), ms - 300); setTimeout(() => t.remove(), ms);
  while (box.children.length > 4) box.firstChild.remove();
}
function modal(title, html, opts = {}) {
  const prev = document.activeElement;
  const ov = document.createElement('div'); ov.className = 'ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', title);
  ov.innerHTML = `<div class="box${opts.wide ? ' wide' : ''}"><div class="bt"><span>${h(title)}</span><button class="btn sm" data-x aria-label="Close">✕</button></div><div class="bd">${html}</div></div>`;
  const close = () => { App.SFX && App.SFX.play('close'); document.removeEventListener('keydown', esc); ov.remove(); try { prev && prev.focus && prev.focus(); } catch (e) {} opts.onClose && opts.onClose(); };
  const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('[data-x]')) close(); });
  document.addEventListener('keydown', esc); document.body.appendChild(ov); App.SFX && App.SFX.play('open');
  return { el: ov, close };
}
function download(name, content, mime = 'text/plain') {
  const b = content instanceof Blob ? content : new Blob([content], { type: mime });
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 600);
}
async function copy(t) {
  try { await navigator.clipboard.writeText(t); toast('Copied ✔'); }
  catch (e) { const x = document.createElement('textarea'); x.value = t; x.style.position = 'fixed'; x.style.opacity = '0'; document.body.appendChild(x); x.select(); try { document.execCommand('copy'); toast('Copied ✔'); } catch (_) { toast('Copy failed'); } x.remove(); }
}

/* ---------------- leave hooks (cleanup when a page is swapped out) ---------------- */
const leave = [];
const onLeave = fn => leave.push(fn);
const runLeave = () => { while (leave.length) { try { leave.pop()(); } catch (e) { console.error(e); } } };

/* ---------------- generic tab widget ---------------- */
function tabs(root, names, init, opts = {}) {
  root.innerHTML = `<div class="tabsw"><button class="tsa l" tabindex="-1" aria-hidden="true" data-ts="-1">${icon('chevron-left')}</button><div class="tabsx" role="tablist"><span class="ind" aria-hidden="true"></span>${names.map(n => `<button role="tab" data-tb="${n[0]}" id="tab-${n[0]}" aria-controls="tb" tabindex="-1" aria-selected="false">${n[1]}</button>`).join('')}</div><button class="tsa r" tabindex="-1" aria-hidden="true" data-ts="1">${icon('chevron-right')}</button></div><div class="tabbody" id="tb" role="tabpanel"></div>`;
  let body = $('#tb', root), cur = '';
  const bar = $('.tabsx', root), wrap = $('.tabsw', root), ind = $('.ind', bar);
  const edge = () => { wrap.classList.toggle('can-l', bar.scrollLeft > 4); wrap.classList.toggle('can-r', bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 4); };
  const place = (smooth = true) => {
    const on = $('[data-tb].on', bar); if (!on) return; ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`;
    const l = on.offsetLeft - 36, r = on.offsetLeft + on.offsetWidth + 36; if (l < bar.scrollLeft || r > bar.scrollLeft + bar.clientWidth) bar.scrollTo({ left: Math.max(0, l), behavior: smooth ? 'smooth' : 'auto' }); edge();
  };
  const show = (id, fromHash) => {
    if (!names.some(n => n[0] === id)) id = names[0][0];
    body.dispatchEvent(new Event('tableave')); cur = id; const fresh = document.createElement('div'); fresh.className = 'tabbody'; fresh.id = 'tb'; fresh.setAttribute('role', 'tabpanel'); fresh.setAttribute('aria-labelledby', 'tab-' + id); body.replaceWith(fresh); body = fresh;   // new node per tab = no stale handlers
    $$('[data-tb]', bar).forEach(b => { const on = b.dataset.tb === id; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
    place(!!fromHash === false);
    try { init(id, body); } catch (e) { console.error('tab failed', id, e); body.innerHTML = `<p class="mute">⚠ This tab hit a bug: ${h(e.message)}</p>`; }
    if (opts.hash && !fromHash) { try { history.replaceState(null, '', '#' + id); } catch (e) {} }
    revealAll(body);
  };
  root.addEventListener('click', e => {
    const a = e.target.closest('[data-ts]'); if (a) { bar.scrollBy({ left: +a.dataset.ts * bar.clientWidth * .7, behavior: 'smooth' }); return; }
    const b = e.target.closest('[data-tb]'); if (b && b.dataset.tb !== cur) { App.SFX && App.SFX.play('whoosh'); show(b.dataset.tb); }
  });
  bar.addEventListener('keydown', e => {   // WAI-ARIA tabs: ←/→ move, Home/End jump
    const ids = names.map(n => n[0]), i = ids.indexOf(cur); let j = -1;
    if (e.key === 'ArrowRight') j = (i + 1) % ids.length; else if (e.key === 'ArrowLeft') j = (i - 1 + ids.length) % ids.length; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = ids.length - 1;
    if (j < 0) return; e.preventDefault(); App.SFX && App.SFX.play('tick'); show(ids[j]); const nb = $(`[data-tb="${ids[j]}"]`, bar); nb && nb.focus({ preventScroll: true });
  });
  bar.addEventListener('scroll', edge, { passive: true });
  bar.addEventListener('wheel', e => { if (bar.scrollWidth <= bar.clientWidth || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return; const max = bar.scrollWidth - bar.clientWidth; if ((e.deltaY < 0 && bar.scrollLeft <= 0) || (e.deltaY > 0 && bar.scrollLeft >= max - 1)) return; bar.scrollLeft += e.deltaY; e.preventDefault(); }, { passive: false });   // only hijack the wheel while the strip can still scroll
  const rz = () => place(false); addEventListener('resize', rz); onLeave(() => removeEventListener('resize', rz));
  if (opts.hash) { const hc = () => { const id = location.hash.slice(1); if (id && id !== cur && names.some(n => n[0] === id)) show(id, true); }; addEventListener('hashchange', hc); onLeave(() => removeEventListener('hashchange', hc)); }
  const hid = location.hash.slice(1);
  show(opts.hash && hid && names.some(n => n[0] === hid) ? hid : (opts.start || names[0][0]), true);
  try { document.fonts.ready.then(() => place(false)); } catch (e) {} setTimeout(() => place(false), 120);
  return { show, get cur() { return cur; } };
}
const panel = (t, b, cls = '') => `<div class="panel ${cls}"><div class="pt">${t}</div><div class="pb">${b}</div></div>`;

/* ---------------- reveal-on-scroll ---------------- */
let io = null;
function revealAll(root) {
  if (settings.anim === 'off' || !('IntersectionObserver' in window)) return;
  if (!io) io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -4% 0px', threshold: 0.04 });
  $$('.card,.panel,.tile,.logitem,.it,.shelf,.stat>div', root).forEach((el, i) => { if (el.classList.contains('rv')) return; el.classList.add('rv'); el.style.setProperty('--d', Math.min(i, 12) * 45 + 'ms'); io.observe(el); });
}

/* ---------------- navigation (soft page swaps, latest click wins) ---------------- */
const NAV = window.NAV || [];
const icon = (n, cls = 'ic') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const pageInit = {};
const fileOf = () => location.pathname.split('/').pop() || 'index.html';
let navTok = 0, curPath = location.pathname, matrixOff = () => {};
const TRANS = ['t-slide', 't-zoom', 't-flip', 't-fade', 't-drop'];
/* sliding pill under the active main tab (transform-only animation, so it's cheap) */
function moveInd() {
  const nav = $('.tabs'); if (!nav) return; const ind = $('.ind', nav), on = $('.tab.on', nav); if (!ind) return;
  if (!on) { ind.style.opacity = 0; return; } ind.style.opacity = 1; ind.style.width = on.offsetWidth + 'px'; ind.style.transform = `translateX(${on.offsetLeft}px)`;
  const l = on.offsetLeft, r = l + on.offsetWidth; if (l < nav.scrollLeft || r > nav.scrollLeft + nav.clientWidth) nav.scrollTo({ left: Math.max(0, l - 40), behavior: 'smooth' });
}
let indT = 0; addEventListener('resize', () => { clearTimeout(indT); indT = setTimeout(moveInd, 120); });
addEventListener('load', () => { moveInd(); try { document.fonts.ready.then(moveInd); } catch (e) {} });
function updateChrome() {
  const b = document.body, cur = fileOf(), title = b.dataset.title || 'Home';
  $$('.tab[data-f]').forEach(t => t.classList.toggle('on', t.dataset.f === cur)); moveInd();
  const sel = $('#jump'); if (sel) sel.value = NAV.some(n => n[0] === cur) ? cur : '';
  const tt = $('#ttl'); if (tt) typeInto(tt, `${S.name}.exe — ${title} ${pick(['(´▽`)♪', '(=^･ω･^=)', '(•̀ᴗ•́)و', 'ヽ(•‿•)ノ', 'ʕ•ᴥ•ʔ', '☘'])}`);
  const sc = $('#scene'); if (sc) sc.textContent = 'Scene ' + ((NAV.findIndex(n => n[0] === cur) + 1) || 1);
}
async function typeInto(el, text) { const id = (el._ty = (el._ty || 0) + 1); el.textContent = ''; for (const ch of text) { if (el._ty !== id) return; el.textContent += ch; await sleep(12); } }
function initPage() {
  const v = $('#view'), name = document.body.dataset.page;
  App.Mascot && App.Mascot.bind(v);
  const fn = pageInit[name];
  if (fn) { try { fn(v); } catch (e) { console.error('page init failed', name, e); v.insertAdjacentHTML('beforeend', `<div class="panel"><div class="pb">⚠ This page hit a bug: ${h(e.message)}. Try reloading.</div></div>`); } }
  $$('.bar i[data-w]', v).forEach(i => setTimeout(() => i.style.width = i.dataset.w + '%', 80));
  revealAll(v);
}
async function go(url, push = true) {
  const u = new URL(url, location.href);
  if (location.protocol === 'file:' || u.origin !== location.origin) { location.href = u.href; return; }
  const tok = ++navTok, view = $('#view');
  view.className = 'stage pgout'; App.SFX && App.SFX.play('whoosh');
  try {
    const [r] = await Promise.all([fetch(u.href), sleep(150)]); if (tok !== navTok) return;
    if (!r.ok) throw new Error('http ' + r.status);
    const doc = new DOMParser().parseFromString(await r.text(), 'text/html'), nv = doc.querySelector('#view'); if (!nv || tok !== navTok) throw new Error('no view');
    runLeave(); matrixOff();
    view.className = 'stage pgin ' + (settings.anim === 'off' ? '' : pick(TRANS)); view.innerHTML = nv.innerHTML;
    document.title = doc.title; document.body.dataset.page = doc.body.dataset.page; document.body.dataset.title = doc.body.dataset.title;
    if (push) history.pushState({}, '', u.href); curPath = u.pathname;
    const dr = $('#drawer'); dr && dr.remove();
    if (u.hash) { const t = $(u.hash); t ? t.scrollIntoView() : scrollTo(0, 0); } else scrollTo(0, 0);
    updateChrome(); initPage();
  } catch (e) { if (tok === navTok) location.href = u.href; }
}
document.addEventListener('click', e => {
  const a = e.target.closest('a'); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const href = a.getAttribute('href'); if (!href || href[0] === '#') return;
  if (a.target || a.hasAttribute('download') || a.dataset.nospa != null || /^(mailto|tel|javascript):/.test(href)) return;
  const u = new URL(a.href, location.href); if (u.origin !== location.origin) return;
  if (/\.[a-z0-9]+$/i.test(u.pathname) && !/\.html?$/i.test(u.pathname)) return;
  if (u.pathname === location.pathname) { if (u.hash) return; e.preventDefault(); return; }
  e.preventDefault(); go(u.href);
});
addEventListener('popstate', () => { if (location.pathname !== curPath) go(location.href, false); });
function surprise() { const c = NAV.filter(n => n[0] !== fileOf() && !/settings|status/.test(n[0])); const n = pick(c); toast(`✨ Surprise! ${n[2]} ${n[1]}`); go(n[0]); }

/* ---------------- drawer + quick actions ---------------- */
function drawer() {
  if ($('#drawer')) return;
  const groups = [['Explore', ['index', 'about', 'stories', 'works', 'gallery', 'videos']], ['Play', ['games', 'music', 'lab', 'lucky', 'catmaker']], ['Make', ['editor', 'hub', 'wall', 'terminal']], ['Elsewhere', ['portal', 'github', 'links']], ['Site', ['log', 'guide', 'status', 'settings']]];
  const by = Object.fromEntries(NAV.map(n => [n[0].replace('.html', ''), n]));
  const d = document.createElement('div'); d.id = 'drawer'; d.className = 'drawer';
  d.innerHTML = `<nav aria-label="All pages"><div class="row" style="justify-content:space-between"><b class="mono">/ALL_PAGES</b><button class="btn sm" data-x aria-label="close menu">✕</button></div>${groups.map(([g, l]) => `<div class="dg">${g}</div>${l.filter(x => by[x]).map(x => `<a href="${by[x][0]}" class="${by[x][0] === fileOf() ? 'on' : ''}"><span>${by[x][2]}</span>${h(by[x][1])}</a>`).join('')}`).join('')}<a href="#" data-act="install" class="hide" id="dInstall"><span>📲</span>Install app</a></nav>`;
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-x]')) d.remove(); else if (e.target.closest('a[href]:not([href="#"])')) setTimeout(() => d.remove(), 30); });
  document.body.appendChild(d); App.SFX && App.SFX.play('open'); PWA.refresh();
}
function palette() {
  const A = App, acts = [];
  NAV.forEach(n => acts.push({ l: `${n[2]} Go to ${n[1]}`, f: () => go(n[0]) }));
  S.stories.forEach(x => acts.push({ l: '📖 Story: ' + x.title, f: () => go('stories.html#' + x.id) }));
  S.works.forEach(x => acts.push({ l: '🔧 Project: ' + x.title, f: () => go('works.html#' + x.id) }));
  (A.TRACKS || []).forEach((t, i) => acts.push({ l: '🎵 Play: ' + t.name, f: () => A.Lofi.playTrack(i) }));
  Object.entries(THEMES).forEach(([k, n]) => acts.push({ l: '🎨 Theme: ' + n, f: () => setTheme(k) }));
  ['blur', 'grid', 'dots', 'aurora', 'stars', 'rain', 'sakura', 'clover', 'bubbles', 'fireflies', 'snow', 'matrix', 'synth', 'waves', 'plain'].forEach(k => acts.push({ l: '🌌 Wallpaper: ' + k, f: () => setSetting('bg', k) }));
  acts.push({ l: '🎲 Chaos mode', f: chaos }, { l: '🎉 Party mode', f: party }, { l: '✨ Surprise me (random page)', f: surprise }, { l: '🍀 Clover rain', f: () => A.FX && A.FX.cloverRain() },
    { l: '🎵 Toggle music', f: () => A.Lofi.toggle() }, { l: '📻 Show / hide floating radio', f: () => A.Radio.toggle() }, { l: '✏️ Doodle on this page', f: () => A.Doodle && A.Doodle.toggle() },
    { l: '🖥 Toggle CRT', f: () => setSetting('crt', !settings.crt) }, { l: '🔊 Toggle sound effects', f: () => { setSetting('sfx', !settings.sfx); toast('SFX ' + (settings.sfx ? 'on' : 'off')); } }, { l: '📲 Install app', f: () => PWA.install() });
  const m = modal('Quick actions  (Ctrl/⌘ + K)', `<input type="search" id="pq" placeholder="type to filter… (pages, songs, themes, wallpapers)" autocomplete="off" aria-label="filter"><div id="pl" style="margin-top:8px;max-height:55vh;overflow:auto"></div>`);
  const pq = $('#pq', m.el), pl = $('#pl', m.el); let sel = 0, cur = acts;
  const draw = () => { pl.innerHTML = cur.slice(0, 60).map((a, i) => `<button class="btn pl ${i === sel ? 'on' : ''}" style="width:100%;justify-content:flex-start;margin:3px 0" data-i="${i}">${h(a.l)}</button>`).join('') || '<i class="mute">nothing found</i>'; const s = $('.pl.on', pl); s && s.scrollIntoView({ block: 'nearest' }); };
  pq.addEventListener('input', () => { const q = pq.value.toLowerCase().trim(); cur = acts.filter(a => a.l.toLowerCase().includes(q)); sel = 0; draw(); });
  pq.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { sel = Math.min(cur.length - 1, sel + 1); draw(); e.preventDefault(); } else if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); draw(); e.preventDefault(); } else if (e.key === 'Enter' && cur[sel]) { const f = cur[sel].f; m.close(); f(); } });
  pl.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { const f = cur[+b.dataset.i].f; m.close(); f(); } });
  draw(); pq.focus();
}
addEventListener('keydown', e => {
  const ae = document.activeElement || {}, typing = /INPUT|TEXTAREA|SELECT/.test(ae.tagName || '') || ae.isContentEditable;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); palette(); }
  else if (e.key === '/' && !typing && !e.ctrlKey) { e.preventDefault(); palette(); }
  else if (e.altKey && e.key.toLowerCase() === 'm') { e.preventDefault(); App.Lofi && App.Lofi.toggle(); }
  else if (e.altKey && e.key.toLowerCase() === 'd') { e.preventDefault(); App.Doodle && App.Doodle.toggle(); }
  else if (e.altKey && e.key.toLowerCase() === 'r') { e.preventDefault(); surprise(); }
});

/* ---------------- chaos / party / secret words ---------------- */
/* Chaos is now a *budgeted* show: at most one heavy visual, one particle effect and one light effect at a time,
   everything is time-limited and cleaned up, and it can't be re-triggered while it is still running. */
let chaosBusy = false, rbT = 0;
function stopRainbow() { clearTimeout(rbT); document.body.classList.remove('rainbow'); }
/* rainbow = animated gradient bars on small areas (title bar, dock, tabs). It deliberately does NOT hue-rotate the page or
   cycle the theme variables: both force a full-page repaint every frame, which is what made the old version so laggy. */
function rainbow(ms = 6000) { clearTimeout(rbT); document.body.classList.add('rainbow'); rbT = setTimeout(stopRainbow, ms); }
const timed = (cls, ms) => { const b = document.body; b.classList.add(cls); setTimeout(() => b.classList.remove(cls), ms); };
function chaos() {
  const A = App, b = document.body; if (chaosBusy) { toast('Chaos is still recharging ⚡'); return; } chaosBusy = true; setTimeout(() => { chaosBusy = false; }, 5200);
  A.SFX.play('meow'); timed('shake', 600);
  const heavy = [() => timed('chaos', 4500), () => rainbow(5000), () => timed('wobble', 4500)];
  const fx = [() => A.FX.cloverRain(40), () => A.FX.burst(innerWidth / 2, innerHeight / 2, 110), () => A.FX.stickerStorm && A.FX.stickerStorm()];
  const light = [() => timed('spin', 1600), () => timed('glitch', 2000)];
  [pick(heavy), pick(fx), pick(light)].forEach((f, i) => setTimeout(f, i * 250));
  A.SFX.play('chaos'); setTimeout(() => toast('Chaos contained. Probably. ' + pick(S.kaomoji)), 1800);
}
function party() { rainbow(8000); App.FX.burst(innerWidth / 2, innerHeight / 3, 120); App.FX.cloverRain(40); App.SFX.play('win'); App.SFX.play('purr'); toast('🎉 PARTY MODE (8 seconds of glory)'); }
(function secrets() {
  let buf = '', kon = 0; const seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  addEventListener('keydown', e => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; kon = k === seq[kon] ? kon + 1 : (k === seq[0] ? 1 : 0); if (kon === seq.length) { kon = 0; party(); }
    if (/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '')) return;
    if (e.key.length === 1) { buf = (buf + e.key.toLowerCase()).slice(-12); if (buf.endsWith('clover')) { App.FX.cloverRain(); App.SFX.play('clover'); toast('🍀 lucky!'); buf = ''; } else if (buf.endsWith('meow')) { App.SFX.play('meow'); buf = ''; } else if (buf.endsWith('mochi')) { buf = ''; go('terminal.html#mochi'); } else if (buf.endsWith('party')) { party(); buf = ''; } }
  });
})();

/* ---------------- PWA ---------------- */
const PWA = {
  ev: null,
  refresh() { const ok = !!this.ev; $$('#dInstall,[data-install]').forEach(b => b.classList.toggle('hide', !ok)); },
  async install() {
    if (this.ev) { this.ev.prompt(); const r = await this.ev.userChoice; this.ev = null; this.refresh(); if (r.outcome === 'accepted') { toast('Installed! 🎉'); App.FX.burst(); } return; }
    if (matchMedia('(display-mode: standalone)').matches) { toast('Already running as an app ✔'); return; }
    modal('Install as an app', `<p>Your browser didn't offer the install popup (yet). Do it manually:</p><ul><li><b>Chrome / Edge (desktop &amp; Android):</b> menu ⋮ → <i>Install app</i> / <i>Add to Home screen</i>.</li><li><b>iPhone / iPad (Safari):</b> Share → <i>Add to Home Screen</i>.</li><li><b>Firefox Android:</b> menu → <i>Install</i>.</li></ul><p class="mute">Installing needs https (GitHub Pages has it) — it won't work from a double-clicked file.</p>`);
  }
};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); PWA.ev = e; PWA.refresh(); toast('📲 This site can be installed as an app!'); });
addEventListener('appinstalled', () => { PWA.ev = null; PWA.refresh(); });
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

/* ---------------- loader + boot ---------------- */
const TIPS = ['Press Ctrl+K for quick actions.', 'Click the cat. Then click it again.', 'Type “clover” anywhere. Go on.', 'The radio keeps playing while you browse.', 'Try the Konami code ↑↑↓↓←→←→BA.', 'Drag the floating radio anywhere.', 'Mochi in the Terminal can answer how-to questions.', 'Every wallpaper lives in Settings.', 'Press ✏ to doodle on any page.', 'The cat on the bottom edge is draggable.'];
async function boot() {
  const mode = settings.boot, first = !sessionStorage.getItem('oreo.booted');
  try { sessionStorage.setItem('oreo.booted', 1); } catch (e) {}
  if (mode === 'off' || reduced) return;
  const full = mode === 'full' && first;
  const b = document.createElement('div'); b.id = 'boot'; b.setAttribute('aria-label', 'loading'); document.body.appendChild(b); document.body.classList.add('booting');
  let done = false; const fin = () => { if (done) return; done = true; document.body.classList.remove('booting'); b.classList.add('out'); setTimeout(() => b.remove(), 600); App.SFX && App.SFX.play('open'); };
  b.addEventListener('click', fin); b.addEventListener('pointerdown', fin); addEventListener('keydown', fin, { once: true }); setTimeout(fin, full ? 7500 : 2600);
  const visits = (store.get('visits', 0) || 0) + (first ? 1 : 0); if (first) store.set('visits', visits);
  if (full) {
    b.innerHTML = '<pre class="bios"></pre><div class="skip">[click / press any key to skip]</div>'; const pre = $('pre', b);
    const L = [`MYBAD-OS BIOS v${S.version}  (c) ${new Date().getFullYear()} ${S.name}`, 'CPU: ESP32-LX6 @ 240MHz .......... OK', 'RAM: 520KB SRAM ................... OK', 'CAT.SYS: purr driver .............. LOADED', 'LOFI.DLL: vinyl crackle ........... LOADED', 'CLOVER.EXE: luck module ........... 4 LEAVES', `VISITOR #${String(visits).padStart(4, '0')} detected. hi ${pick(S.kaomoji)}`, 'Mounting /dev/hobby ............... OK', ''];
    for (const line of L) { if (done) return; pre.textContent += line + '\n'; App.SFX && App.SFX.tone(ri(600, 1200), 0.02, 'square', 0.04); await sleep(line ? 120 : 50); }
    if (done) return;
  }
  b.innerHTML = `<div class="ld"><div class="ldc">${App.Art ? App.Art.clover(4) : '🍀'}</div><div class="ldt">${h(S.name)}<span>.exe</span></div><div class="ldb"><i id="ldi"></i><span class="ldcat" id="ldcat">${App.Cat ? App.Cat.sprite('walk', null, 46) : '🐈'}</span></div><div class="ldp mono"><b id="ldn">0</b>% — <span id="ldm">warming up the lofi…</span></div><div class="ldtip">💡 ${h(pick(TIPS))}</div></div><div class="skip">[click to skip]</div>`;
  const msgs = ['warming up the lofi…', 'feeding the cat…', 'polishing the clovers…', 'untangling wires…', 'sharpening pixels…', 'almost there…']; let p = 0, mi = 0;
  const bar = $('#ldi', b), n = $('#ldn', b), cat = $('#ldcat', b), msg = $('#ldm', b);
  while (p < 100 && !done) { p = Math.min(100, p + rand(4, 13)); bar.style.width = p + '%'; cat.style.left = p + '%'; n.textContent = Math.floor(p); if (Math.floor(p / 18) > mi) { mi = Math.floor(p / 18); msg.textContent = msgs[Math.min(mi, msgs.length - 1)]; } await sleep(70); }
  await sleep(150); fin();
}

/* ---------------- shell wiring ---------------- */
const luckOfDay = () => { const d = new Date(); let s = d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate(); s = (s * 2654435761) >>> 0; return 35 + (s % 66); };
function wireShell() {
  const wb = $('.wbtns');
  if (wb) wb.addEventListener('click', e => { const i = $$('button', wb).indexOf(e.target.closest('button')); if (i === 0) { $('.layout').classList.toggle('hide'); App.SFX.play('click'); } else if (i === 1) { $('.os').classList.toggle('wide'); App.FX && App.FX.size(); } else if (i === 2) { App.SFX.play('err'); document.body.classList.add('shake'); setTimeout(() => document.body.classList.remove('shake'), 500); toast('Nice try. This window cannot be closed. 😼'); } });
  const jp = $('#jump'); if (jp) jp.addEventListener('change', e => e.target.value && go(e.target.value));
  const sb = $('#siteBtn'); if (sb) sb.href = S.github.site; const gb = $('#ghBtn'); if (gb) gb.href = 'https://github.com/' + S.github.user; $$('.ghl').forEach(a => a.href = 'https://github.com/' + S.github.user);
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-act]'); if (!a) return; const k = a.dataset.act, A = App;
    if (k === 'menu') drawer(); else if (k === 'chaos') chaos(); else if (k === 'palette') palette(); else if (k === 'surprise') surprise();
    else if (k === 'install') { e.preventDefault(); PWA.install(); } else if (k === 'doodle') { e.preventDefault(); A.Doodle && A.Doodle.toggle(); }
    else if (k === 'sfx') { setSetting('sfx', !settings.sfx); $$('[data-act=sfx]').forEach(x => x.innerHTML = icon(settings.sfx ? 'volume-2' : 'volume-x')); A.SFX.play('pop'); }
    else if (k === 'sidemenu') $('.side.l').classList.toggle('open');
    else if (k === 'play') A.Lofi.toggle(); else if (k === 'next') A.Lofi.next(); else if (k === 'prev') A.Lofi.prev(); else if (k === 'radio') A.Radio.toggle();
    else if (k === 'top') scrollTo({ top: 0, behavior: 'smooth' });
  });
  const upd = () => { const L = App.Lofi; if (!L) return; $$('[data-act=play]').forEach(p => { p.innerHTML = icon(L.playing ? 'pause' : 'play'); p.setAttribute('aria-label', L.playing ? 'pause music' : 'play music'); }); const np = $('#dNp'); if (np) np.textContent = (L.playing ? '♪ ' : '♪ paused: ') + L.track.name; const rn = $('#rnp'); if (rn) rn.textContent = L.playing ? L.track.name : 'press ▶ below'; };
  App.onMusic = upd; upd();
  $$('[data-act=sfx]').forEach(x => x.innerHTML = icon(settings.sfx ? 'volume-2' : 'volume-x'));
  const clk = () => { const d = new Date(); const c = $('#dClock'); if (c) c.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); const w = $('#wClock'); if (w) { w.textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); $('#wDate').textContent = d.toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' }); } }; clk(); setInterval(clk, 1000);
  const lk = $('#wLuck'); if (lk) { const L = luckOfDay(); lk.innerHTML = `<div class="meter"><i style="width:${L}%"></i></div><span class="mono">${L}% lucky today ${L > 85 ? '🍀🍀🍀' : L > 65 ? '🍀🍀' : '🍀'}</span>`; }
  const rl = $('.ruler'); if (rl) { for (let i = 1; i < 12; i++) { const s = document.createElement('span'); s.textContent = i * 5; s.style.left = (i * 8.3) + '%'; rl.appendChild(s); } }
  const ph = $('.ruler i'), sp = $('#sprog'), tt = $('#totop');
  const sc = () => { const m = document.documentElement.scrollHeight - innerHeight, f = m > 0 ? scrollY / m : 0; if (ph) ph.style.left = f * 100 + '%'; if (sp) sp.style.transform = `scaleX(${f})`; if (tt) tt.classList.toggle('show', scrollY > 500); };
  addEventListener('scroll', sc, { passive: true }); sc();
  const st = $('#zoom'); if (st) st.textContent = Math.round(settings.font * 100) + '%';
}

Object.assign((window.App = window.App || {}), { S, $, $$, h, sleep, rand, ri, pick, clamp, alive, isNew, reduced, store, settings, saveSettings, set: setSetting, setSetting, setTheme, THEMES, hooks, onApply: f => hooks.push(f), toast, modal, download, copy, tabs, panel, revealAll, go, onLeave, pageInit, PWA, icon, moveInd, drawer, palette, chaos, party, rainbow, stopRainbow, surprise, applySettings, luckOfDay, NAV, fileOf, setMatrixOff: f => { matrixOff = f; } });

document.addEventListener('DOMContentLoaded', () => {
  try { applySettings(); } catch (e) { console.error(e); }
  try { wireShell(); } catch (e) { console.error(e); }
  updateChrome(); initPage(); boot();
  console.log('%cMYBAD OS', 'font:700 20px monospace;background:#000;color:#6dff95;padding:4px 10px', 'try typing "clover" anywhere.');
});
})();
