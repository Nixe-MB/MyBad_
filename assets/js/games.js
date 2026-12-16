/* ===========================================================================
   games.js — the Arcade: 15 mini-games with saved high scores
   snake · breakout · flappy · 2048 · minesweeper · tetris · simon · memory · whack-a-clover
   pong · typing · tic-tac-toe · ping test · catch the cat · clover dash
   =========================================================================== */
(function () {
'use strict';
const { S, $, $$, h, rand, ri, pick, clamp, store, toast, SFX, FX, Art, Cat, onLeave, settings, alive, sleep } = App;
const P = App.pageInit, app = v => $('[data-app]', v);
const bestOf = k => store.get('hs.' + k, null);
const newBest = (k, s, lower) => { const o = store.get('hs.' + k, null); if (o == null || (lower ? s < o : s > o)) { store.set('hs.' + k, s); return true; } return false; };
const catImg = () => { const im = new Image(); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(Cat.face(Cat.my())); return im; };
const dpad = (box, onKey, extra) => { const d = document.createElement('div'); d.className = 'dpad'; d.innerHTML = `<button data-k="up" aria-label="up">▲</button><button data-k="left" aria-label="left">◀</button><button data-k="down" aria-label="down">▼</button><button data-k="right" aria-label="right">▶</button>${extra || ''}`; d.addEventListener('pointerdown', e => { const b = e.target.closest('[data-k]'); if (b) { e.preventDefault(); onKey(b.dataset.k); } }); box.appendChild(d); return d; };

const G = {};
const META = { snake: ['🐍', 'Snake', 'Eat apples, bits and golden clovers'], breakout: ['🧱', 'Breakout', 'Smash all the bricks'], flappy: ['🐱', 'Flappy Cat', 'Tap to flap through the pipes'], '2048': ['🔢', '2048', 'Slide and merge tiles'], minesweeper: ['💣', 'Minesweeper', 'Find the mines, flag them'], tetris: ['🧊', 'Tetris', 'Clear lines, chase the level'], simon: ['🎵', 'Simon', 'Repeat the growing pattern'], memo: ['🧠', 'Memory', 'Match the pairs'], whack: ['🍀', 'Whack-a-clover', 'Whack clovers, spare the cat'], pong: ['🏓', 'Pong', 'Beat the CPU'], type: ['⌨', 'Typing test', '30 seconds of WPM'], ttt: ['❌', 'Tic-tac-toe', 'Beat the unbeatable (good luck)'], ping: ['📡', 'Ping test', 'How fast are your reflexes?'], cat: ['🐾', 'Catch the cat', 'Click the cat 20 seconds'], dash: ['🍀', 'Clover Dash', 'Run, double-jump, grab clovers'] };
const ORDER = ['snake', 'breakout', 'flappy', 'dash', '2048', 'minesweeper', 'tetris', 'simon', 'memo', 'whack', 'pong', 'type', 'ttt', 'ping', 'cat'];
const SCORE_LABEL = { ping: 'ms (lower is better)', minesweeper: 'sec (lower is better)', memo: 'moves (lower is better)', ttt: 'wins', pong: 'best streak', type: 'WPM' };

P.games = v => {
  const a = app(v); let stopCur = null, curId = '';
  const home = () => {
    a.innerHTML = `<div class="grid gamegrid">${ORDER.map(k => [k, META[k]]).map(([k, [i, n, d]]) => { const b = bestOf(k); return `<div class="card gcard" tabindex="0" role="button" data-g="${k}" aria-label="play ${n}"><div class="gic">${i}</div><div class="cb"><h3>${h(n)}</h3><p class="mute" style="margin:0">${h(d)}</p><span class="tag">🏆 ${b == null ? '—' : b}</span></div></div>`; }).join('')}</div>`;
  };
  const open = id => {
    if (stopCur) { stopCur(); stopCur = null; } curId = id; const [ic, name] = META[id]; const lower = ['ping', 'minesweeper', 'memo'].includes(id);
    a.innerHTML = `<div class="ghud"><a class="btn sm" href="games.html" id="gback">◀ arcade</a><b>${ic} ${h(name)}</b><span class="mono">score <b id="gs">0</b></span><span class="mono">🏆 <b id="gb">${bestOf(id) == null ? '—' : bestOf(id)}</b> <small class="mute">${SCORE_LABEL[id] || ''}</small></span></div><div id="gbox" class="gbox"></div>`;
    const box = $('#gbox', a), stops = []; let alive2 = true;
    const A = {
      box, stop: f => stops.push(f), on(t, ev, fn, o) { t.addEventListener(ev, fn, o); stops.push(() => t.removeEventListener(ev, fn, o)); },
      raf(fn) { let id, last = performance.now(); const loop = t => { if (!alive2 || !alive(box)) return; id = requestAnimationFrame(loop); const dt = Math.min(50, t - last); last = t; fn(dt, t); }; id = requestAnimationFrame(loop); stops.push(() => cancelAnimationFrame(id)); },
      every(fn, ms) { const iv = setInterval(() => alive(box) ? fn() : clearInterval(iv), ms); stops.push(() => clearInterval(iv)); return iv; },
      score(n) { const e = $('#gs', a); e && (e.textContent = n); },
      end(score) { const nb = newBest(id, score, lower); const e = $('#gb', a); e && (e.textContent = bestOf(id)); if (nb) { SFX.play('win'); FX.burst(innerWidth / 2, 300, 80); toast('🏆 New best: ' + score); } return nb; },
      get best() { return bestOf(id); }
    };
    stopCur = () => { alive2 = false; stops.forEach(f => { try { f(); } catch (e) {} }); stops.length = 0; };
    try { G[id](box, A); } catch (e) { console.error(e); box.innerHTML = '<p class="mute">⚠ This game hit a bug. Try another one.</p>'; }
  };
  const route = () => { const id = location.hash.slice(1); if (id && G[id]) open(id); else { if (stopCur) { stopCur(); stopCur = null; } home(); App.revealAll(a); } };
  a.addEventListener('click', e => { const c = e.target.closest('[data-g]'); if (c) { SFX.play('select'); location.hash = c.dataset.g; } });
  a.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.g) { e.preventDefault(); location.hash = e.target.dataset.g; } });
  a.addEventListener('click', e => { if (e.target.closest('#gback')) { e.preventDefault(); location.hash = ''; history.replaceState(null, '', location.pathname); route(); } });
  addEventListener('hashchange', route); onLeave(() => { removeEventListener('hashchange', route); if (stopCur) stopCur(); }); route();
};

