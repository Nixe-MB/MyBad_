/* ===========================================================================
   pages-a.js — Home (bento dashboard), About, Stories, Projects, Gallery, Videos, GitHub, Links, Dev Log
   =========================================================================== */
(function () {
'use strict';
const { S, $, $$, h, rand, ri, pick, clamp, store, toast, modal, SFX, Lofi, FX, Art, Cat, Mascot, onLeave, download, copy, settings, tabs, panel, alive, isNew, sleep, TRACKS } = App;
const P = App.pageInit, app = v => $('[data-app]', v);
const fmt = d => { try { return new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }); } catch (e) { return d || ''; } };
const newBadge = d => isNew(d) ? '<span class="newb">NEW</span>' : '';
const art = (item, th) => item.src ? `<img src="${h(th && item.thumb ? item.thumb : item.src)}" alt="${h(item.t)}" loading="lazy" decoding="async">` : Art.gen(item.gen || 1);
const noSignal = () => { const cols = ['#fff', '#ff0', '#0ff', '#0f0', '#f0f', '#f00', '#00f']; return `<svg viewBox="0 0 160 90" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="no signal">${cols.map((c, i) => `<rect x="${i * 160 / 7}" width="${160 / 7 + .5}" height="60" fill="${c}"/>`).join('')}<rect y="60" width="160" height="30" fill="#111"/><text x="80" y="80" font-size="9" text-anchor="middle" fill="#fff" font-family="monospace">NO SIGNAL · add a video</text></svg>`; };

/* ---------- shared: Hobby Hub data + random-cat helper (used by several pages) ---------- */
const Hub = {
  get() {
    const d = store.get('hub', {}), D = S.hub || {};
    return {
      hobbies: d.hobbies || (D.hobbies || []).map(x => Object.assign({}, x)),
      habits: d.habits || (D.habits || []).map(n => ({ n, days: {} })),
      goals: d.goals || (D.goals || []).map(t => ({ t, done: false })),
      shelves: d.shelves || JSON.parse(JSON.stringify(D.shelves || { games: [], anime: [], books: [], music: [] })),
      moods: d.moods || {}, xpLog: d.xpLog || []
    };
  },
  save(x) { store.set('hub', x); },
  today() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
};
App.Hub = Hub;
const Cats = {
  async src(kind = 'cat') {
    if (kind === 'cat') return `https://cataas.com/cat?width=720&height=520&t=${Date.now()}`;
    if (kind === 'cat2') { const r = await fetch('https://api.thecatapi.com/v1/images/search'); return (await r.json())[0].url; }
    if (kind === 'dog') { const r = await fetch('https://dog.ceo/api/breeds/image/random'); return (await r.json()).message; }
    if (kind === 'fox') { const r = await fetch('https://randomfox.ca/floof/'); return (await r.json()).image; }
    throw new Error('unknown');
  },
  /* put a random picture into `box`; falls back to a drawn cat if the network is offline */
  async show(box, kind = 'cat', done) {
    box.classList.add('loading'); box.innerHTML = '<div class="skel"></div>';
    const fallback = () => { const p = Object.assign({}, Cat.defaults, { fur: pick(Object.values(Cat.FURS))[0], eye: pick(['#e9f26b', '#7bdcff', '#ffcf5c', '#9be37a']), expr: pick(['happy', 'hearts', 'smug', 'sleepy', 'wink']), accs: pick(['none', 'bow', 'glasses', 'clover', 'headphones', 'crown', 'flower']), pat: pick(['tux', 'solid', 'tabby', 'calico', 'siamese']), bg: pick(['#bfe3ff', '#ffd9e6', '#d6f5d6', '#fff0b8']) }); p.acc = p.fur === '#16161a' ? '#fff' : Cat.FURS.tux[1]; box.classList.remove('loading'); box.innerHTML = `<div class="drawn">${Cat.face(p, { label: 'a drawn cat (offline)' })}<small>offline — here is a hand-drawn one instead 🐱</small></div>`; done && done(false); };
    const tryKind = async k => { const u = await Cats.src(k); await new Promise((res, rej) => { const im = new Image(); im.onload = () => { box.classList.remove('loading'); box.innerHTML = ''; im.alt = 'a random ' + (k.startsWith('cat') ? 'cat' : k); im.className = 'catpic'; box.appendChild(im); res(); }; im.onerror = rej; im.src = u; setTimeout(() => rej(new Error('timeout')), 9000); }); };
    try { await tryKind(kind); done && done(true); } catch (e) { if (kind === 'cat') { try { await tryKind('cat2'); done && done(true); return; } catch (e2) {} } fallback(); }
  }
};
App.Cats = Cats;

