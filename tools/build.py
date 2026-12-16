#!/usr/bin/env python3
"""Regenerates every .html page, nav.js, manifest.webmanifest and sw.js from the PAGES list below.
Run from the repo root:   python3 tools/build.py        (add.py runs it for you after every change)
Add a page: add a row to PAGES, give it an init function  App.pageInit.<slug>  in assets/js/pages-*.js, run this script."""
import json, os, hashlib, glob, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from icons import sprite, icon as svg
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
NAME = "MyBad_"
DESC = "MyBad_'s hobby website: stories, projects, gallery, lofi radio, arcade games, hobby hub, lucky clovers and a very silly Chaos Lab."
# slug, nav label, icon, title, h1, intro
PAGES = [
 ("index","Home","🏠","Home","",""),
 ("about","About","🙋","About","About me","Who, what, and which microcontroller."),
 ("stories","Stories","📖","Stories","Stories","PDFs you can read right here, with the original download."),
 ("works","Projects","🔧","Projects","Projects","Hobby builds with specs and parts lists. Click a card."),
 ("gallery","Gallery","🖼️","Gallery","Gallery","Pictures, art and build photos."),
 ("videos","Videos","🎬","Videos","Videos","Demos and build logs."),
 ("hub","Hobby Hub","🧩","Hobby Hub","Hobby Hub","Level up your hobbies, track habits, goals, shelves and mood."),
 ("games","Arcade","🎮","Arcade","Arcade","15 mini-games. High scores are saved in your browser."),
 ("music","Lofi Radio","🎵","Lofi Radio","Lofi radio","12 generated tracks, an ambience mixer, a beat maker and a piano."),
 ("lab","Chaos Lab","🧪","Chaos Lab","The Chaos Lab","Toys, generators, simulations and buttons you should not press."),
 ("lucky","Lucky Corner","🍀","Lucky Corner","Lucky Corner","Hunt four-leaf clovers, crack a fortune cookie, make a wish."),
 ("catmaker","Cat Maker","🐱","Cat Maker","Cat Maker","Design a cat. It becomes the mascot and the walking cat on every page."),
 ("editor","Studio","✏️","Studio","Studio","Notes, pixel art, code lab, kanban, melody maker, ASCII and sketchpad."),
 ("wall","Sticky Wall","📌","Sticky Wall","Sticky Wall","Pin notes and stickers. Share your wall as a link."),
 ("terminal","Terminal","⌨️","Terminal & Mochi","Terminal &amp; Mochi","Ask Mochi the helper cat anything about the site, or use the shell."),
 ("portal","Other Sites","🌐","Other Sites","Other sites","A mini browser that can open any website, plus random cat pictures."),
 ("github","GitHub","🐙","GitHub","GitHub","Repos and my other website."),
 ("links","Links","🔗","Links","Links &amp; buttons","Socials, an 88×31 wall and a button maker."),
 ("log","Dev Log","📝","Dev Log","Dev log","What changed and when. Filled automatically by the Python helper."),
 ("guide","Guide","📘","How-To Guide","How-to guide","How to add pictures, videos, PDFs and projects."),
 ("status","Checklist","✅","Checklist","Site checklist","Missing files, placeholders and browser support."),
 ("settings","Settings","⚙️","Settings","Settings","Themes, wallpapers, sound, effects and your data."),
]
TABICON = {"index":"house","stories":"book-open","works":"wrench","gallery":"image","games":"gamepad-2","music":"music","lab":"flask-conical","lucky":"clover4"}
MAINTABS = ["index","stories","works","gallery","games","music","lab","lucky"]
nav = [[f"{s}.html", l, i] for s,l,i,*_ in PAGES]
open("assets/js/nav.js","w",encoding="utf8").write("window.NAV = "+json.dumps(nav,ensure_ascii=False)+";\n")