/* ================================================================== SNAKE */
G.snake = (box, A) => {
  box.innerHTML = `<div class="row"><select id="sm" aria-label="mode" style="width:auto"><option value="classic">classic (walls kill)</option><option value="wrap">wrap-around</option></select><select id="sp" aria-label="speed" style="width:auto"><option value="150">slow</option><option value="110" selected>normal</option><option value="75">fast</option></select><button class="btn pri" id="ss">▶ start</button><button class="btn" id="spz">⏸ pause</button></div><canvas class="game" id="sc" width="420" height="420" tabindex="0" aria-label="snake game"></canvas><p class="mute mono c">arrows / WASD / swipe · 🍎 +10 · <span style="color:#6dff95">01</span> bits +5 · 🍀 golden clover +50 (disappears fast!) · space = pause</p>`;
  const cv = $('#sc', box), g = cv.getContext('2d'), N = 21, Z = 20; let sn, dir, q, food, score, state = 'idle', acc = 0, speed = 110, parts = [], eaten = 0, t0 = 0, flash = 0;
  const reset = () => { sn = [[10, 10], [9, 10], [8, 10], [7, 10]]; dir = [1, 0]; q = []; score = 0; eaten = 0; speed = +$('#sp', box).value; acc = 0; parts = []; A.score(0); spawn(); };
  const spawn = () => { let x, y; do { x = ri(0, N - 1); y = ri(0, N - 1); } while (sn.some(s => s[0] === x && s[1] === y)); const r = Math.random(); food = { x, y, type: r < .09 ? 'clover' : r < .3 ? 'bit' : 'apple', born: performance.now(), v: Math.random() < .5 ? 0 : 1 }; };
  const die = () => { state = 'over'; SFX.play('lose'); const nb = A.end(score); flash = nb ? 1 : 0; };
  const step = () => {
    if (q.length) dir = q.shift(); let hx = sn[0][0] + dir[0], hy = sn[0][1] + dir[1]; const wrap = $('#sm', box).value === 'wrap';
    if (wrap) { hx = (hx + N) % N; hy = (hy + N) % N; } else if (hx < 0 || hy < 0 || hx >= N || hy >= N) return die();
    const eat = hx === food.x && hy === food.y; const body = eat ? sn : sn.slice(0, -1); if (body.some(s => s[0] === hx && s[1] === hy)) return die();
    sn.unshift([hx, hy]);
    if (eat) { const pts = { apple: 10, bit: 5, clover: 50 }[food.type]; score += pts; A.score(score); eaten++; SFX.play(food.type === 'clover' ? 'clover' : food.type === 'bit' ? 'blip' : 'coin'); for (let i = 0; i < 14; i++) parts.push({ x: hx * Z + Z / 2, y: hy * Z + Z / 2, vx: rand(-3, 3), vy: rand(-3, 3), l: 1, c: food.type === 'clover' ? '#ffd23f' : food.type === 'bit' ? '#6dff95' : '#ff5a6e' }); spawn(); if (eaten % 5 === 0) speed = Math.max(48, speed - 8); } else sn.pop();
    if (food.type === 'clover' && performance.now() - food.born > 6500) spawn();
  };
  const turn = d => { const last = q.length ? q[q.length - 1] : dir; if (d[0] === -last[0] && d[1] === -last[1]) return; if (d[0] === last[0] && d[1] === last[1]) return; if (q.length < 3) q.push(d); };
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const start = () => { reset(); state = 'run'; SFX.play('select'); cv.focus({ preventScroll: true }); };
  A.on(document, 'keydown', e => { if (!alive(cv)) return; const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right' }[e.key]; if (m && state === 'run') { e.preventDefault(); turn(DIRS[m]); } else if (e.key === ' ' || e.key === 'p') { if (/INPUT|SELECT|BUTTON/.test(document.activeElement.tagName)) return; e.preventDefault(); if (state === 'run') state = 'pause'; else if (state === 'pause') state = 'run'; else start(); } else if (e.key === 'Enter' && state !== 'run' && !/INPUT|SELECT|BUTTON/.test(document.activeElement.tagName)) start(); });
  let tx, ty; A.on(cv, 'touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true }); A.on(cv, 'touchend', e => { const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) { if (state !== 'run') { state === 'pause' ? state = 'run' : start(); } return; } if (state === 'run') turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? DIRS.right : DIRS.left) : (dy > 0 ? DIRS.down : DIRS.up)); }, { passive: true }); A.on(cv, 'touchmove', e => e.preventDefault(), { passive: false });
  dpad(box, k => { if (state === 'run') turn(DIRS[k]); }); $('#ss', box).onclick = start; $('#spz', box).onclick = () => { if (state === 'run') state = 'pause'; else if (state === 'pause') state = 'run'; };
  sn = [[10, 10], [9, 10], [8, 10], [7, 10]]; dir = [1, 0]; q = []; score = 0; spawn();
  const font = (px, w = '700') => g.font = `${w} ${px}px "Trebuchet MS",sans-serif`;
  A.raf(dt => {
    if (state === 'run') { acc += dt; while (acc >= speed) { acc -= speed; step(); if (state !== 'run') break; } }
    g.fillStyle = '#0b0f10'; g.fillRect(0, 0, 420, 420); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if ((x + y) % 2) { g.fillStyle = '#ffffff09'; g.fillRect(x * Z, y * Z, Z, Z); }
    const now = performance.now(); const f = food;
    if (f) { const cx = f.x * Z + Z / 2, cy = f.y * Z + Z / 2, pul = 1 + Math.sin(now / 160) * .08; g.save(); g.translate(cx, cy); g.scale(pul, pul);
      if (f.type === 'apple') { g.fillStyle = '#ff4d63'; g.beginPath(); g.arc(0, 1, 8, 0, 7); g.fill(); g.fillStyle = '#ffffff66'; g.beginPath(); g.arc(-3, -2, 2.4, 0, 7); g.fill(); g.strokeStyle = '#5a3a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -6); g.lineTo(1, -10); g.stroke(); g.fillStyle = '#3ddc6a'; g.beginPath(); g.ellipse(4, -9, 4, 2, -.5, 0, 7); g.fill(); }
      else if (f.type === 'bit') { g.shadowColor = '#6dff95'; g.shadowBlur = 10; g.fillStyle = '#6dff95'; font(18, '700'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(f.v), 0, 1); }
      else { const left = 1 - (now - f.born) / 6500; g.textAlign = 'center'; g.textBaseline = 'middle'; font(18); g.fillText('🍀', 0, 1); g.strokeStyle = '#ffd23f'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 12, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, left)); g.stroke(); }
      g.restore(); }
    sn.forEach((s, i) => { const t = 1 - i / sn.length, x = s[0] * Z + 1, y = s[1] * Z + 1; g.fillStyle = i === 0 ? '#ff7aa8' : `hsl(${150 + t * 40},70%,${40 + t * 18}%)`; g.beginPath(); g.roundRect ? g.roundRect(x, y, Z - 2, Z - 2, i === 0 ? 7 : 5) : g.rect(x, y, Z - 2, Z - 2); g.fill(); if (i === 0) { g.fillStyle = '#111'; const ex = dir[0] * 3, ey = dir[1] * 3; g.fillRect(x + 5 + ex - (dir[1] ? 2 : 0), y + 6 + ey, 3, 3); g.fillRect(x + 11 + ex + (dir[1] ? 2 : 0), y + 6 + ey, 3, 3); } });
    parts = parts.filter(p => { p.x += p.vx; p.y += p.vy; p.l -= .04; g.globalAlpha = Math.max(0, p.l); g.fillStyle = p.c; g.fillRect(p.x, p.y, 4, 4); g.globalAlpha = 1; return p.l > 0; });
    g.textAlign = 'left'; g.textBaseline = 'top'; g.fillStyle = '#ffffffcc'; font(15); g.fillText(`SCORE ${score}`, 8, 6); g.textAlign = 'right'; g.fillText(`BEST ${A.best == null ? 0 : A.best}`, 412, 6);
    if (state !== 'run') { g.fillStyle = '#000a'; g.fillRect(0, 0, 420, 420); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; font(30); g.fillText(state === 'over' ? 'GAME OVER' : state === 'pause' ? 'PAUSED' : '🐍 SNAKE', 210, 160); font(16, '400'); g.fillText(state === 'over' ? `score ${score}${flash ? '  ★ new best!' : ''}` : state === 'pause' ? 'press space to continue' : 'press start / space / tap', 210, 200); if (state === 'over') g.fillText('press space or tap to retry', 210, 228); }
  });
};

/* ================================================================ BREAKOUT */
G.breakout = (box, A) => {
  box.innerHTML = `<canvas class="game" id="bc" width="480" height="360" tabindex="0" aria-label="breakout"></canvas><div class="btns c"><button class="btn pri" id="bs">▶ launch ball</button></div><p class="mute mono c">mouse / touch / ← → to move · space or tap to launch · gold bricks give bonus points</p>`;
  const cv = $('#bc', box), g = cv.getContext('2d'); let px = 200, pw = 80, ball, bricks, score, lives, level, state = 'idle', keys = {};
  const build = () => { bricks = []; const cols = 9, rows = 4 + Math.min(4, level); for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) bricks.push({ x: 12 + c * 51, y: 40 + r * 20, w: 46, h: 15, col: `hsl(${r * 40 + level * 30},75%,60%)`, gold: Math.random() < .06 }); };
  const reset = (full) => { if (full) { score = 0; lives = 3; level = 1; A.score(0); build(); } ball = { x: px + pw / 2, y: 330, vx: 0, vy: 0, stuck: true }; state = 'idle'; };
  const launch = () => { if (ball.stuck) { ball.stuck = false; ball.vx = rand(-2, 2); ball.vy = -(4 + level * .4); state = 'run'; SFX.play('jump'); } else if (state === 'over') { reset(true); } };
  reset(true); $('#bs', box).onclick = launch; A.on(document, 'keydown', e => { if (!alive(cv)) return; keys[e.key] = 1; if (e.key === ' ' && !/INPUT|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); launch(); } }); A.on(document, 'keyup', e => keys[e.key] = 0);
  const mv = e => { const r = cv.getBoundingClientRect(); px = clamp((e.clientX - r.left) / r.width * 480 - pw / 2, 0, 480 - pw); }; A.on(cv, 'pointermove', mv); A.on(cv, 'pointerdown', e => { mv(e); launch(); }); A.on(cv, 'touchmove', e => e.preventDefault(), { passive: false });
  A.raf(dt => { const k = dt / 16.7;
    if (keys.ArrowLeft) px = Math.max(0, px - 7 * k); if (keys.ArrowRight) px = Math.min(480 - pw, px + 7 * k);
    if (state === 'run') { ball.x += ball.vx * k; ball.y += ball.vy * k; if (ball.x < 6 || ball.x > 474) { ball.vx *= -1; SFX.play('hover'); } if (ball.y < 6) { ball.vy = Math.abs(ball.vy); SFX.play('hover'); }
      if (ball.y > 330 && ball.y < 346 && ball.x > px - 4 && ball.x < px + pw + 4 && ball.vy > 0) { const o = (ball.x - (px + pw / 2)) / (pw / 2); const sp = Math.hypot(ball.vx, ball.vy) * 1.01; ball.vx = o * 5; ball.vy = -Math.sqrt(Math.max(4, sp * sp - ball.vx * ball.vx)); SFX.play('click'); }
      for (const b of bricks) { if (b.dead) continue; if (ball.x > b.x - 4 && ball.x < b.x + b.w + 4 && ball.y > b.y - 4 && ball.y < b.y + b.h + 4) { b.dead = 1; ball.vy *= -1; const pts = b.gold ? 50 : 10 * level; score += pts; A.score(score); SFX.play(b.gold ? 'clover' : 'coin2'); FX.burst(cv.getBoundingClientRect().left + b.x + 23, cv.getBoundingClientRect().top + b.y, b.gold ? 20 : 4); break; } }
      if (bricks.every(b => b.dead)) { level++; SFX.play('levelup'); toast('Level ' + level); build(); reset(false); }
      if (ball.y > 370) { lives--; SFX.play('err'); if (lives <= 0) { state = 'over'; A.end(score); } else reset(false); } } else if (ball.stuck) { ball.x = px + pw / 2; }
    g.fillStyle = '#0a0c12'; g.fillRect(0, 0, 480, 360); bricks.forEach(b => { if (!b.dead) { g.fillStyle = b.gold ? '#ffd23f' : b.col; g.fillRect(b.x, b.y, b.w, b.h); g.fillStyle = '#ffffff40'; g.fillRect(b.x, b.y, b.w, 3); if (b.gold) { g.fillStyle = '#000'; g.font = '12px sans-serif'; g.textAlign = 'center'; g.fillText('🍀', b.x + 23, b.y + 12); } } });
    g.fillStyle = '#ff7aa8'; g.fillRect(px, 338, pw, 10); g.fillStyle = '#fff'; g.beginPath(); g.arc(ball.x, ball.y, 6, 0, 7); g.fill(); g.fillStyle = '#fff9'; g.font = '14px monospace'; g.textAlign = 'left'; g.fillText(`score ${score}   lives ${'♥'.repeat(Math.max(0, lives))}   level ${level}`, 8, 20);
    if (state === 'over') { g.fillStyle = '#000b'; g.fillRect(0, 0, 480, 360); g.fillStyle = '#fff'; g.font = '28px sans-serif'; g.textAlign = 'center'; g.fillText('GAME OVER', 240, 170); g.font = '16px sans-serif'; g.fillText(`score ${score} — tap to retry`, 240, 200); } else if (ball.stuck) { g.fillStyle = '#fffc'; g.font = '14px sans-serif'; g.textAlign = 'center'; g.fillText('tap / space to launch', 240, 250); } });
};