/* ================================================================= HOME */
const PAGEDESC = { about: ['🙋', 'About', 'who/what/why'], stories: ['📖', 'Stories', 'read & listen'], works: ['🔧', 'Projects', 'things I build'], gallery: ['🖼️', 'Gallery', 'pictures & art'], videos: ['🎬', 'Videos', 'clips & demos'], hub: ['🧩', 'Hobby Hub', 'levels, habits, shelves'], games: ['🎮', 'Arcade', '14 mini-games'], music: ['🎵', 'Lofi Radio', '12 tracks + ambience'], lab: ['🧪', 'Chaos Lab', 'wheel, dice, toys…'], lucky: ['🍀', 'Lucky Corner', 'fortune & clovers'], catmaker: ['🐱', 'Cat Maker', 'design a cat'], editor: ['✏️', 'Studio', 'notes, pixels, code'], wall: ['📌', 'Sticky Wall', 'notes & stickers'], terminal: ['⌨️', 'Terminal', 'ask Mochi'], portal: ['🌐', 'Other Sites', 'browser + cat cam'], links: ['🔗', 'Links', '88×31 buttons'] };
P.home = v => {
  const a = app(v), visits = store.get('visits', 1), hubd = Hub.get(), st = S.stories[0], L = App.luckOfDay(), top = hubd.hobbies.slice().sort((x, y) => (y.lvl * 100 + y.xp) - (x.lvl * 100 + x.xp)).slice(0, 4);
  const streak = (() => { const k = store.get('streak', { last: '', n: 0 }), t = Hub.today(), y = new Date(Date.now() - 864e5), ys = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0'); if (k.last !== t) { k.n = k.last === ys ? k.n + 1 : 1; k.last = t; store.set('streak', k); } return k.n; })();
  const dated = [...S.stories.map(s => ({ d: s.date, t: '📖 ' + s.title, u: 'stories.html#' + s.id })), ...S.works.filter(w => w.date).map(w => ({ d: w.date, t: '🔧 ' + w.title, u: 'works.html#' + w.id })), ...S.gallery.filter(g => g.date).map(g => ({ d: g.date, t: '🖼 ' + g.t, u: 'gallery.html' })), ...S.videos.filter(x => x.date).map(x => ({ d: x.date, t: '🎬 ' + x.t, u: 'videos.html' })), ...(S.devlog || []).map(x => ({ d: x.d, t: '📝 ' + x.t, u: 'log.html' }))].sort((x, y) => (y.d || '').localeCompare(x.d || '')).slice(0, 6);
  const games = ['snake', 'breakout', 'flappy', '2048', 'minesweeper', 'tetris', 'simon', 'memo', 'whack', 'pong', 'type', 'ttt', 'ping', 'cat'];
  a.innerHTML = `<div class="bento">
  <section class="tile hero c8"><div class="stk" aria-hidden="true">${['clover', 'star', 'paw', 'heart'].map((n, i) => `<i style="--i:${i}">${Art.sticker(n)}</i>`).join('')}</div><h1><span class="glitch" data-t="Hi, I'm ${h(S.name)}">Hi, I'm ${h(S.name)}</span></h1><p class="mono caret" id="tw"></p><p>${h(S.bio)}</p>
    <div class="btns"><a class="btn pri" href="stories.html">📖 Read stories</a><a class="btn" href="games.html">🎮 Play games</a><a class="btn" href="hub.html">🧩 Hobby Hub</a><button class="btn" data-act="surprise">✨ Surprise me</button><button class="btn" data-act="chaos">🎲 Do not press</button></div></section>
  <section class="tile mascot-t c4 r2"><div class="bubble" id="bubble">click the cat ${pick(S.kaomoji)}</div><div class="mwrap">${Mascot.svg()}</div><div class="btns c"><button class="btn sm" id="hpat">✋ pat</button><button class="btn sm" id="hfeed">🐟 feed</button><a class="btn sm" href="catmaker.html">🎨 dress up</a></div><div class="mono mute c" id="hpet"></div></section>
  <section class="tile stackt c4 r2"><div class="clk"><div class="big mono" id="hClock">--:--</div><div class="mute" id="hDate"></div><div class="meter"><i style="width:${L}%"></i></div><div class="mono">${L}% lucky today ${L > 85 ? '🍀🍀🍀' : L > 65 ? '🍀🍀' : '🍀'} · 🔥 ${streak}-day visit streak</div></div><hr><div class="rad"><div class="mono mute">now playing</div><b id="hTrack" class="trk"></b><canvas id="hViz" width="260" height="46" data-bars="26" aria-hidden="true"></canvas><div class="btns c"><button class="btn sm" data-act="prev" aria-label="previous">⏮</button><button class="btn sm pri" data-act="play" aria-label="play">▶</button><button class="btn sm" data-act="next" aria-label="next">⏭</button><button class="btn sm" data-act="radio" aria-label="radio window">📻</button></div></div></section>
  <section class="tile launch c12"><h2>Jump in</h2><div class="lgrid">${Object.entries(PAGEDESC).map(([k, [i, n, d]]) => `<a class="lt" href="${k}.html"><span class="li">${i}</span><b>${h(n)}</b><small>${h(d)}</small></a>`).join('')}</div></section>
  <section class="tile story c6">${st ? `<div class="stc">${st.cover ? `<img src="${h(st.cover)}" alt="" loading="lazy">` : Art.gen(5)}</div><div class="stb"><span class="tag">featured story</span><h3>${h(st.title)}</h3><p class="mute">“${h(st.quote || st.blurb)}”</p><a class="btn pri sm" href="stories.html#${h(st.id)}">Read it →</a> <a class="btn sm" href="stories.html">all stories</a></div>` : '<p>No stories yet.</p>'}</section>
  <section class="tile newt c6"><h3>🆕 Fresh from the oven</h3><ul class="nl">${dated.map(x => `<li><a href="${x.u}">${h(x.t)}</a> <span class="mono mute">${h(x.d || '')}</span> ${newBadge(x.d)}</li>`).join('') || '<li class="mute">nothing yet</li>'}</ul><a class="btn sm" href="log.html">full dev log →</a></section>
  <section class="tile cat c4"><h3>🐱 Random cat</h3><div class="cbox" id="hcat"></div><button class="btn sm pri" id="hcatb">another cat</button></section>
  <section class="tile fort c4"><h3>🥠 Fortune cookie</h3><button class="cookie" id="hcookie" aria-label="crack the cookie">🥠</button><p class="mono c" id="hfort">tap the cookie</p></section>
  <section class="tile qp c4"><h3>🎲 Quick play</h3><div id="hqp" class="qpl"></div><button class="btn sm" id="hqpb">reroll</button></section>
  <section class="tile hb c6"><h3>🧩 Top hobbies</h3>${top.map(x => `<div class="mono hrow"><span>${x.icon} ${h(x.name)}</span><span>Lv ${x.lvl}</span></div><div class="bar"><i data-w="${Math.min(100, x.xp)}"></i></div>`).join('')}<a class="btn sm" href="hub.html">open Hobby Hub →</a></section>
  <section class="tile qt c6"><h3>💭 Thought of the moment</h3><p class="big2" id="hq">${h(pick(S.quotes))}</p><p class="mono mute" id="hf">did you know? ${h(pick(S.facts))}</p><div class="btns"><button class="btn sm" id="hqn">new quote</button><button class="btn sm" id="hfn">new fact</button><button class="btn sm" id="hkm">kaomoji</button><span class="big2" id="hko"></span></div></section>
  <section class="tile stats c12"><div class="stat"><div><b data-count="${S.stories.length}">0</b>stories</div><div><b data-count="${S.works.length}">0</b>projects</div><div><b data-count="${S.gallery.length}">0</b>pictures</div><div><b data-count="${TRACKS.length}">0</b>lofi tracks</div><div><b data-count="14">0</b>games</div><div><b data-count="${visits}">0</b>your visits</div></div></section>
  <section class="tile c12 mq"><div class="marq"><div>${'★ welcome to my little corner of the internet ★ best viewed with lofi on ★ made with love, solder &amp; clovers ☘ '.repeat(3)}</div></div></section>
  </div>`;
  /* typed tagline */
  let i = 0, on = true; onLeave(() => on = false); const tw = $('#tw', a);
  (async () => { while (on && i <= S.tagline.length && alive(tw)) { tw.textContent = S.tagline.slice(0, i++); if (i % 3 === 0) SFX.play('type'); await sleep(38); } })();
  $$('[data-count]', a).forEach(el => { const n = +el.dataset.count; let c = 0; const iv = setInterval(() => { c += Math.max(1, Math.ceil(n / 20)); if (c >= n) { c = n; clearInterval(iv); } el.textContent = c; }, 40); onLeave(() => clearInterval(iv)); });
  /* live clock + pet line */
  const tick = () => { if (!alive(a)) return; const d = new Date(); $('#hClock', a).textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }); $('#hDate', a).textContent = d.toLocaleDateString([], { weekday: 'long', month: 'long', day: 'numeric' }); const s = App.Pet.stats(); $('#hpet', a).textContent = `${s.name}: fullness ${s.hunger}% · joy ${s.joy}% · ${s.pats} pats`; }; tick(); const iv = setInterval(tick, 1000); onLeave(() => clearInterval(iv));
  $('#hpat', a).onclick = () => { App.Pet.act('pat'); SFX.play('meow'); FX.burst(innerWidth / 2, 300, 16); tick(); }; $('#hfeed', a).onclick = () => { App.Pet.act('feed'); SFX.play('coin'); App.Pet.heart('🐟'); tick(); };
  const ht = $('#hTrack', a), upd = () => { if (!alive(ht)) { Lofi.off(upd); return; } ht.textContent = Lofi.track.icon + ' ' + Lofi.track.name; }; upd(); Lofi.on(upd); onLeave(() => Lofi.off(upd)); App.Viz.attach($('#hViz', a)); App.onMusic && App.onMusic();
  /* cat + cookie + quick play + quotes */
  const loadCat = () => Cats.show($('#hcat', a), 'cat'); loadCat(); $('#hcatb', a).onclick = () => { SFX.play('pop'); loadCat(); };
  const FORT = ['A small thing you build soon will make you smile.', 'Your lucky number today: ' + ri(1, 99) + '.', 'The cat knows. The cat always knows.', 'Good news arrives wearing pajamas.', 'You will find a clover where you least expect it.', 'Today is a great day to finish one tiny thing.', 'Someone is quietly proud of you.', 'A song you forgot will return at the perfect moment.', 'Your next idea is closer than you think.', 'Rest is productive. Nap accordingly.', 'Pixels you place today will become something big.'];
  $('#hcookie', a).onclick = e => { const b = e.currentTarget; b.classList.add('crack'); SFX.play('sparkle'); setTimeout(() => { b.classList.remove('crack'); $('#hfort', a).textContent = pick(FORT) + `  (lucky: ${ri(1, 49)} · ${ri(1, 49)} · ${ri(1, 49)})`; SFX.play('chime'); }, 450); };
  const qp = () => { $('#hqp', a).innerHTML = games.slice().sort(() => Math.random() - .5).slice(0, 3).map(g => `<a class="btn sm" href="games.html#${g}">▶ ${g}</a>`).join(''); }; qp(); $('#hqpb', a).onclick = () => { SFX.play('pop'); qp(); };
  $('#hqn', a).onclick = () => { $('#hq', a).textContent = pick(S.quotes); SFX.play('pop'); }; $('#hfn', a).onclick = () => { $('#hf', a).textContent = 'did you know? ' + pick(S.facts); SFX.play('pop'); }; $('#hkm', a).onclick = () => { $('#hko', a).textContent = pick(S.kaomoji); SFX.play('pop'); };
};