def shell(slug, title, icon, h1, intro, body, page=None):
    page = page or slug
    tabs = '<span class="ind" aria-hidden="true"></span>' + "".join(f'<a class="tab" data-f="{s}.html" href="{s}.html">{svg(TABICON[s])}<span>{l}</span></a>' for s,l,i,*_ in PAGES if s in MAINTABS)
    opts = "".join(f'<option value="{s}.html">{i} {l}</option>' for s,l,i,*_ in PAGES)
    head = f"<h1>{h1}</h1><p class=\"mute\">{intro}</p>" if h1 else ""
    return f'''<!doctype html>
<html lang="en" data-theme="gray" data-anim="normal">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{title} · {NAME}.exe</title>
<meta name="description" content="{DESC}">
<meta name="theme-color" content="#050506">
<meta property="og:title" content="{NAME} — {title}"><meta property="og:description" content="{DESC}"><meta property="og:image" content="assets/icons/icon-512.png">
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="assets/icons/favicon.svg" type="image/svg+xml"><link rel="icon" href="assets/icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="assets/icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="{NAME}">
<link rel="preload" href="assets/fonts/bricolage-grotesque.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="assets/css/style.css">
<link rel="stylesheet" href="assets/css/v4.css">
<script>try{{var s=JSON.parse(localStorage.getItem('oreo.settings')||'{{}}');if(s.theme)document.documentElement.dataset.theme=s.theme;if(s.anim)document.documentElement.dataset.anim=s.anim}}catch(e){{}}</script>
</head>
<body data-page="{page}" data-title="{title}">
<a class="skip" id="skiplink" href="#view">Skip to content</a>
{sprite()}
<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter></svg>
<div id="sprog" aria-hidden="true"></div>
<canvas id="bgc" aria-hidden="true"></canvas><canvas id="fx" aria-hidden="true"></canvas>
<div class="os"><div class="win">
 <div class="titlebar"><span class="play">{svg("play")}</span><span class="ttl" id="ttl">{NAME}.exe — {title} (´▽`)♪</span><div class="wbtns" aria-label="window buttons"><button aria-label="shade window" title="shade">{svg("minus")}</button><button aria-label="wide window" title="wide">{svg("square")}</button><button aria-label="close" title="close?">{svg("x")}</button></div></div>
 <nav class="tabs" aria-label="Main">{tabs}<button class="tab menu" data-act="menu" aria-label="Open all pages">{svg("layout-grid")}<span>All pages</span></button></nav>
 <div class="timeline"><span class="tl">Timeline</span><span class="tl" id="scene">Scene 1</span><div class="ruler"><i></i></div><span class="tl" id="zoom">100%</span></div>
 <div class="layout">
  <aside class="side l" aria-label="Profile">
   <a class="pic" href="about.html" aria-label="About me" style="display:block"><img src="assets/img/cat-art.png" alt="Hand-drawn cat with heart-shaped pupils" width="561" height="561"></a>
   <button class="btn sm" data-act="sidemenu" id="sm" aria-label="show more profile info">profile ▾</button>
   <label for="jump" class="sr">Jump to page</label><select id="jump" style="margin-top:10px"><option value="">About Me ▾ (jump to…)</option>{opts}</select>
   <table class="kv"><tr><th>Type</th><th>Info</th></tr><tr><td>name</td><td id="kn"></td></tr><tr><td>id</td><td id="ki"></td></tr><tr><td>prns</td><td id="kp"></td></tr></table>
   <div class="thumbs"><button class="pic" data-act="chaos" title="chaos" aria-label="chaos">{svg("dices","ic lg")}</button><button class="pic" data-act="surprise" title="surprise me" aria-label="surprise me">{svg("sparkles","ic lg")}</button></div>
  </aside>
  <main class="stage pgin" id="view">
   {head}
   <div data-app></div><noscript><p>This site needs JavaScript for its interactive bits. 😿</p></noscript>
  </main>
  <aside class="side r" aria-label="Extras">
   <div class="panel"><div class="pt">Now.txt</div><div class="pb mono" style="font-size:.85rem"><div class="big mono" id="wClock" style="font-size:1.6rem;padding:0">--:--</div><div id="wDate" class="mute"></div><div id="wLuck" style="margin:6px 0"></div>♪ <span id="rnp">press ▶ below</span></div></div>
   <a class="btn pri" id="siteBtn" target="_blank" rel="noopener" style="width:100%">{svg("camera")}<span>My other site</span>{svg("external-link","ic sm")}</a><a class="btn" id="ghBtn" target="_blank" rel="noopener" style="width:100%">{svg("git-branch")}<span>My GitHub</span>{svg("external-link","ic sm")}</a>
   <div class="panel"><div class="pt">Quick keys</div><div class="pb mono" style="font-size:.82rem"><kbd>Ctrl</kbd>+<kbd>K</kbd> actions<br><kbd>Alt</kbd>+<kbd>M</kbd> music<br><kbd>Alt</kbd>+<kbd>D</kbd> doodle<br>type <i>clover</i> 🍀</div></div>
   <button class="btn" data-install data-act="install" style="width:100%">{svg("download")}<span>Install app</span></button>
  </aside>
 </div>
 <footer class="ft"><span>© <span id="yr"></span> {NAME} · made with 💾 + 🐾 + 🍀</span><span><a href="guide.html">guide</a> · <a href="log.html">dev log</a> · <a href="status.html">checklist</a> · <a class="ghl" href="https://github.com/" rel="noopener" target="_blank">github</a></span></footer>
</div></div>
<button id="totop" data-act="top" aria-label="back to top">☘<small>top</small></button>
<div class="dock" role="region" aria-label="Music and tools">
 <button class="btn" data-act="play" aria-label="play music">{svg("play")}</button><button class="btn hmm" data-act="prev" aria-label="previous track">{svg("skip-back")}</button><button class="btn" data-act="next" aria-label="next track">{svg("skip-forward")}</button>
 <span class="np" id="dNp">♪</span><button class="btn" data-act="radio" aria-label="show or hide the floating radio" title="radio">{svg("radio")}</button>
 <button class="btn" data-act="sfx" aria-label="toggle sound effects">{svg("volume-2")}</button><button class="btn" data-act="chaos" aria-label="chaos" title="chaos">{svg("dices")}</button><button class="btn" data-act="doodle" aria-label="doodle on the page" title="doodle">{svg("pencil")}</button><button class="btn hmm" data-act="surprise" aria-label="surprise me" title="random page">{svg("sparkles")}</button><button class="btn hmm" data-act="palette" aria-label="quick actions" title="Ctrl+K">{svg("command")}</button><span class="hmm mono" id="dClock"></span>
</div>
<div class="toasts" id="toasts" aria-live="polite"></div>
<script src="assets/js/nav.js"></script><script src="assets/js/content.js"></script><script src="assets/js/core.js"></script><script src="assets/js/audio.js"></script><script src="assets/js/fx.js"></script><script src="assets/js/pages-a.js"></script><script src="assets/js/pages-b.js"></script><script src="assets/js/pages-lab.js"></script><script src="assets/js/pages-editor.js"></script><script src="assets/js/pages-term.js"></script><script src="assets/js/pages-music.js"></script><script src="assets/js/games.js"></script>
<script>document.getElementById('yr').textContent=new Date().getFullYear();(function(){{var S=window.SITE;if(!S)return;var set=function(i,t){{var e=document.getElementById(i);if(e)e.textContent=t}};set('kn',S.info.name);set('ki',S.info.id);set('kp',S.info.prns)}})();</script>
</body>
</html>
'''
for slug,label,icon,title,h1,intro in PAGES:
    open(f"{slug}.html","w",encoding="utf8").write(shell(slug,title,icon,h1,intro,"",page=("home" if slug=="index" else slug)))