/* =================================================================== FLAPPY */
G.flappy = (box, A) => {
  box.innerHTML = `<canvas class="game" id="fc" width="360" height="520" tabindex="0" aria-label="flappy cat" style="max-width:360px;cursor:pointer"></canvas><p class="mute mono c">click / tap / space to flap</p>`;
  const cv = $('#fc', box), g = cv.getContext('2d'), img = catImg(); let y, vy, pipes, score, state = 'idle', tt = 0, bgx = 0, shake = 0;
  const reset = () => { y = 250; vy = 0; pipes = []; score = 0; tt = 0; A.score(0); };
  const flap = () => { if (state === 'idle' || state === 'over') { if (state === 'over' && tt < 15) return; reset(); state = 'run'; } vy = -7.4; SFX.play('jump'); }; reset();
  A.on(cv, 'pointerdown', e => { e.preventDefault(); flap(); }); A.on(document, 'keydown', e => { if (alive(cv) && (e.key === ' ' || e.key === 'ArrowUp') && !/INPUT|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); flap(); } });
  A.raf(dt => { const k = dt / 16.7; tt += k; bgx = (bgx + .5 * k) % 360;
    if (state === 'run') { vy += .42 * k; y += vy * k; if (tt % 95 < k) pipes.push({ x: 380, gap: ri(150, 370), s: 0 }); pipes.forEach(p => p.x -= 2.6 * k); pipes = pipes.filter(p => p.x > -60);
      pipes.forEach(p => { if (!p.s && p.x + 50 < 80) { p.s = 1; score++; A.score(score); SFX.play('coin2'); } if (80 + 20 > p.x && 80 - 20 < p.x + 50 && (y - 18 < p.gap - 70 || y + 18 > p.gap + 70)) { state = 'over'; tt = 0; shake = 10; A.end(score); SFX.play('hit'); } });
      if (y > 490 || y < -20) { state = 'over'; tt = 0; shake = 10; A.end(score); SFX.play('hit'); } } else if (state === 'idle') { y = 250 + Math.sin(tt / 12) * 8; } else tt += 0;
    const sx = shake > 0 ? rand(-shake, shake) : 0; shake = Math.max(0, shake - .6 * k); g.save(); g.translate(sx, 0);
    const gr = g.createLinearGradient(0, 0, 0, 520); gr.addColorStop(0, '#7ec8ff'); gr.addColorStop(1, '#d6f0ff'); g.fillStyle = gr; g.fillRect(-10, 0, 380, 520);
    g.fillStyle = '#ffffffcc'; for (let i = 0; i < 4; i++) { const cx = ((i * 140 - bgx * (1 + i * .2)) % 520 + 520) % 520 - 80; g.beginPath(); g.arc(cx, 80 + i * 90, 22, 0, 7); g.arc(cx + 24, 86 + i * 90, 28, 0, 7); g.arc(cx + 50, 80 + i * 90, 20, 0, 7); g.fill(); }
    pipes.forEach(p => { g.fillStyle = '#2fbf71'; g.fillRect(p.x, 0, 50, p.gap - 70); g.fillRect(p.x, p.gap + 70, 50, 520); g.fillStyle = '#1f8a4e'; g.fillRect(p.x - 4, p.gap - 90, 58, 20); g.fillRect(p.x - 4, p.gap + 70, 58, 20); g.fillStyle = '#ffffff40'; g.fillRect(p.x + 6, 0, 6, p.gap - 90); g.fillRect(p.x + 6, p.gap + 90, 6, 520); });
    g.fillStyle = '#c68b59'; g.fillRect(-10, 500, 380, 30); g.fillStyle = '#7ac74f'; g.fillRect(-10, 500, 380, 8);
    g.save(); g.translate(80, y); g.rotate(clamp(vy / 14, -.5, .9)); if (img.complete) g.drawImage(img, -22, -21, 44, 42); else { g.font = '34px serif'; g.fillText('🐱', -18, 12); } g.restore();
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 4; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.strokeText(score, 180, 60); g.fillText(score, 180, 60);
    if (state !== 'run') { g.font = 'bold 22px sans-serif'; const m = state === 'over' ? `Game over — best ${A.best}` : 'tap to start'; g.strokeText(m, 180, 260); g.fillText(m, 180, 260); } g.restore(); });
};