P.notfound = v => { app(v).innerHTML = `<div class="c"><div class="mwrap" style="max-width:240px;margin:auto">${Mascot.svg()}</div><p class="big">404</p><div class="btns" style="justify-content:center"><a class="btn pri" href="index.html">🏠 home</a><a class="btn" href="terminal.html#mochi">💬 ask Mochi</a></div></div>`; };

/* ================================================================= ABOUT */
P.about = v => {
  const hb = Hub.get(); app(v).innerHTML = `<div class="grid2"><div>${panel('Notes.txt', `<p>${h(S.bio)}</p><table class="kv">${Object.entries(S.info).map(([k, x]) => `<tr><td>${h(k)}</td><td>${h(x)}</td></tr>`).join('')}</table>`)}${panel('Uses.txt', `<div class="row">${S.uses.map(u => `<span class="chip">${h(u)}</span>`).join('')}</div>`)}</div>
  <div>${panel('Meet the cat', `<div class="mwrap" style="max-width:240px;margin:auto">${Mascot.svg()}</div><p class="c mono mute">(click it) · dress it up in the <a href="catmaker.html">Cat Maker</a></p>`)}${panel('Hobby levels', hb.hobbies.map(x => `<div class="mono hrow"><span>${x.icon} ${h(x.name)}</span><span>Lv ${x.lvl}</span></div><div class="bar"><i data-w="${Math.min(100, x.xp)}"></i></div>`).join('<br>'))}</div></div>
  ${panel('Timeline.log', `<div class="tl-list">${S.timeline.map(t => `<div><b class="mono">${h(t.y)}</b> — <b>${h(t.t)}</b><br><span class="mute">${h(t.d)}</span></div>`).join('')}</div>`)}`;
};