open("404.html","w",encoding="utf8").write(shell("404","Not found","😿","Page not found","That page wandered off. The cat is looking for it.","",page="notfound"))
open("offline.html","w",encoding="utf8").write("<!doctype html><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>Offline</title><body style='font-family:monospace;background:#111;color:#9dffb5;display:grid;place-items:center;min-height:100vh;text-align:center'><div><h1>(｡•́︿•̀｡)</h1><p>You are offline and this page was not cached yet.</p><p><a style='color:#fff' href='index.html'>try home</a></p></div>")
json.dump({"name":f"{NAME} — hobby website","short_name":NAME,"description":DESC,"start_url":"index.html","scope":"./","display":"standalone","orientation":"any","background_color":"#050506","theme_color":"#050506","categories":["entertainment","personal"],
 "icons":[{"src":"assets/icons/icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"},{"src":"assets/icons/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"},{"src":"assets/icons/maskable-512.png","sizes":"512x512","type":"image/png","purpose":"maskable"}],
 "shortcuts":[{"name":"Arcade","url":"games.html"},{"name":"Lofi Radio","url":"music.html"},{"name":"Stories","url":"stories.html"},{"name":"Ask Mochi","url":"terminal.html#mochi"}]},open("manifest.webmanifest","w",encoding="utf8"),indent=1)
core = sorted(glob.glob("*.html") + glob.glob("assets/css/*") + glob.glob("assets/js/*") + glob.glob("assets/icons/*") + glob.glob("assets/fonts/*.woff2") + ["manifest.webmanifest"])
allf = sorted(f for f in glob.glob("**/*", recursive=True) if os.path.isfile(f) and not f.startswith(("tools","inbox",".git")) and f != "sw.js")
h = hashlib.sha1()
for f in allf: h.update(f.encode()); h.update(open(f,"rb").read())
ver = h.hexdigest()[:10]
sw = f'''/* generated by tools/build.py */
const CACHE = "oreo-{ver}";
const PRE = {json.dumps(["./"]+core)};
self.addEventListener("install", e => {{ e.waitUntil(caches.open(CACHE).then(c => Promise.all(PRE.map(u => c.add(u).catch(() => {{}})))).then(() => self.skipWaiting())); }});
self.addEventListener("activate", e => {{ e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())); }});
const put = (r, x) => {{ if (x && x.ok && x.status === 200) {{ const c = x.clone(); caches.open(CACHE).then(ch => ch.put(r, c)); }} return x; }};
self.addEventListener("fetch", e => {{
  const r = e.request, u = new URL(r.url); if (r.method !== "GET" || u.origin !== location.origin) return;
  if (/\\.(mp4|webm|mov|m4v|mp3|ogg|wav)$/i.test(u.pathname) || r.headers.has("range")) return;   // let the browser stream media itself
  if (r.mode === "navigate" || /\\.(js|css|html|json|webmanifest)$/.test(u.pathname)) {{
    e.respondWith(fetch(r).then(x => put(r, x)).catch(() => caches.match(r).then(m => m || (r.mode === "navigate" ? caches.match("offline.html") : Response.error())))); return; }}
  e.respondWith(caches.match(r).then(m => m || fetch(r).then(x => put(r, x)).catch(() => m)));
}});
'''
open("sw.js","w",encoding="utf8").write(sw)
open("robots.txt","w").write("User-agent: *\nAllow: /\n")
open(".nojekyll","w").write("")
print("built", len(PAGES), "pages; cache", ver)