/* ================================================================ CLOVER DASH */
/* endless runner: jump (space / ↑ / tap), double-jump in the air, dodge crates and birds, grab clovers (+10). Speeds up with distance. */
G.dash = (box, A) => {
  box.innerHTML = `<canvas class="game" id="dc" width="520" height="260" tabindex="0" aria-label="clover dash" style="max-width:520px;cursor:pointer"></canvas><p class="mute mono c">space / ↑ / tap to jump · you can jump twice · grab the 🍀</p>`;
  const cv = $('#dc', box), g = cv.getContext('2d'), img = catImg(), GY = 206, PX = 80; let st = 'idle', y, vy, jumps, spd, dist, obs, clv, t, bonus, shake = 0, bgx = 0, next, parts;
  const reset = () => { y = GY; vy = 0; jumps = 0; spd = 4.2; dist = 0; obs = []; clv = []; parts = []; t = 0; bonus = 0; next = 120; A.score(0); };
  const jump = () => { if (st !== 'run') { if (st === 'over' && t < 20) return; reset(); st = 'run'; } if (jumps < 2) { vy = jumps ? -9 : -10.4; jumps++; SFX.play('jump'); for (let i = 0; i < 5; i++) parts.push({ x: PX, y: y + 16, vx: rand(-1.5, 0), vy: rand(-1, 0), l: 1 }); } };
  reset(); A.on(cv, 'pointerdown', e => { e.preventDefault(); jump(); });
  A.on(document, 'keydown', e => { if (alive(cv) && (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w') && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); jump(); } });
  const die = () => { st = 'over'; t = 0; shake = 10; A.end(Math.floor(dist / 10) + bonus); SFX.play('hit'); };
  A.raf(dt => { const k = dt / 16.7; t += k; bgx = (bgx + spd * .25 * k) % 520;
    if (st === 'run') {
      spd = Math.min(11, 4.2 + dist / 1800); dist += spd * k; vy += .55 * k; y += vy * k; if (y >= GY) { y = GY; vy = 0; jumps = 0; }
      next -= spd * k; if (next <= 0) { const r = Math.random(); if (r < .55) obs.push({ x: 560, w: ri(22, 34), h: ri(26, 52), t: 'box' }); else if (r < .8) obs.push({ x: 560, w: 28, h: 24, t: 'bird', y: GY - ri(50, 100) }); else obs.push({ x: 560, w: 24, h: 30, t: 'box' }, { x: 592, w: 24, h: 44, t: 'box' });
        if (Math.random() < .75) clv.push({ x: 560 + ri(90, 190), y: GY - ri(30, 110), ph: rand(0, 6) }); next = ri(190, 320) + spd * 14; }
      obs.forEach(o => o.x -= spd * k); clv.forEach(c => c.x -= spd * k); obs = obs.filter(o => o.x > -60); clv = clv.filter(c => c.x > -30);
      for (const o of obs) { const top = o.t === 'bird' ? o.y : GY - o.h + 16, bot = o.t === 'bird' ? o.y + o.h : GY + 16; if (PX + 13 > o.x + 3 && PX - 13 < o.x + o.w - 3 && y + 15 > top + 2 && y - 15 < bot - 2) { die(); break; } }
      clv = clv.filter(c => { if (Math.abs(PX - c.x) < 24 && Math.abs(y - c.y) < 28) { bonus += 10; SFX.play('coin2'); for (let i = 0; i < 8; i++) parts.push({ x: c.x, y: c.y, vx: rand(-2, 2), vy: rand(-3, 1), l: 1 }); return false; } return true; });
      A.score(Math.floor(dist / 10) + bonus);
    }
    parts.forEach(p => { p.x += p.vx * k; p.y += p.vy * k; p.vy += .12 * k; p.l -= .04 * k; }); parts = parts.filter(p => p.l > 0);
    const sx = shake > 0 ? rand(-shake, shake) : 0; shake = Math.max(0, shake - .6 * k); g.save(); g.translate(sx, 0);
    const gr = g.createLinearGradient(0, 0, 0, 260); gr.addColorStop(0, '#8fd3ff'); gr.addColorStop(1, '#e9f8ff'); g.fillStyle = gr; g.fillRect(-10, 0, 540, 260);
    g.fillStyle = '#b9e8c4'; g.beginPath(); g.moveTo(0, 210); for (let x = 0; x <= 520; x += 20) g.lineTo(x, 150 + Math.sin((x + bgx * .6) / 60) * 22); g.lineTo(520, 210); g.fill();
    g.fillStyle = '#7bc896'; g.beginPath(); g.moveTo(0, 220); for (let x = 0; x <= 520; x += 20) g.lineTo(x, 175 + Math.sin((x + bgx) / 38 + 2) * 14); g.lineTo(520, 220); g.fill();
    g.fillStyle = '#c68b59'; g.fillRect(-10, GY + 17, 540, 50); g.fillStyle = '#5fb04a'; g.fillRect(-10, GY + 17, 540, 8);
    obs.forEach(o => { if (o.t === 'bird') { g.font = '28px serif'; g.fillText('🐦', o.x - 2, o.y + 22); } else { g.fillStyle = '#8a5a35'; g.fillRect(o.x, GY + 16 - o.h, o.w, o.h); g.strokeStyle = '#4b2e17'; g.lineWidth = 3; g.strokeRect(o.x, GY + 16 - o.h, o.w, o.h); g.beginPath(); g.moveTo(o.x, GY + 16 - o.h); g.lineTo(o.x + o.w, GY + 16); g.stroke(); } });
    clv.forEach(c => { c.ph += .08 * k; g.font = '26px serif'; g.fillText('🍀', c.x - 13, c.y + 9 + Math.sin(c.ph) * 4); });
    parts.forEach(p => { g.globalAlpha = Math.max(0, p.l); g.fillStyle = '#2fbf71'; g.fillRect(p.x, p.y, 4, 4); }); g.globalAlpha = 1;
    g.save(); g.translate(PX, y); g.rotate(st === 'run' ? clamp(vy / 22, -.4, .5) : 0); if (img.complete) g.drawImage(img, -19, -18, 38, 36); else { g.font = '30px serif'; g.fillText('🐱', -15, 10); } g.restore();
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 4; g.font = 'bold 30px sans-serif'; g.textAlign = 'left'; const sc = Math.floor(dist / 10) + bonus; g.strokeText(sc, 14, 38); g.fillText(sc, 14, 38);
    if (st !== 'run') { g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; const m = st === 'over' ? `Game over — best ${A.best}` : 'tap / space to run'; g.strokeText(m, 260, 120); g.fillText(m, 260, 120); } g.restore(); });
};

/* ==================================================================== 2048 */
G['2048'] = (box, A) => {
  box.innerHTML = `<div class="btns"><button class="btn pri" id="nw">↺ new game</button><button class="btn" id="un">↶ undo</button></div><div class="g2048" id="gb" tabindex="0" aria-label="2048 board"></div><p class="mute mono c">arrows / WASD / swipe</p>`;
  let b, score, prev = null, over = false, won = false; const gb = $('#gb', box);
  const empty = () => Array.from({ length: 4 }, () => Array(4).fill(0));
  const add = () => { const e = []; b.forEach((r, y) => r.forEach((v, x) => !v && e.push([x, y]))); if (!e.length) return; const [x, y] = pick(e); b[y][x] = Math.random() < .9 ? 2 : 4; return [x, y]; };
  const draw = (nw) => { gb.innerHTML = b.map((r, y) => r.map((v, x) => `<div class="t t${v} ${nw && nw[0] === x && nw[1] === y ? 'pop' : ''}">${v || ''}</div>`).join('')).join(''); };
  const newGame = () => { b = empty(); score = 0; over = false; won = false; prev = null; add(); add(); A.score(0); draw(); };
  const slide = row => { const r = row.filter(x => x); let gain = 0; for (let i = 0; i < r.length - 1; i++) if (r[i] === r[i + 1]) { r[i] *= 2; gain += r[i]; r.splice(i + 1, 1); } while (r.length < 4) r.push(0); return [r, gain]; };
  const move = d => { if (over) return; const old = JSON.stringify(b), keep = [JSON.stringify(b), score]; let gain = 0; const nb = empty();
    for (let i = 0; i < 4; i++) { let line = []; for (let j = 0; j < 4; j++) line.push(d === 'left' ? b[i][j] : d === 'right' ? b[i][3 - j] : d === 'up' ? b[j][i] : b[3 - j][i]); const [r, g2] = slide(line); gain += g2; for (let j = 0; j < 4; j++) { if (d === 'left') nb[i][j] = r[j]; else if (d === 'right') nb[i][3 - j] = r[j]; else if (d === 'up') nb[j][i] = r[j]; else nb[3 - j][i] = r[j]; } }
    if (JSON.stringify(nb) === old) { SFX.play('hover'); return; } prev = keep; b = nb; score += gain; A.score(score); SFX.play(gain ? 'coin2' : 'tick'); const n = add(); draw(n);
    if (!won && b.some(r => r.includes(2048))) { won = true; SFX.play('win'); FX.burst(); toast('🎉 2048! Keep going!'); }
    const can = b.some((r, y) => r.some((v, x) => !v || (x < 3 && v === r[x + 1]) || (y < 3 && v === b[y + 1][x]))); if (!can) { over = true; A.end(score); SFX.play('lose'); toast('No moves left!'); } };
  A.on(document, 'keydown', e => { if (!alive(gb) || /INPUT|SELECT/.test(document.activeElement.tagName)) return; const m = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down', a: 'left', d: 'right', w: 'up', s: 'down' }[e.key]; if (m) { e.preventDefault(); move(m); } });
  let tx, ty; A.on(gb, 'touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true }); A.on(gb, 'touchmove', e => e.preventDefault(), { passive: false }); A.on(gb, 'touchend', e => { const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.max(Math.abs(dx), Math.abs(dy)) > 24) move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up')); }, { passive: true });
  $('#nw', box).onclick = () => { newGame(); SFX.play('select'); }; $('#un', box).onclick = () => { if (prev) { b = JSON.parse(prev[0]); score = prev[1]; prev = null; over = false; A.score(score); draw(); } }; newGame();
};

/* ================================================================ MINESWEEPER */
G.minesweeper = (box, A) => {
  box.innerHTML = `<div class="row"><select id="ml" style="width:auto" aria-label="difficulty"><option value="9,9,10">easy 9×9</option><option value="12,12,24">medium 12×12</option><option value="16,16,40">hard 16×16</option></select><button class="btn pri" id="mn">↺ new</button><button class="btn" id="mf">🚩 flag mode: off</button><span class="mono">💣 <b id="mc">0</b> · ⏱ <b id="mt">0</b>s</span></div><div class="mines" id="mg" role="grid"></div><p class="mute mono c">click = reveal · right-click or long-press = flag · first click is always safe</p>`;
  let W, H, M, cells, state, flags, t0, flagMode = false, timer; const mg = $('#mg', box);
  const nbrs = (x, y) => { const o = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && y + dy >= 0 && x + dx < W && y + dy < H) o.push([x + dx, y + dy]); return o; };
  const init = () => { [W, H, M] = $('#ml', box).value.split(',').map(Number); cells = Array.from({ length: H }, () => Array.from({ length: W }, () => ({ m: 0, r: 0, f: 0, n: 0 }))); state = 'ready'; flags = 0; clearInterval(timer); $('#mt', box).textContent = 0; $('#mc', box).textContent = M; A.score(0); mg.style.setProperty('--w', W); draw(); };
  const place = (sx, sy) => { let n = 0; while (n < M) { const x = ri(0, W - 1), y = ri(0, H - 1); if (cells[y][x].m || (Math.abs(x - sx) < 2 && Math.abs(y - sy) < 2)) continue; cells[y][x].m = 1; n++; } for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) cells[y][x].n = nbrs(x, y).filter(([a, b]) => cells[b][a].m).length; state = 'run'; t0 = Date.now(); timer = setInterval(() => { if (!alive(mg)) { clearInterval(timer); return; } $('#mt', box).textContent = Math.floor((Date.now() - t0) / 1000); }, 500); };
  const draw = () => { mg.innerHTML = cells.map((row, y) => row.map((c, x) => `<button class="mc ${c.r ? 'o' : ''} n${c.n}" data-x="${x}" data-y="${y}" aria-label="cell ${x + 1},${y + 1}">${c.r ? (c.m ? '💣' : c.n || '') : c.f ? '🚩' : ''}</button>`).join('')).join(''); };
  const reveal = (x, y) => { const c = cells[y][x]; if (c.r || c.f) return; c.r = 1; if (c.m) return; if (!c.n) nbrs(x, y).forEach(([a, b]) => reveal(a, b)); };
  const lose = () => { state = 'over'; clearInterval(timer); cells.forEach(r => r.forEach(c => { if (c.m) c.r = 1; })); draw(); SFX.play('boom'); toast('💥 Boom!'); }; const checkWin = () => { if (cells.every(r => r.every(c => c.m || c.r))) { state = 'over'; clearInterval(timer); const s = Math.floor((Date.now() - t0) / 1000); A.score(s); A.end(s); SFX.play('win'); FX.burst(); toast(`🎉 Cleared in ${s}s`); } };
  const act = (x, y, flag) => { if (state === 'over') return; const c = cells[y][x]; if (flag || flagMode) { if (c.r) return; c.f ^= 1; flags += c.f ? 1 : -1; $('#mc', box).textContent = M - flags; SFX.play('tick'); draw(); return; } if (c.f || c.r) return; if (state === 'ready') place(x, y); reveal(x, y); SFX.play(c.m ? 'boom' : 'pop'); draw(); if (c.m) lose(); else checkWin(); };
  let press = null; mg.addEventListener('pointerdown', e => { const b = e.target.closest('.mc'); if (!b) return; press = { b, t: setTimeout(() => { press.long = 1; act(+b.dataset.x, +b.dataset.y, true); }, 450) }; }); mg.addEventListener('pointerup', e => { if (!press) return; clearTimeout(press.t); const b = e.target.closest('.mc'); if (b && b === press.b && !press.long && e.button === 0) act(+b.dataset.x, +b.dataset.y, false); press = null; }); mg.addEventListener('pointerleave', () => { if (press) { clearTimeout(press.t); press = null; } }); mg.addEventListener('contextmenu', e => { e.preventDefault(); const b = e.target.closest('.mc'); if (b) act(+b.dataset.x, +b.dataset.y, true); });
  $('#mn', box).onclick = () => { init(); SFX.play('select'); }; $('#ml', box).onchange = init; $('#mf', box).onclick = e => { flagMode = !flagMode; e.target.textContent = '🚩 flag mode: ' + (flagMode ? 'on' : 'off'); e.target.classList.toggle('on', flagMode); }; A.stop(() => clearInterval(timer)); init();
};

/* ===================================================================== TETRIS */
G.tetris = (box, A) => {
  box.innerHTML = `<div class="tet"><canvas class="game" id="tc" width="240" height="480" tabindex="0" aria-label="tetris"></canvas><div class="tside"><div class="mono">next</div><canvas id="tn" width="96" height="96" class="game" style="width:96px"></canvas><div class="mono">lines <b id="tl">0</b></div><div class="mono">level <b id="tv">1</b></div><button class="btn pri" id="ts">▶ start</button><button class="btn" id="tp">⏸</button></div></div><p class="mute mono c">← → move · ↑ rotate · ↓ soft drop · space hard drop · P pause</p>`;
  const cv = $('#tc', box), g = cv.getContext('2d'), nc = $('#tn', box).getContext('2d'), C = 10, R = 20, Z = 24;
  const SH = { I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]], O: [[1, 1], [1, 1]], T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]], S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]], Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]], J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]], L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]] };
  const COL = { I: '#35f0c4', O: '#ffd23f', T: '#c9a7ff', S: '#2fbf71', Z: '#e5484d', J: '#3aa0ff', L: '#ff9f1c' }; let grid, cur, nxt, score, lines, level, state = 'idle', acc = 0, bag = [];
  const take = () => { if (!bag.length) bag = Object.keys(SH).sort(() => Math.random() - .5); const k = bag.pop(); return { k, m: SH[k].map(r => r.slice()), x: Math.floor((C - SH[k][0].length) / 2), y: 0 }; };
  const rot = m => m[0].map((_, i) => m.map(r => r[i]).reverse());
  const hit = (p, dx = 0, dy = 0, m = p.m) => m.some((r, y) => r.some((v, x) => v && (p.x + x + dx < 0 || p.x + x + dx >= C || p.y + y + dy >= R || (p.y + y + dy >= 0 && grid[p.y + y + dy][p.x + x + dx]))));
  const reset = () => { grid = Array.from({ length: R }, () => Array(C).fill(0)); score = 0; lines = 0; level = 1; bag = []; cur = take(); nxt = take(); A.score(0); $('#tl', box).textContent = 0; $('#tv', box).textContent = 1; acc = 0; };
  const lock = () => { cur.m.forEach((r, y) => r.forEach((v, x) => { if (v && cur.y + y >= 0) grid[cur.y + y][cur.x + x] = cur.k; })); let n = 0; for (let y = R - 1; y >= 0; y--) if (grid[y].every(Boolean)) { grid.splice(y, 1); grid.unshift(Array(C).fill(0)); n++; y++; } if (n) { lines += n; score += [0, 100, 300, 500, 800][n] * level; level = Math.floor(lines / 10) + 1; SFX.play(n === 4 ? 'levelup' : 'coin2'); if (n === 4) FX.burst(); $('#tl', box).textContent = lines; $('#tv', box).textContent = level; } else SFX.play('tick'); A.score(score); cur = nxt; nxt = take(); if (hit(cur)) { state = 'over'; A.end(score); SFX.play('lose'); } };
  const move = dx => { if (state === 'run' && !hit(cur, dx, 0)) { cur.x += dx; SFX.play('hover'); } }, soft = () => { if (state !== 'run') return; if (!hit(cur, 0, 1)) { cur.y++; score++; A.score(score); } else lock(); }, drop = () => { if (state !== 'run') return; let n = 0; while (!hit(cur, 0, 1)) { cur.y++; n++; } score += n * 2; A.score(score); lock(); SFX.play('hit'); };
  const rotate = () => { if (state !== 'run') return; const m = rot(cur.m); for (const k of [0, -1, 1, -2, 2]) if (!hit(cur, k, 0, m)) { cur.m = m; cur.x += k; SFX.play('blip'); return; } };
  const start = () => { reset(); state = 'run'; SFX.play('select'); }; const pause = () => { if (state === 'run') state = 'pause'; else if (state === 'pause') state = 'run'; };
  A.on(document, 'keydown', e => { if (!alive(cv) || /INPUT|SELECT/.test(document.activeElement.tagName)) return; const k = e.key; if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(k)) e.preventDefault(); if (k === 'ArrowLeft') move(-1); else if (k === 'ArrowRight') move(1); else if (k === 'ArrowUp' || k === 'x') rotate(); else if (k === 'ArrowDown') soft(); else if (k === ' ') { state === 'idle' || state === 'over' ? start() : drop(); } else if (k === 'p') pause(); });
  dpad(box, k => { if (k === 'left') move(-1); else if (k === 'right') move(1); else if (k === 'up') rotate(); else drop(); }, '<button data-k="down" aria-label="drop" style="grid-column:2;grid-row:3">⤓</button>'); $('#ts', box).onclick = start; $('#tp', box).onclick = pause;
  const cell = (c, x, y, z, k, a = 1) => { c.globalAlpha = a; c.fillStyle = COL[k]; c.fillRect(x * z + 1, y * z + 1, z - 2, z - 2); c.fillStyle = '#ffffff55'; c.fillRect(x * z + 1, y * z + 1, z - 2, 4); c.fillStyle = '#00000040'; c.fillRect(x * z + 1, y * z + z - 5, z - 2, 4); c.globalAlpha = 1; };
  reset(); A.raf(dt => { if (state === 'run') { acc += dt; const iv = Math.max(80, 800 - (level - 1) * 70); if (acc > iv) { acc = 0; if (!hit(cur, 0, 1)) cur.y++; else lock(); } }
    g.fillStyle = '#0a0c12'; g.fillRect(0, 0, 240, 480); g.strokeStyle = '#ffffff0d'; for (let x = 0; x <= C; x++) { g.beginPath(); g.moveTo(x * Z, 0); g.lineTo(x * Z, 480); g.stroke(); } for (let y = 0; y <= R; y++) { g.beginPath(); g.moveTo(0, y * Z); g.lineTo(240, y * Z); g.stroke(); }
    grid.forEach((r, y) => r.forEach((v, x) => v && cell(g, x, y, Z, v)));
    if (state !== 'idle') { let gy = 0; while (!hit(cur, 0, gy + 1)) gy++; cur.m.forEach((r, y) => r.forEach((v, x) => v && cell(g, cur.x + x, cur.y + y + gy, Z, cur.k, .22))); cur.m.forEach((r, y) => r.forEach((v, x) => v && cur.y + y >= 0 && cell(g, cur.x + x, cur.y + y, Z, cur.k))); }
    nc.fillStyle = '#0a0c12'; nc.fillRect(0, 0, 96, 96); nxt && nxt.m.forEach((r, y) => r.forEach((v, x) => v && cell(nc, x + 1 + (4 - nxt.m.length) / 2, y + 1 + (4 - nxt.m.length) / 2, 20, nxt.k)));
    if (state !== 'run') { g.fillStyle = '#000b'; g.fillRect(0, 0, 240, 480); g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 26px sans-serif'; g.fillText(state === 'over' ? 'GAME OVER' : state === 'pause' ? 'PAUSED' : '🧊 TETRIS', 120, 220); g.font = '14px sans-serif'; g.fillText(state === 'over' ? `score ${score} · space to retry` : state === 'pause' ? 'press P' : 'press start / space', 120, 250); } });
};

/* ===================================================================== SIMON */
G.simon = (box, A) => {
  box.innerHTML = `<div class="simon" id="sm">${[['#e5484d', 262], ['#3aa0ff', 330], ['#ffd23f', 392], ['#2fbf71', 523]].map(([c, f], i) => `<button class="sp" data-i="${i}" style="--c:${c}" aria-label="pad ${i + 1}"></button>`).join('')}<div class="sc" id="sc">tap start</div></div><div class="btns c"><button class="btn pri" id="ss">▶ start</button></div>`;
  const F = [262, 330, 392, 523]; let seq = [], pos = 0, state = 'idle'; const pads = $$('.sp', box), msg = $('#sc', box);
  const flash = async i => { pads[i].classList.add('lit'); SFX.tone(F[i], .3, 'sine', .22); await sleep(320); pads[i].classList.remove('lit'); await sleep(110); };
  const play = async () => { state = 'show'; msg.textContent = 'watch…'; await sleep(500); for (const i of seq) { if (!alive(msg)) return; await flash(i); } state = 'input'; pos = 0; msg.textContent = 'your turn'; };
  const next = () => { seq.push(ri(0, 3)); A.score(seq.length - 1); play(); };
  box.addEventListener('pointerdown', async e => { const p = e.target.closest('.sp'); if (!p || state !== 'input') return; const i = +p.dataset.i; p.classList.add('lit'); SFX.tone(F[i], .3, 'sine', .22); setTimeout(() => p.classList.remove('lit'), 200); if (seq[pos] !== i) { state = 'over'; SFX.play('lose'); msg.textContent = `game over · ${seq.length - 1}`; A.end(seq.length - 1); return; } pos++; if (pos === seq.length) { state = 'wait'; msg.textContent = '✔'; SFX.play('coin2'); await sleep(600); if (alive(msg)) next(); } });
  $('#ss', box).onclick = () => { seq = []; next(); SFX.play('select'); };
};

/* =================================================================== MEMORY */
G.memo = (box, A) => {
  box.innerHTML = `<div class="row"><select id="mz" style="width:auto" aria-label="size"><option value="8">4×4 (8 pairs)</option><option value="12">6×4 (12 pairs)</option></select><button class="btn pri" id="mr">new game</button><span class="mono">moves <b id="mv">0</b> · ⏱ <b id="mt">0</b>s</span></div><div class="memo" id="mg"></div>`;
  let first = null, lock = false, moves = 0, found = 0, pairs = 8, t0 = 0, timer; const mg = $('#mg', box);
  const E = ['🐱', '💾', '🔌', '🎧', '🌸', '👾', '☕', '🐾', '🍀', '⭐', '🌙', '🎮', '🍙', '🧩', '🔥', '🎲'];
  const nw = () => { pairs = +$('#mz', box).value; const em = E.slice().sort(() => Math.random() - .5).slice(0, pairs), d = em.flatMap(x => [x, x]).sort(() => Math.random() - .5); moves = 0; found = 0; first = null; lock = false; t0 = 0; clearInterval(timer); $('#mv', box).textContent = 0; $('#mt', box).textContent = 0; A.score(0); mg.style.setProperty('--cols', pairs === 8 ? 4 : 6); mg.innerHTML = d.map((x, i) => `<button data-v="${x}" aria-label="card ${i + 1}">?</button>`).join(''); };
  mg.onclick = async e => { const c = e.target.closest('button'); if (!c || lock || c.classList.contains('f') || c.classList.contains('m')) return; if (!t0) { t0 = Date.now(); timer = setInterval(() => { if (!alive(mg)) { clearInterval(timer); return; } $('#mt', box).textContent = Math.floor((Date.now() - t0) / 1000); }, 500); } c.classList.add('f'); c.textContent = c.dataset.v; SFX.play('pop'); if (!first) { first = c; return; } moves++; $('#mv', box).textContent = moves; A.score(moves); lock = true;
    if (first.dataset.v === c.dataset.v) { first.className = c.className = 'm'; SFX.play('coin'); first = null; lock = false; if (++found === pairs) { clearInterval(timer); SFX.play('win'); FX.burst(); A.end(moves); } } else { await sleep(650); first.classList.remove('f'); first.textContent = '?'; c.classList.remove('f'); c.textContent = '?'; first = null; lock = false; } };
  $('#mr', box).onclick = () => { nw(); SFX.play('select'); }; $('#mz', box).onchange = nw; A.stop(() => clearInterval(timer)); nw();
};

/* ================================================================ WHACK-A-CLOVER */
G.whack = (box, A) => {
  box.innerHTML = `<div class="row"><button class="btn pri" id="ws">▶ start (30s)</button><span class="mono">⏱ <b id="wt">30</b>s</span></div><div class="holes" id="wh">${Array.from({ length: 9 }, (_, i) => `<button class="hole" data-i="${i}" aria-label="hole ${i + 1}"><span></span></button>`).join('')}</div><p class="mute mono c">🍀 +1 · ✨🍀 golden +5 · 🐱 oops −3</p>`;
  let score = 0, left = 0, run = false, iv, pop; const holes = $$('.hole', box);
  const spawn = () => { if (!run) return; holes.forEach(h2 => { h2.className = 'hole'; h2.firstChild.textContent = ''; delete h2.dataset.k; }); const n = Math.random() < .35 ? 2 : 1; for (let k = 0; k < n; k++) { const h2 = pick(holes), r = Math.random(), kind = r < .12 ? 'gold' : r < .24 ? 'cat' : 'clover'; h2.className = 'hole up ' + kind; h2.firstChild.textContent = { gold: '✨🍀', cat: '🐱', clover: '🍀' }[kind]; h2.dataset.k = kind; } pop = setTimeout(spawn, rand(500, 850) - Math.min(250, score * 4)); };
  box.addEventListener('pointerdown', e => { const h2 = e.target.closest('.hole'); if (!h2 || !run || !h2.dataset.k) return; const k = h2.dataset.k; delete h2.dataset.k; h2.classList.remove('up'); h2.classList.add('hit'); score += k === 'gold' ? 5 : k === 'cat' ? -3 : 1; score = Math.max(0, score); A.score(score); SFX.play(k === 'cat' ? 'err' : k === 'gold' ? 'clover' : 'coin2'); });
  $('#ws', box).onclick = () => { clearInterval(iv); clearTimeout(pop); score = 0; left = 30; run = true; A.score(0); $('#wt', box).textContent = 30; SFX.play('select'); spawn(); iv = setInterval(() => { if (!alive(box)) { clearInterval(iv); return; } left--; $('#wt', box).textContent = left; if (left <= 0) { clearInterval(iv); clearTimeout(pop); run = false; holes.forEach(h2 => { h2.className = 'hole'; h2.firstChild.textContent = ''; }); A.end(score); SFX.play('ok'); toast(`⏱ Time! You scored ${score}`); } }, 1000); };
  A.stop(() => { clearInterval(iv); clearTimeout(pop); run = false; });
};

/* ====================================================================== PONG */
G.pong = (box, A) => {
  box.innerHTML = `<div class="row"><select id="pd" style="width:auto" aria-label="difficulty"><option value="2.4">easy</option><option value="3.4" selected>normal</option><option value="4.6">hard</option></select><button class="btn pri" id="pg">▶ serve</button><span class="mono">you <b id="ps">0</b> : <b id="as">0</b> cpu · first to 7</span></div><canvas class="game" id="pc" width="480" height="320" aria-label="pong"></canvas><p class="mute mono c">mouse / touch / W S / ↑ ↓ · best = longest win streak</p>`;
  const cv = $('#pc', box), g = cv.getContext('2d'); let py = 130, ay = 130, bx = 240, by = 160, vx = 0, vy = 0, ps = 0, as = 0, run = false, up = 0, dn = 0, streak = store.get('pongstreak', 0); const draw = m => { g.fillStyle = '#0a0a0c'; g.fillRect(0, 0, 480, 320); g.fillStyle = '#ffffff30'; for (let y = 0; y < 320; y += 20) g.fillRect(238, y, 4, 10); g.fillStyle = '#ff7aa8'; g.fillRect(12, py, 10, 60); g.fillStyle = '#3aa0ff'; g.fillRect(458, ay, 10, 60); g.fillStyle = '#fff'; g.fillRect(bx - 5, by - 5, 10, 10); if (m) { g.font = '22px monospace'; g.textAlign = 'center'; g.fillText(m, 240, 160); g.textAlign = 'left'; } };
  const serve = d => { bx = 240; by = 160; vx = 4 * d; vy = rand(-2.5, 2.5); run = true; };
  A.raf(dt => { if (!run) return; const k = dt / 16.7, sp = +$('#pd', box).value; py = clamp(py + (dn - up) * 6 * k, 0, 260); ay += clamp((by - 30 - ay) * .12, -sp, sp) * k; bx += vx * k; by += vy * k; if (by < 5 || by > 315) { vy = -vy; by = clamp(by, 5, 315); SFX.play('hover'); }
    if (bx < 27 && bx > 12 && by > py - 5 && by < py + 65 && vx < 0) { vx = Math.abs(vx) * 1.06; vy += (by - (py + 30)) * .12; SFX.play('click'); } if (bx > 453 && bx < 468 && by > ay - 5 && by < ay + 65 && vx > 0) { vx = -Math.abs(vx) * 1.04; vy += (by - (ay + 30)) * .1; SFX.play('click'); }
    if (bx < 0 || bx > 480) { bx < 0 ? as++ : ps++; $('#ps', box).textContent = ps; $('#as', box).textContent = as; SFX.play(bx < 0 ? 'err' : 'coin'); run = false; if (ps >= 7 || as >= 7) { const win = ps >= 7; if (win) { streak++; store.set('pongstreak', streak); A.score(streak); A.end(streak); FX.burst(); } else { streak = 0; store.set('pongstreak', 0); A.score(0); } draw(win ? 'YOU WIN!' : 'CPU WINS'); ps = as = 0; return; } draw('serve again'); return; } draw(); });
  const mv = e => { const r = cv.getBoundingClientRect(); py = clamp((e.clientY - r.top) / r.height * 320 - 30, 0, 260); }; A.on(cv, 'pointermove', mv); A.on(cv, 'touchmove', e => { e.preventDefault(); mv(e.touches[0]); }, { passive: false });
  A.on(document, 'keydown', e => { if (!alive(cv)) return; if (e.key === 'ArrowUp' || e.key === 'w') { up = 1; e.preventDefault(); } if (e.key === 'ArrowDown' || e.key === 's') { dn = 1; e.preventDefault(); } }); A.on(document, 'keyup', e => { if (e.key === 'ArrowUp' || e.key === 'w') up = 0; if (e.key === 'ArrowDown' || e.key === 's') dn = 0; });
  $('#pg', box).onclick = () => { if (!run) serve(Math.random() < .5 ? 1 : -1); }; draw('press serve'); A.score(streak);
};

/* ================================================================ TYPING TEST */
G.type = (box, A) => {
  const SENT = ['the quick brown fox jumps over the lazy dog', 'a four leaf clover brings good luck to those who find it', 'pull up resistors keep floating pins calm', 'the esp32 has wifi bluetooth and strong opinions', 'every cat is a very small slow computer', 'turn it off and on again then blame the cable', 'lofi beats and a warm cup of tea make everything better', 'one more pixel then i will go to sleep'];
  box.innerHTML = `<p class="mono">time <b id="tt">30</b>s · wpm <b id="tw">0</b> <button class="btn sm pri" id="tr">start</button></p><div class="tylines" id="tl">press start, then type…</div><input type="text" id="tin" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="type here" style="margin-top:8px" disabled>`;
  let t = 30, iv = null, text = '', correct = 0, typed = 0, startAt = 0;
  const show = v => { $('#tl', box).innerHTML = [...text].map((c, i) => `<span class="${i < v.length ? (v[i] === c ? 'ok' : 'bad') : i === v.length ? 'cur' : ''}">${h(c)}</span>`).join(''); };
  const next = () => { text = pick(SENT); $('#tin', box).value = ''; show(''); };
  const end = () => { clearInterval(iv); iv = null; $('#tin', box).disabled = true; const w = Math.round(correct / 5 / ((Date.now() - startAt) / 60000 || 1)), acc = typed ? Math.round(correct / typed * 100) : 100; $('#tl', box).innerHTML = `<b>${w} WPM</b> · accuracy ${acc}%`; A.score(w); A.end(w); SFX.play('ok'); };
  $('#tr', box).onclick = () => { clearInterval(iv); t = 30; correct = typed = 0; $('#tt', box).textContent = t; const i = $('#tin', box); i.disabled = false; i.focus(); next(); startAt = Date.now(); iv = setInterval(() => { if (!alive(i)) { clearInterval(iv); return; } t--; $('#tt', box).textContent = t; const w = Math.round(correct / 5 / ((Date.now() - startAt) / 60000 || 1)); $('#tw', box).textContent = w; A.score(w); if (t <= 0) end(); }, 1000); };
  $('#tin', box).oninput = e => { const v = e.target.value; show(v); typed++; if (v[v.length - 1] === text[v.length - 1]) correct++; if (v.length >= text.length) next(); else SFX.play('type'); };
  A.stop(() => clearInterval(iv));
};

/* =============================================================== TIC-TAC-TOE */
G.ttt = (box, A) => {
  const rec = () => store.get('ttt', { w: 0, d: 0, l: 0 });
  box.innerHTML = `<p class="mono c">you ❌ · cpu ⭕ — wins <b id="w1">${rec().w}</b> · draws <b id="w2">${rec().d}</b> · losses <b id="w3">${rec().l}</b></p><div class="ttt" id="tg"></div><div class="btns c"><button class="btn" id="tn">new game</button><button class="btn" id="tf">cpu goes first</button></div><p class="c mute" id="tm"></p>`;
  let B, over; const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const win = bd => { for (const l of L) if (bd[l[0]] && bd[l[0]] === bd[l[1]] && bd[l[1]] === bd[l[2]]) return bd[l[0]]; return bd.every(Boolean) ? 'D' : null; };
  const mm = (bd, p) => { const w = win(bd); if (w) return w === 'O' ? 1 : w === 'X' ? -1 : 0; let best = p === 'O' ? -2 : 2; for (let i = 0; i < 9; i++) if (!bd[i]) { bd[i] = p; const s = mm(bd, p === 'O' ? 'X' : 'O'); bd[i] = null; best = p === 'O' ? Math.max(best, s) : Math.min(best, s); } return best; };
  const draw = () => { $('#tg', box).innerHTML = B.map((c, i) => `<button data-i="${i}" aria-label="cell ${i + 1}">${c === 'X' ? '❌' : c === 'O' ? '⭕' : ''}</button>`).join(''); };
  const cpu = () => { let bm = -1, bs = -2; for (let k = 0; k < 9; k++) if (!B[k]) { B[k] = 'O'; const s = mm(B, 'X'); B[k] = null; if (s > bs) { bs = s; bm = k; } } B[bm] = 'O'; };
  const fin = w => { over = true; const r = rec(), k = w === 'X' ? 'w' : w === 'O' ? 'l' : 'd'; r[k]++; store.set('ttt', r); $('#w1', box).textContent = r.w; $('#w2', box).textContent = r.d; $('#w3', box).textContent = r.l; A.score(r.w); A.end(r.w); $('#tm', box).textContent = w === 'X' ? 'You win?! (that should be impossible) 🎉' : w === 'O' ? 'CPU wins. Minimax is unbeaten. 😼' : 'Draw — the best you can do!'; SFX.play(w === 'O' ? 'err' : 'ok'); };
  const reset = f => { B = Array(9).fill(null); over = false; $('#tm', box).textContent = ''; if (f) cpu(); draw(); }; reset();
  $('#tn', box).onclick = () => reset(false); $('#tf', box).onclick = () => reset(true);
  $('#tg', box).onclick = e => { const i = e.target.closest('[data-i]')?.dataset.i; if (i == null || over || B[i]) return; B[i] = 'X'; SFX.play('pop'); let w = win(B); if (w) { draw(); return fin(w); } cpu(); draw(); w = win(B); if (w) fin(w); else SFX.play('hover'); };
};

/* ===================================================================== PING */
G.ping = (box, A) => {
  box.innerHTML = `<p>Click the box the instant it turns <b style="color:var(--ok)">green</b>. Lower ms = lower ping 😎</p><div id="pbx" class="big" role="button" tabindex="0" style="background:#333;color:#fff;border:3px solid var(--line);border-radius:12px;min-height:200px;display:grid;place-items:center;cursor:pointer;user-select:none">click to start</div><div class="mono c" id="ph"></div>`;
  const bx = $('#pbx', box); let st = 0, to, t0; const hist = [];
  const go = () => { if (st === 0) { st = 1; bx.style.background = '#a22'; bx.textContent = 'wait…'; to = setTimeout(() => { st = 2; t0 = performance.now(); bx.style.background = '#1c9b4f'; bx.textContent = 'NOW!'; }, rand(1200, 4000)); } else if (st === 1) { clearTimeout(to); st = 0; bx.style.background = '#333'; bx.textContent = 'too early! click to retry'; SFX.play('err'); } else { const ms = Math.round(performance.now() - t0); st = 0; bx.style.background = '#333'; bx.textContent = `${ms} ms ${ms < 200 ? '⚡' : ms < 300 ? '👍' : '🐢'} — click to retry`; SFX.play('ok'); hist.unshift(ms); A.score(ms); A.end(ms); $('#ph', box).textContent = 'recent: ' + hist.slice(0, 6).join(' · ') + ' ms'; } };
  bx.onclick = go; bx.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }; A.stop(() => clearTimeout(to));
};

/* ================================================================ CATCH THE CAT */
G.cat = (box, A) => {
  box.innerHTML = `<div class="row"><button class="btn pri" id="cg">▶ start (20s)</button><span class="mono">⏱ <b id="ct">20</b>s</span></div><div id="ca" class="catarea" aria-label="catch the cat area"></div>`;
  const ca = $('#ca', box); let sc = 0, tl = 0, iv, mv; const im = Cat.face(Cat.my());
  const place = c => { c.style.left = rand(0, 82) + '%'; c.style.top = rand(0, 72) + '%'; };
  $('#cg', box).onclick = () => { clearInterval(iv); clearInterval(mv); sc = 0; tl = 20; A.score(0); $('#ct', box).textContent = 20; ca.innerHTML = ''; const c = document.createElement('button'); c.className = 'catb'; c.innerHTML = im; c.setAttribute('aria-label', 'catch the cat'); place(c); c.onpointerdown = e => { e.preventDefault(); if (tl <= 0) return; sc++; A.score(sc); SFX.meow(); place(c); }; ca.appendChild(c); SFX.play('select');
    mv = setInterval(() => place(c), Math.max(450, 900 - sc * 15)); iv = setInterval(() => { if (!alive(ca)) { clearInterval(iv); clearInterval(mv); return; } tl--; $('#ct', box).textContent = tl; if (tl <= 0) { clearInterval(iv); clearInterval(mv); ca.innerHTML = `<div class="big">time! ${sc} cats 🐾</div>`; SFX.play('ok'); A.end(sc); } }, 1000); };
  A.stop(() => { clearInterval(iv); clearInterval(mv); });
};
})();