/* ================================================================ STORIES */
P.stories = v => {
  const a = app(v); onLeave(() => { try { speechSynthesis.cancel(); } catch (e) {} });
  const list = () => {
    a.innerHTML = `<p>Click a story to read it here, or open the original PDF.</p><div class="grid" id="sl">${S.stories.map(s => `<a class="card" href="#${h(s.id)}" style="text-decoration:none"><div class="thumb">${s.cover ? `<img src="${h(s.cover)}" alt="" loading="lazy">` : Art.gen(3)}</div><div class="cb">${newBadge(s.date)}<h3>${h(s.title)}</h3><span class="mono mute">${h(s.date)}${s.text ? ' · ~' + Math.max(1, Math.round(s.text.join(' ').split(/\s+/).length / 200)) + ' min' : ''}</span><p class="mute" style="margin:4px 0 0">${h(s.blurb)}</p><div class="tags">${(s.tags || []).map(t => `<span class="tag">${h(t)}</span>`).join('')}</div></div></a>`).join('')}</div><br>
    ${panel('Open any PDF (stays on your device)', `<div class="drop" id="drop" tabindex="0" role="button">📄 drop a PDF here or click to choose<input type="file" id="pf" accept="application/pdf" hidden></div><div id="pv" class="pdfwrap hide" style="margin-top:10px"></div>`)}`;
    const drop = $('#drop', a), pf = $('#pf', a);
    const load = f => { if (!f || f.type !== 'application/pdf') { toast('That is not a PDF'); SFX.play('err'); return; } const u = URL.createObjectURL(f), pv = $('#pv', a); pv.classList.remove('hide'); pv.innerHTML = `<iframe title="${h(f.name)}" src="${u}"></iframe>`; SFX.play('ok'); };
    drop.onclick = () => pf.click(); drop.onkeydown = e => { if (e.key === 'Enter') pf.click(); }; pf.onchange = () => load(pf.files[0]);
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over'); drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); load(e.dataTransfer.files[0]); };
  };
  const read = s => {
    try { speechSynthesis.cancel(); } catch (e) {}
    const figs = {}; (s.figures || []).forEach(f => { (figs[f.after] = figs[f.after] || []).push(f); });
    const paras = (s.text || []).map((p, i) => `<p class="${p.length < 30 ? 'short' : ''}">${h(p)}</p>${(figs[i] || []).map(f => `<figure class="fig" data-src="${h(f.src)}"><img src="${h(f.src)}" alt="${h(f.cap || 'illustration')}" loading="lazy"><figcaption>${h(f.cap || '')}</figcaption></figure>`).join('')}`).join('');
    const modes = [['read', '📖 Read'], ...(s.pdf ? [['pdf', '📄 PDF']] : []), ...((s.pages || []).length ? [['flip', '📚 Pages']] : []), ...((s.figures || []).length ? [['pics', '🖼 Pictures']] : [])];
    a.innerHTML = `<div class="btns"><a class="btn" href="stories.html">◀ all stories</a></div><div class="rprog"><i id="rp"></i></div>
    <h1>${h(s.title)}</h1><p class="mono mute">${h(s.date)} · by ${h(S.name)} · <span id="rt"></span></p><div class="chips">${modes.map((m, i) => `<span class="chip ${i ? '' : 'on'}" data-m="${m[0]}">${m[1]}</span>`).join('')}</div><div id="mbody"></div>`;
    const mb = $('#mbody', a), words = (s.text || []).join(' ').split(/\s+/).length; $('#rt', a).textContent = s.text ? `${words} words · ~${Math.max(1, Math.round(words / 200))} min read` : '';
    let fs = store.get('rfs', 1.1), theme = store.get('rtheme', ''), font = store.get('rfont', '');
    const mode = m => {
      $$('[data-m]', a).forEach(c => c.classList.toggle('on', c.dataset.m === m)); try { speechSynthesis.cancel(); } catch (e) {}
      if (m === 'read') {
        mb.innerHTML = `<div class="btns"><button class="btn sm" id="fm">A−</button><button class="btn sm" id="fp">A+</button><button class="btn sm" id="ff">Aa font</button><button class="btn sm" id="ft">🌙 theme</button><button class="btn sm" id="fl">🔊 listen</button><button class="btn sm" id="fc">📋 copy</button><button class="btn sm" id="fr">🐾 purr</button><button class="btn sm" data-act="doodle">✏ doodle</button>${s.pdf ? `<a class="btn sm" href="${h(s.pdf)}" download>⬇ PDF</a>` : ''}</div>
        ${s.cover ? `<img class="cover pic" src="${h(s.cover)}" alt="cover art">` : ''}${s.quote ? `<p class="reader"><span class="pull">“${h(s.quote)}”</span></p>` : ''}<div class="reader ${theme} ${font}" id="rd">${paras || '<p class="mute">No in-site text for this one. Use the PDF tab.</p>'}</div><p class="c mono mute">~ fin ~ ${pick(S.kaomoji)}</p>`;
        const rd = $('#rd', a), ap = () => rd.style.setProperty('--rfs', fs + 'rem'); ap();
        $('#fm', a).onclick = () => { fs = Math.max(.8, fs - .1); store.set('rfs', fs); ap(); }; $('#fp', a).onclick = () => { fs = Math.min(2, fs + .1); store.set('rfs', fs); ap(); };
        $('#ff', a).onclick = () => { const o = ['', 'mono', 'sans', 'dys']; font = o[(o.indexOf(font) + 1) % o.length]; store.set('rfont', font); rd.className = 'reader ' + theme + ' ' + font; };
        $('#ft', a).onclick = () => { const o = ['', 'sepia', 'night', 'paper']; theme = o[(o.indexOf(theme) + 1) % o.length]; store.set('rtheme', theme); rd.className = 'reader ' + theme + ' ' + font; };
        $('#fc', a).onclick = () => copy((s.text || []).join('\n\n')); $('#fr', a).onclick = () => { SFX.play('purr'); FX.burst(innerWidth / 2, innerHeight / 2, 30); };
        $('#fl', a).onclick = e => { if (!('speechSynthesis' in window)) { toast('Speech not supported here'); return; } if (speechSynthesis.speaking) { speechSynthesis.cancel(); e.target.textContent = '🔊 listen'; return; } const u = new SpeechSynthesisUtterance((s.text || []).join(' ')); u.rate = .92; u.onend = () => { const b = $('#fl', a); b && (b.textContent = '🔊 listen'); }; speechSynthesis.speak(u); e.target.textContent = '⏹ stop'; };
        rd.addEventListener('click', e => { const f = e.target.closest('.fig'); if (f) modal(s.title, `<img src="${h(f.dataset.src)}" alt="" style="max-width:100%;display:block;margin:auto">`, { wide: true }); });
        const bm = store.get('bm.' + s.id, 0);
        if (bm > .03 && bm < .97) { const b = document.createElement('button'); b.className = 'btn sm pri'; b.id = 'rs'; b.textContent = `⏩ resume ${Math.round(bm * 100)}%`; b.onclick = () => scrollTo({ top: rd.getBoundingClientRect().top + scrollY + bm * rd.offsetHeight - innerHeight * .3 }); $('.btns', mb).appendChild(b); }
        let lastSave = 0; const sc = () => { if (!alive(rd)) return; const r = rd.getBoundingClientRect(), t = clamp((-r.top + innerHeight * .3) / r.height, 0, 1), p = $('#rp', a); p && (p.style.width = t * 100 + '%'); if (Date.now() - lastSave > 700) { lastSave = Date.now(); store.set('bm.' + s.id, +t.toFixed(3)); } };
        addEventListener('scroll', sc, { passive: true }); onLeave(() => removeEventListener('scroll', sc)); sc();
      } else if (m === 'pdf') mb.innerHTML = `<div class="btns"><a class="btn sm" href="${h(s.pdf)}" target="_blank" rel="noopener">↗ open in new tab</a><a class="btn sm" href="${h(s.pdf)}" download>⬇ download</a></div><div class="pdfwrap"><object data="${h(s.pdf)}" type="application/pdf"><iframe src="${h(s.pdf)}" title="PDF"></iframe></object></div>`;
      else if (m === 'flip') { let i = 0; const pg = s.pages; mb.innerHTML = `<div class="flip"><button class="btn" id="fb" aria-label="previous page">◀</button><div class="fpage"><img id="fi" alt=""><div class="mono c" id="fn"></div></div><button class="btn" id="ffn" aria-label="next page">▶</button></div>`; const show = () => { $('#fi', a).src = pg[i]; $('#fi', a).alt = 'page ' + (i + 1); $('#fn', a).textContent = `${i + 1} / ${pg.length}`; SFX.play('page'); }; $('#fb', a).onclick = () => { i = (i - 1 + pg.length) % pg.length; show(); }; $('#ffn', a).onclick = () => { i = (i + 1) % pg.length; show(); }; show(); }
      else if (m === 'pics') { mb.innerHTML = `<div class="masonry">${s.figures.map(f => `<div class="it" data-src="${h(f.src)}"><img src="${h(f.src)}" alt="${h(f.cap || '')}" loading="lazy"><div class="cap">${h(f.cap || 'from the story')}</div></div>`).join('')}</div>`; mb.onclick = e => { const it = e.target.closest('.it'); if (it) modal(s.title, `<img src="${h(it.dataset.src)}" alt="" style="max-width:100%;display:block;margin:auto">`, { wide: true }); }; }
    };
    a.addEventListener('click', e => { const c = e.target.closest('[data-m]'); if (c) { SFX.play('select'); mode(c.dataset.m); } });
    mode('read');
  };
  const route = () => { const id = location.hash.slice(1), s = S.stories.find(x => x.id === id); $$('#view > h1, #view > p.mute').forEach(e => e.classList.toggle('hide', !!s)); s ? read(s) : list(); if (!s) scrollTo(0, 0); };
  addEventListener('hashchange', route); onLeave(() => removeEventListener('hashchange', route)); route();
};

/* ================================================================ PROJECTS */
P.works = v => {
  const a = app(v), tg = [...new Set(S.works.flatMap(w => w.tags))]; let f = '', q = '', sort = 'year', mode = 'grid';
  a.innerHTML = `<div class="row"><input class="grow" type="search" id="wq" placeholder="search projects…" aria-label="search"><button class="btn sm" id="wv">☰ table view</button><select id="ws" style="width:auto" aria-label="sort"><option value="year">newest</option><option value="title">A–Z</option></select></div>
  <div class="chips"><span class="chip on" data-t="">all</span>${tg.map(t => `<span class="chip" data-t="${h(t)}">${h(t)}</span>`).join('')}</div><div class="grid" id="wg"></div>`;
  const thumb = w => w.img ? `<img src="${h(w.img)}" alt="" loading="lazy">` : Art.gen(w.title.length * 31 + (+w.year || 1));
  const draw = () => {
    let l = S.works.filter(w => (!f || w.tags.includes(f)) && (w.title + w.blurb + w.tags.join(' ')).toLowerCase().includes(q)); l = l.sort((x, y) => sort === 'year' ? (y.date || '').localeCompare(x.date || '') || y.year - x.year : x.title.localeCompare(y.title));
    const g = $('#wg', a);
    if (mode === 'table') { g.className = ''; g.innerHTML = `<table class="tbl"><tr><th>project</th><th>year</th><th>status</th><th>tags</th></tr>${l.map(w => `<tr data-id="${h(w.id)}" tabindex="0"><td><b>${h(w.title)}</b> ${newBadge(w.date)}</td><td>${w.year}</td><td>${h(w.status)}</td><td>${w.tags.map(t => `<span class="tag">${h(t)}</span>`).join(' ')}</td></tr>`).join('')}</table>`; revealAll(); return; }
    g.className = 'grid'; g.innerHTML = l.map(w => `<div class="card" tabindex="0" data-id="${h(w.id)}" role="button"><div class="thumb">${thumb(w)}</div><div class="cb">${newBadge(w.date)}<span class="tag">${h(w.status)} · ${w.year}</span><h3>${h(w.title)}</h3><p class="mute" style="margin:0">${h(w.blurb)}</p><div class="tags">${w.tags.map(t => `<span class="tag">${h(t)}</span>`).join('')}</div></div></div>`).join('') || '<p class="mute">No projects match. Try another filter.</p>';
  };
  const revealAll = () => App.revealAll(a);
  const open = id => { const w = S.works.find(x => x.id === id); if (!w) return;
    const m = modal(w.title, `<div class="pic" style="margin-bottom:10px">${thumb(w)}</div><p>${h(w.blurb)}</p><h3>Specs</h3><table class="kv">${Object.entries(w.specs || {}).map(([k, x]) => `<tr><td>${h(k)}</td><td>${h(x)}</td></tr>`).join('')}</table><h3>Parts list</h3><ul>${(w.parts || []).map(p => `<li>${h(p)}</li>`).join('')}</ul><div class="btns"><button class="btn" id="cb">📋 copy parts list</button>${w.link ? `<a class="btn pri" href="${h(w.link)}" target="_blank" rel="noopener">open project ↗</a>` : ''}</div>`, { wide: true });
    $('#cb', m.el).onclick = () => copy(`${w.title} — parts\n` + (w.parts || []).map(p => '- ' + p).join('\n')); };
  a.addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { $$('.chip', a).forEach(x => x.classList.remove('on')); c.classList.add('on'); f = c.dataset.t; draw(); return; } const k = e.target.closest('.card,tr[data-id]'); if (k) open(k.dataset.id); });
  a.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.dataset && e.target.dataset.id) open(e.target.dataset.id); });
  $('#wv', a).onclick = e => { mode = mode === 'grid' ? 'table' : 'grid'; e.target.textContent = mode === 'grid' ? '☰ table view' : '▦ card view'; draw(); };
  $('#wq', a).oninput = e => { q = e.target.value.toLowerCase(); draw(); }; $('#ws', a).onchange = e => { sort = e.target.value; draw(); };
  draw(); if (location.hash) open(location.hash.slice(1));
};

/* ================================================================ GALLERY */
P.gallery = v => {
  const a = app(v); let items = S.gallery.map(x => x), f = '', view = 'masonry', fx = '', idx = 0, zoom = 1, slide = null;
  items.sort((x, y) => (y.date || '').localeCompare(x.date || ''));
  const tg = () => [...new Set(items.map(i => i.tag).filter(Boolean))];
  a.innerHTML = `<div class="chips" id="gt"></div><div class="row"><span class="mute mono">view:</span>${[['masonry', 'masonry'], ['grid', 'grid'], ['polaroid', 'polaroids'], ['sheet', 'contact sheet']].map(x => `<span class="chip ${x[0] === 'masonry' ? 'on' : ''}" data-v="${x[0]}">${x[1]}</span>`).join('')}<span class="mute mono">effect:</span>${[['', 'none'], ['fx-gray', 'gray'], ['fx-crt', 'pop'], ['fx-sepia', 'sepia'], ['fx-pix', 'pixel']].map(x => `<span class="chip ${x[0] === '' ? 'on' : ''}" data-fx="${x[0]}">${x[1]}</span>`).join('')}</div>
  <div class="btns"><button class="btn sm" id="gsh">🔀 shuffle</button><button class="btn sm" id="gss">▶ slideshow</button></div><div id="mg" class="masonry"></div><br><div class="drop" id="drop" tabindex="0" role="button">🖼 add your own pictures to preview here (not uploaded anywhere)<input type="file" id="gf" accept="image/*" multiple hidden></div>`;
  const vis = () => items.filter(i => !f || i.tag === f);
  const draw = () => {
    $('#gt', a).innerHTML = `<span class="chip ${!f ? 'on' : ''}" data-f="">all (${items.length})</span>` + tg().map(t => `<span class="chip ${f === t ? 'on' : ''}" data-f="${h(t)}">${h(t)}</span>`).join('');
    const mg = $('#mg', a); mg.className = `${view === 'masonry' ? 'masonry' : view === 'grid' ? 'pgrid' : view === 'polaroid' ? 'polas' : 'sheet'} ${fx}`;
    mg.innerHTML = vis().map((it, i) => `<div class="it ${view === 'polaroid' ? 'pol' : ''}" tabindex="0" data-i="${i}" role="button" aria-label="open ${h(it.t)}" style="--rot:${((i * 37) % 9 - 4)}deg">${art(it, 1)}${newBadge(it.date)}<div class="cap">${h(it.t)}</div></div>`).join('') || '<p class="mute">Nothing here yet.</p>'; App.revealAll(mg);
  };
  const lb = i => {
    const L = vis(); if (!L.length) return; idx = (i + L.length) % L.length; zoom = 1; let o = $('#lb'), it = L[idx];
    if (!o) { o = document.createElement('div'); o.id = 'lb'; o.className = 'ov lb'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-modal', 'true'); document.body.appendChild(o); SFX.play('open');
      o.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (e.target === o) close(); else if (b) { const k = b.dataset.a; if (k === 'p') lb(idx - 1); else if (k === 'n') lb(idx + 1); else if (k === 'z') { zoom = zoom >= 2.5 ? 1 : zoom + .5; $('.im', o).style.transform = `scale(${zoom})`; } else if (k === 's') { if (slide) { clearInterval(slide); slide = null; } else slide = setInterval(() => lb(idx + 1), 3000); lb(idx); } else if (k === 'x') close(); else if (k === 'd') { const cur = vis()[idx]; if (cur.src) { const l = document.createElement('a'); l.href = cur.src; l.download = ''; l.click(); } else toast('Generated art: take a screenshot 😄'); } } });
      let sx = 0; o.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true }); o.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) lb(idx + (d < 0 ? 1 : -1)); }); }
    o.innerHTML = `${it.src ? `<img class="im" src="${h(it.src)}" alt="${h(it.t)}">` : `<div class="im" style="width:min(92vw,760px)">${Art.gen(it.gen || 1)}</div>`}<div class="mono">${h(it.t)}${it.note ? ' — ' + h(it.note) : ''} (${idx + 1}/${L.length})</div><div class="ctl"><button class="btn sm" data-a="p" aria-label="previous">◀</button><button class="btn sm" data-a="z">🔍 zoom</button><button class="btn sm" data-a="d">⬇</button><button class="btn sm" data-a="n" aria-label="next">▶</button><button class="btn sm" data-a="s">${slide ? '⏸ stop' : '▶ slideshow'}</button><button class="btn sm" data-a="x">✕ close</button></div>`;
    $('.im', o).style.transition = 'transform .2s'; SFX.play('page');
  };
  const close = () => { clearInterval(slide); slide = null; const o = $('#lb'); if (o) { o.remove(); SFX.play('close'); } };
  const key = e => { if (!$('#lb')) return; if (e.key === 'Escape') close(); else if (e.key === 'ArrowLeft') lb(idx - 1); else if (e.key === 'ArrowRight') lb(idx + 1); };
  document.addEventListener('keydown', key); onLeave(() => { document.removeEventListener('keydown', key); close(); });
  a.addEventListener('click', e => { const c = e.target.closest('[data-f]'); if (c) { f = c.dataset.f; draw(); return; } const x = e.target.closest('[data-fx]'); if (x) { fx = x.dataset.fx; $$('[data-fx]', a).forEach(y => y.classList.toggle('on', y === x)); $('#mg', a).className = $('#mg', a).className.replace(/fx-\w+/g, '').trim() + ' ' + fx; return; } const vv = e.target.closest('[data-v]'); if (vv) { view = vv.dataset.v; $$('[data-v]', a).forEach(y => y.classList.toggle('on', y === vv)); draw(); return; } const it = e.target.closest('.it'); if (it) lb(+it.dataset.i); });
  a.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('it')) lb(+e.target.dataset.i); });
  const drop = $('#drop', a), gf = $('#gf', a), add = fl => { let n = 0; Array.from(fl).forEach(x => { if (x.type.startsWith('image/')) { items.unshift({ t: x.name, src: URL.createObjectURL(x), tag: 'mine', note: 'local preview', date: Hub.today() }); n++; } }); if (n) { draw(); SFX.play('ok'); toast(`${n} picture(s) added (this visit only)`); } else toast('Images only please'); };
  drop.onclick = () => gf.click(); drop.onkeydown = e => { if (e.key === 'Enter') gf.click(); }; gf.onchange = () => add(gf.files); drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over'); drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); add(e.dataTransfer.files); };
  $('#gsh', a).onclick = () => { items.sort(() => Math.random() - .5); draw(); SFX.play('pop'); }; $('#gss', a).onclick = () => { if (vis().length) { slide = setInterval(() => lb(idx + 1), 3000); lb(0); } };
  draw();
};

/* ================================================================== VIDEOS */
P.videos = v => {
  const a = app(v);
  a.innerHTML = `<div class="grid" id="vg">${S.videos.map((x, i) => `<div class="card" tabindex="0" role="button" data-i="${i}"><div class="thumb">${x.yt ? `<img src="https://i.ytimg.com/vi/${h(x.yt)}/hqdefault.jpg" alt="" loading="lazy">` : x.poster ? `<img src="${h(x.poster)}" alt="" loading="lazy">` : noSignal()}<span class="play">▶</span></div><div class="cb">${newBadge(x.date)}<span class="tag">${h(x.tag || 'video')}</span><h3>${h(x.t)}</h3><p class="mute" style="margin:0">${h(x.note || '')}</p></div></div>`).join('')}</div><br>
  ${panel('Play a video file from your device', `<input type="file" id="vf" accept="video/*"><div id="vp" class="vid hide" style="margin-top:10px"></div>`)}`;
  const play = i => { const x = S.videos[i]; let body;
    if (x.yt) body = `<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(x.yt)}" title="${h(x.t)}" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen loading="lazy"></iframe></div>`;
    else if (x.file) body = `<div class="vid"><video src="${h(x.file)}" ${x.poster ? `poster="${h(x.poster)}"` : ''} controls playsinline preload="metadata"></video></div><div class="btns"><button class="btn sm" data-sp=".5">0.5×</button><button class="btn sm" data-sp="1">1×</button><button class="btn sm" data-sp="1.5">1.5×</button><button class="btn sm" data-sp="2">2×</button></div>`;
    else body = `<div class="pic">${noSignal()}</div><p>Add a video with <code>python3 tools/add.py video your.mp4</code> (or a YouTube link).</p>`;
    const m = modal(x.t, body + `<p class="mute">${h(x.note || '')}</p>`, { wide: true, onClose: () => { const vd = $('video', m.el); vd && vd.pause(); } }); m.el.addEventListener('click', e => { const s = e.target.closest('[data-sp]'); if (s) $('video', m.el).playbackRate = +s.dataset.sp; }); };
  a.addEventListener('click', e => { const c = e.target.closest('.card'); if (c) play(+c.dataset.i); }); a.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('card')) play(+e.target.dataset.i); });
  $('#vf', a).onchange = e => { const f = e.target.files[0]; if (!f) return; const p = $('#vp', a); p.classList.remove('hide'); p.innerHTML = ''; const vd = document.createElement('video'); vd.controls = true; vd.playsInline = true; vd.src = URL.createObjectURL(f); p.appendChild(vd); onLeave(() => URL.revokeObjectURL(vd.src)); };
};

/* ================================================================== GITHUB */
P.github = v => {
  const a = app(v), g = S.github;
  const rep = r => `<a class="card" href="${h(r.url)}" target="_blank" rel="noopener" style="text-decoration:none"><div class="cb"><h3>📁 ${h(r.name)}</h3><p class="mute" style="margin:0">${h(r.desc || 'no description')}</p><div class="tags"><span class="tag">${h(r.lang || '—')}</span>${r.stars ? `<span class="tag">★ ${r.stars}</span>` : ''}${r.upd ? `<span class="tag">${h(r.upd.slice(0, 10))}</span>` : ''}</div></div></a>`;
  a.innerHTML = `<div class="grid2">${panel(h(g.note || 'GitHub'), `<div class="row"><img class="avatar" src="https://github.com/${h(g.user)}.png?size=120" alt="GitHub avatar" width="72" height="72" onerror="this.style.display='none'"><div><b class="mono">@${h(g.user)}</b><p class="mute" style="margin:0">All my repos and experiments.</p></div></div><div class="btns"><a class="btn pri" href="${h(g.site)}" target="_blank" rel="noopener">🌐 Visit my other site</a><a class="btn" href="https://github.com/${h(g.user)}" target="_blank" rel="noopener">🐙 github.com/${h(g.user)}</a><a class="btn" href="portal.html">🪟 open it inside here</a></div>`)}${panel('commit-vibes.png <small class="mute">(random decoration, not real data)</small>', `<div id="cg" class="cgrid"></div>`)}</div>
  <h2>Repositories</h2><div class="grid" id="rg">${S.repos.map(rep).join('')}</div>`;
  $('#cg', a).innerHTML = Array.from({ length: 26 * 7 }, () => `<i style="opacity:${[.08, .25, .5, .8, 1][ri(0, 4)]}"></i>`).join('');
  fetch(`https://api.github.com/users/${encodeURIComponent(g.user)}/repos?sort=updated&per_page=18`).then(r => r.ok ? r.json() : Promise.reject()).then(d => { if (Array.isArray(d) && d.length && alive($('#rg', a))) $('#rg', a).innerHTML = d.filter(r => !r.fork).map(r => rep({ name: r.name, desc: r.description, lang: r.language, url: r.html_url, stars: r.stargazers_count, upd: r.pushed_at })).join('') || $('#rg', a).innerHTML; }).catch(() => {});
};

/* ================================================================== LINKS */
P.links = v => {
  const a = app(v);
  a.innerHTML = `${panel('Socials', `<div class="btns">${S.socials.map(s => `<a class="btn" href="${h(s.url)}" target="_blank" rel="noopener">${s.icon} ${h(s.label)}</a>`).join('')}</div>`)}
  ${panel('Buttons.gif (88×31 wall)', `<div>${S.buttons88.map(b => `<a class="b88" href="#" style="background:linear-gradient(135deg,hsl(${ri(0, 360)},60%,40%),#111)">${h(b[0])}<br>${h(b[1])}</a>`).join('')}</div>`)}
  ${panel('Make your own 88×31 button', `<div class="row"><input class="grow" id="b1" value="Made with" maxlength="14" aria-label="top text"><input class="grow" id="b2" value="clovers" maxlength="14" aria-label="bottom text"><input type="color" id="bc" value="#22c55e" aria-label="color"></div><canvas id="bcv" width="88" height="31" style="width:264px;height:93px;image-rendering:pixelated;border:2px solid var(--line);margin:8px 0;display:block"></canvas><button class="btn" id="bd">⬇ download PNG</button>`)}`;
  const cv = $('#bcv', a), g = cv.getContext('2d'), dr = () => { const c = $('#bc', a).value; const gr = g.createLinearGradient(0, 0, 88, 31); gr.addColorStop(0, c); gr.addColorStop(1, '#111'); g.fillStyle = gr; g.fillRect(0, 0, 88, 31); g.strokeStyle = '#fff'; g.strokeRect(.5, .5, 87, 30); g.fillStyle = '#fff'; g.font = 'bold 10px monospace'; g.textAlign = 'center'; g.fillText($('#b1', a).value, 44, 13); g.fillText($('#b2', a).value, 44, 25); };
  ['b1', 'b2', 'bc'].forEach(i => $('#' + i, a).oninput = dr); dr(); $('#bd', a).onclick = () => cv.toBlob(b => download('button.png', b));
};

/* ================================================================= DEV LOG */
const LOGICON = { picture: '📷', image: '📷', gallery: '📷', video: '🎬', story: '📖', pdf: '📖', project: '🔧', work: '🔧', site: '🛠', update: '✨', music: '🎵', game: '🎮' };
P.log = v => {
  const a = app(v), L = (S.devlog || []).slice().sort((x, y) => (y.d || '').localeCompare(x.d || '')), tg = [...new Set(L.map(x => x.tag))]; let f = '';
  a.innerHTML = `<p class="mute">Every time I add something (a picture, video, story or project) the Python helper writes a line here automatically — so this is also a changelog of the whole site.</p><div class="chips"><span class="chip on" data-t="">all (${L.length})</span>${tg.map(t => `<span class="chip" data-t="${h(t)}">${LOGICON[t] || '•'} ${h(t)}</span>`).join('')}<button class="btn sm" id="lc">📋 copy markdown</button></div><div id="ll"></div>`;
  const draw = () => { $('#ll', a).innerHTML = L.filter(x => !f || x.tag === f).map(x => `<div class="logitem"><span class="tag">${LOGICON[x.tag] || '•'} ${h(x.tag)}</span> <span class="mono mute">${h(x.d)}</span> ${newBadge(x.d)}<h3 style="margin:.3em 0">${h(x.t)}</h3>${x.body ? `<p style="margin:0">${h(x.body)}</p>` : ''}${x.link ? `<a class="btn sm" href="${h(x.link)}">see it →</a>` : ''}</div>`).join('') || '<p class="mute">Nothing here.</p>'; App.revealAll(a); };
  a.addEventListener('click', e => { const c = e.target.closest('.chip'); if (c) { $$('.chip', a).forEach(x => x.classList.toggle('on', x === c)); f = c.dataset.t; draw(); } });
  $('#lc', a).onclick = () => copy(L.map(x => `- **${x.d}** [${x.tag}] ${x.t}${x.body ? ' — ' + x.body : ''}`).join('\n')); draw();
};
})();
