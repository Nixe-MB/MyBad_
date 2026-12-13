#!/usr/bin/env python3
"""
add.py — add, organise and check pictures, videos, PDF stories, projects and log notes.
It edits assets/js/content.js for you (backup first), copies/resizes files, and WRITES THE DEV LOG AUTOMATICALLY.

  python3 tools/add.py                       friendly menu
  python3 tools/add.py auto                  process everything in inbox/   (sub-folder name = tag)
  python3 tools/add.py image  photo.jpg ...  [--title T] [--tag t] [--note N]
  python3 tools/add.py video  clip.mp4 | https://youtu.be/ID ...
  python3 tools/add.py pdf    story.pdf      [--no-pictures] [--pages] [--to-gallery] [--title T] [--tag a,b]
  python3 tools/add.py work                  asks a few questions, adds a project card
  python3 tools/add.py log "what I did"      [--tag t]
  python3 tools/add.py list                  everything on the site, with numbers
  python3 tools/add.py remove gallery 3      remove by number, id or part of the title (kinds: gallery video story work log)
  python3 tools/add.py retag gallery 3 --tag art
  python3 tools/add.py optimize              shrink big pictures + make missing thumbnails
  python3 tools/add.py check                 what is MISSING / still a placeholder
  python3 tools/add.py guide                 print the how-to guide

-y  skips questions and accepts defaults        --no-log  skips the automatic dev-log line
Optional helpers it uses if installed: Pillow (resize/thumbnails), poppler-utils (pdftotext/pdfimages/pdftoppm),
PyMuPDF (fallback for PDF pictures), ffmpeg (video poster), node (smarter check).   Every change is backed up in tools/.backup/
"""
import os, sys, re, json, shutil, subprocess, datetime, argparse, time, hashlib, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
CONTENT = "assets/js/content.js"
MARK = {"stories": "@@STORIES@@", "works": "@@WORKS@@", "gallery": "@@GALLERY@@", "videos": "@@VIDEOS@@", "devlog": "@@LOG@@"}
KIND = {"gallery": "gallery", "image": "gallery", "picture": "gallery", "pic": "gallery", "video": "videos", "videos": "videos", "story": "stories", "stories": "stories", "pdf": "stories", "work": "works", "works": "works", "project": "works", "log": "devlog", "devlog": "devlog"}
IMG_EXT = {".jpg", ".jpeg", ".png", ".webp", ".gif", ".avif", ".heic", ".heif", ".bmp"}
VID_EXT = {".mp4", ".webm", ".mov", ".m4v"}
YES = False; NOLOG = False
TODAY = datetime.date.today().isoformat()
LOGQ = []   # collected dev-log events, flushed once at the end

def say(*a): print(*a, flush=True)
def which(x): return shutil.which(x)
def slug(s):
    s = re.sub(r"[^a-zA-Z0-9]+", "-", s).strip("-").lower()
    return s or "item"
def nice(stem): return re.sub(r"\s+", " ", re.sub(r"[_\-]+", " ", stem)).strip().title()
def ask(q, default=""):
    if YES: return default
    try: r = input(f"{q}" + (f" [{default}]" if default else "") + ": ").strip()
    except EOFError: r = ""
    return r or default
def yesno(q, default=True):
    if YES: return default
    r = ask(q + (" (Y/n)" if default else " (y/N)"), "").lower()
    return default if not r else r.startswith("y")
def uniq(path):
    base, ext = os.path.splitext(path); i = 2
    while os.path.exists(path): path = f"{base}-{i}{ext}"; i += 1
    return path
def read(): return open(CONTENT, encoding="utf8").read()
def posix(p): return p.replace(os.sep, "/")
def md5(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for ch in iter(lambda: f.read(1 << 16), b""): h.update(ch)
    return h.hexdigest()

def backup():
    os.makedirs("tools/.backup", exist_ok=True)
    shutil.copy(CONTENT, f"tools/.backup/content-{int(time.time()*1000)}.js")

# ---------------------------------------------------------------- content.js editing
def insert(kind, entry, quiet=False):
    """Insert a JS object literal right before the marker for `kind`."""
    txt = read(); m = "/*" + MARK[kind] + "*/"; i = txt.find(m)
    if i < 0:
        say(f"!! marker {m} not found in content.js. Paste this into the '{kind}' list by hand:\n"); say(json.dumps(entry, ensure_ascii=False, indent=2)); return False
    before = txt[:i].rstrip(); comma = "" if before.endswith(("[", ",")) else ","
    backup(); open(CONTENT, "w", encoding="utf8").write(before + comma + "\n    " + json.dumps(entry, ensure_ascii=False) + "\n    " + txt[i:])
    if not quiet:
        shown = dict(entry)
        if "text" in shown: shown["text"] = f"[{len(entry['text'])} paragraphs]"
        say("\n✔ added to content.js — the entry in the website's format:\n    " + json.dumps(shown, ensure_ascii=False, indent=2).replace("\n", "\n    ")[:1500])
    return True

def scan_array(txt, key):
    """Find `key: [ ... ]` and return (start_of_[, end_of_], [(start, end)] top-level {} items)."""
    m = re.search(r"(?m)^\s*" + re.escape(key) + r"\s*:\s*\[", txt)
    if not m: return None
    i = m.end() - 1; depth = 0; items = []; j = i; instr = None; cs = None
    while j < len(txt):
        c = txt[j]
        if instr:
            if c == "\\": j += 1
            elif c == instr: instr = None
        elif txt.startswith("/*", j): j = txt.index("*/", j) + 1
        elif txt.startswith("//", j): j = txt.index("\n", j)
        elif c in "\"'`": instr = c
        elif c in "[{":
            depth += 1
            if c == "{" and depth == 2: cs = j
        elif c in "]}":
            if c == "}" and depth == 2 and cs is not None: items.append((cs, j + 1)); cs = None
            depth -= 1
            if depth == 0: return i, j, items
        j += 1
    return None

def entries(key):
    """(positions, data) of every entry in a list. Data comes from node when available."""
    txt = read(); sc = scan_array(txt, key)
    if not sc: return [], []
    data = None
    if which("node"):
        r = subprocess.run(["node", "-e", f"global.window={{}};require('./{CONTENT}');console.log(JSON.stringify(window.SITE['{key}']))"], capture_output=True, text=True)
        if r.returncode == 0:
            try: data = json.loads(r.stdout)
            except Exception: data = None
    if data is None or len(data) != len(sc[2]): data = [{"t": "(entry %d)" % (k + 1)} for k in range(len(sc[2]))]
    return sc[2], data

def title_of(e): return e.get("title") or e.get("t") or e.get("name") or e.get("id") or "?"
def files_of(e):
    out = set()
    def walk(x):
        if isinstance(x, str) and x.startswith("assets/"): out.add(x)
        elif isinstance(x, list): [walk(i) for i in x]
        elif isinstance(x, dict): [walk(v) for v in x.values()]
    walk(e); return out

def find_entry(kind, q):
    pos, data = entries(kind)
    if not data: return None, None, None
    if q.isdigit() and 1 <= int(q) <= len(data): return int(q) - 1, pos, data
    ql = q.lower(); hits = [i for i, e in enumerate(data) if ql == str(e.get("id", "")).lower() or ql in title_of(e).lower()]
    if len(hits) == 1: return hits[0], pos, data
    if len(hits) > 1: say("More than one match:"); [say(f"  {i+1}. {title_of(data[i])}") for i in hits]
    return None, None, None

# ---------------------------------------------------------------- dev log (automatic)
def queue_log(tag, title, body="", link=""):
    if not NOLOG: LOGQ.append({"tag": tag, "t": title, "body": body, "link": link})

def flush_log():
    if not LOGQ: return
    by = {}
    for e in LOGQ: by.setdefault(e["tag"], []).append(e)
    names = {"picture": ("picture", "pictures", "gallery.html"), "video": ("video", "videos", "videos.html"), "story": ("story", "stories", "stories.html"), "project": ("project", "projects", "works.html")}
    n = len(LOGQ)
    for tag, lst in by.items():
        if tag in names and len(lst) > 2:
            one, many, link = names[tag]; titles = ", ".join(x["t"].split(": ", 1)[-1] for x in lst[:5]) + ("…" if len(lst) > 5 else "")
            insert("devlog", {"d": TODAY, "tag": tag, "t": f"Added {len(lst)} {many}", "body": titles, "link": link}, quiet=True)
        else:
            for x in lst: insert("devlog", {"d": TODAY, "tag": x["tag"], "t": x["t"], "body": x["body"], **({"link": x["link"]} if x["link"] else {})}, quiet=True)
    say(f"📝 dev log updated ({n} note{'s' if n != 1 else ''})"); LOGQ.clear()

# ---------------------------------------------------------------- images
def process_image(path, name, tag_dir="gallery"):
    """Copy/resize an image to assets/img/<tag_dir>/, make a thumbnail. Returns (src, thumb)."""
    ext = os.path.splitext(path)[1].lower(); os.makedirs(f"assets/img/{tag_dir}", exist_ok=True); os.makedirs("assets/img/thumbs", exist_ok=True)
    try:
        try:
            from pillow_heif import register_heif_opener; register_heif_opener()
        except Exception: pass
        from PIL import Image, ImageOps
        im = ImageOps.exif_transpose(Image.open(path))
        if ext == ".gif" and getattr(im, "n_frames", 1) > 1: raise RuntimeError("animated gif kept as is")
        keep_png = ext in (".png", ".gif", ".webp") and ("A" in im.getbands() or im.mode == "P")
        out_ext = ".png" if keep_png else ".jpg"; dest = uniq(f"assets/img/{tag_dir}/{name}{out_ext}")
        big = im.copy(); big.thumbnail((2200, 2200))
        if out_ext == ".jpg": big.convert("RGB").save(dest, quality=86, optimize=True, progressive=True)
        else: big.save(dest, optimize=True)
        th = im.copy(); th.thumbnail((640, 640)); thumb = uniq(f"assets/img/thumbs/{name}.jpg"); th.convert("RGB").save(thumb, quality=80, optimize=True)
        return posix(dest), posix(thumb)
    except Exception as e:
        dest = uniq(f"assets/img/{tag_dir}/{name}{ext}"); shutil.copy(path, dest)
        if "No module" in str(e) or "PIL" in str(e): say("  (install Pillow for auto-resize + thumbnails:  pip install pillow)")
        return posix(dest), ""

def add_image(path, title=None, tag=None, note=None, quiet=False):
    if not os.path.isfile(path): say(f"✘ not found: {path}"); return None
    stem = os.path.splitext(os.path.basename(path))[0]
    title = title or ask("Title", nice(stem)); tag = tag or ask("Tag (e.g. art, build, pets)", "pics"); note = note if note is not None else ask("Caption (optional)", "")
    src, thumb = process_image(path, slug(stem))
    entry = {"t": title, "src": src, "tag": tag, "note": note, "date": TODAY}
    if thumb: entry["thumb"] = thumb
    if not insert("gallery", entry, quiet): return None
    queue_log("picture", f"Added picture: {title}", note, "gallery.html")
    return entry

# ---------------------------------------------------------------- videos
def yt_id(u):
    m = re.search(r"(?:youtu\.be/|v=|/shorts/|/embed/|/live/)([A-Za-z0-9_-]{11})", u)
    return m.group(1) if m else (u if re.fullmatch(r"[A-Za-z0-9_-]{11}", u) else None)

def add_video(src, title=None, tag=None, note=None):
    yid = yt_id(src) if re.match(r"https?://", src) or re.fullmatch(r"[A-Za-z0-9_-]{11}", src) else None
    if yid:
        title = title or ask("Title", "My video"); tag = tag or ask("Tag", "build"); note = note if note is not None else ask("Note (optional)", "")
        ok = insert("videos", {"t": title, "yt": yid, "file": "", "tag": tag, "note": note, "date": TODAY})
        if ok: queue_log("video", f"Added video: {title}", note, "videos.html")
        return ok
    if not os.path.isfile(src): say(f"✘ not found: {src}"); return None
    stem, ext = os.path.splitext(os.path.basename(src)); ext = ext.lower()
    title = title or ask("Title", nice(stem)); tag = tag or ask("Tag", "build"); note = note if note is not None else ask("Note (optional)", "")
    os.makedirs("assets/video", exist_ok=True); name = slug(stem); dest = uniq(f"assets/video/{name}{ext}"); shutil.copy(src, dest); mb = os.path.getsize(dest) / 1048576
    if mb > 95: say(f"⚠ {mb:.0f} MB — GitHub REJECTS files over 100 MB. Upload it to YouTube and use:  add.py video <youtube link>")
    elif mb > 40: say(f"⚠ {mb:.0f} MB is heavy for a website. Consider compressing it or using YouTube.")
    poster = ""
    if which("ffmpeg"):
        os.makedirs("assets/img/posters", exist_ok=True); p = uniq(f"assets/img/posters/{name}.jpg")
        r = subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", "1", "-i", dest, "-frames:v", "1", "-vf", "scale=640:-2", p])
        if r.returncode == 0 and os.path.exists(p): poster = posix(p); say("  poster frame made")
    else: say("  (install ffmpeg to auto-make a poster image — optional)")
    e = {"t": title, "yt": "", "file": posix(dest), "tag": tag, "note": note, "date": TODAY}
    if poster: e["poster"] = poster
    ok = insert("videos", e)
    if ok: queue_log("video", f"Added video: {title}", note, "videos.html")
    return ok

# ---------------------------------------------------------------- PDF (text + pictures)
FOOT = re.compile(r"^\s*(\d+\s*\|\s*P\s*a\s*g\s*e|page\s*\d+(\s*of\s*\d+)?|\d+)\s*$", re.I)
def page_texts(path):
    """A list with the (layout) text of every page."""
    if which("pdftotext"):
        raw = subprocess.run(["pdftotext", "-layout", path, "-"], capture_output=True, text=True).stdout
        pages = raw.split("\f"); return pages[:-1] if pages and not pages[-1].strip() else pages
    try:
        import fitz; return [p.get_text() for p in fitz.open(path)]
    except Exception: pass
    try:
        from pypdf import PdfReader; return [(p.extract_text() or "") for p in PdfReader(path).pages]
    except Exception: return []

def parse_paragraphs(pages):
    """Paragraphs for the whole document + for each page the index of the last paragraph that touched it."""
    out, cur, page_last = [], "", []
    for pi, pg in enumerate(pages):
        lines = [l.rstrip() for l in pg.split("\n") if not FOOT.match(l)]
        if pi == 0:      # drop a title/author/date header block that sits before the first indented paragraph
            f = next((i for i, l in enumerate(lines) if l.startswith("   ") and len(l.strip()) > 40), None)
            if f is not None and 0 < f < 25 and sum(len(l) for l in lines[:f]) < 400: lines = lines[f:]
        for l in lines:
            s = l.strip()
            if not s: continue
            ind = l.startswith("   "); short = len(s) < 30 and (s[0].isupper() or s[0] in "“\"")
            if ind:
                if cur: out.append(cur)
                cur = s
            elif short:
                if cur: out.append(cur)
                out.append(s); cur = ""
            else: cur = (cur + " " + s).strip()
        page_last.append(len(out) + (1 if cur else 0) - 1)
    if cur: out.append(cur)
    return out, page_last

def extract_images(pdf, outdir):
    """Extract embedded pictures -> list of (page, path). Uses pdfimages, falls back to PyMuPDF. Skips icons/duplicates."""
    os.makedirs(outdir, exist_ok=True); found = []
    if which("pdfimages"):
        subprocess.run(["pdfimages", "-png", "-p", pdf, os.path.join(outdir, "raw")], capture_output=True)
        for f in sorted(glob.glob(os.path.join(outdir, "raw-*.png"))):
            m = re.match(r"raw-(\d+)-(\d+)", os.path.basename(f)); found.append((int(m.group(1)) if m else 1, f))
    else:
        try:
            import fitz; d = fitz.open(pdf)
            for pn, pg in enumerate(d, 1):
                for k, info in enumerate(pg.get_images(full=True)):
                    try:
                        pix = fitz.Pixmap(d, info[0])
                        if pix.n - pix.alpha >= 4: pix = fitz.Pixmap(fitz.csRGB, pix)
                        f = os.path.join(outdir, f"raw-{pn:03d}-{k:03d}.png"); pix.save(f); found.append((pn, f))
                    except Exception: pass
        except Exception: say("  (to extract pictures from PDFs install poppler-utils or: pip install pymupdf)")
    keep, seen = [], set()
    for pn, f in found:
        try:
            if os.path.getsize(f) < 4000: os.remove(f); continue
            try:
                from PIL import Image
                w, h = Image.open(f).size
                if min(w, h) < 90 or max(w, h) / max(1, min(w, h)) > 8: os.remove(f); continue
            except ImportError: pass
            hs = md5(f)
            if hs in seen: os.remove(f); continue
            seen.add(hs); keep.append((pn, f))
        except Exception: pass
    return keep

def finalize_image(f, newpath):
    """Big opaque PNG -> optimized JPEG (if Pillow), else just move. Returns the final path."""
    try:
        from PIL import Image
        im = Image.open(f); im.thumbnail((1800, 1800))
        if "A" not in im.getbands() and im.mode != "P":
            newpath = os.path.splitext(newpath)[0] + ".jpg"; im.convert("RGB").save(newpath, quality=86, optimize=True, progressive=True)
        else: im.save(newpath, optimize=True)
        os.remove(f); return newpath
    except Exception:
        shutil.move(f, newpath); return newpath

def add_pdf(path, title=None, tag=None, pictures=None, pages=False, to_gallery=None):
    if not os.path.isfile(path): say(f"✘ not found: {path}"); return None
    stem = os.path.splitext(os.path.basename(path))[0]; meta = ""
    if which("pdfinfo"):
        m = re.search(r"^Title:\s*(.+)$", subprocess.run(["pdfinfo", path], capture_output=True, text=True).stdout, re.M); meta = m.group(1).strip() if m else ""
    guess = meta if meta and len(meta) < 80 else nice(re.sub(r"_by_.*$", "", stem, flags=re.I))
    title = title or ask("Story title", guess); tags = [t.strip() for t in (tag or ask("Tags (comma separated)", "story")).split(",") if t.strip()]
    name = slug(title); os.makedirs("assets/pdf", exist_ok=True); dest = uniq(f"assets/pdf/{name}.pdf"); shutil.copy(path, dest)
    pgs = page_texts(dest); paras, page_last = parse_paragraphs(pgs); paras = paras if len(paras) >= 3 else []
    say(f"  text: {len(paras)} paragraphs over {len(pgs)} page(s)" if paras else "  no extractable text (the reader will show the PDF only)")
    figs, cover = [], ""; pic_dir = f"assets/img/pdf/{name}"
    if pictures is not False:
        imgs = extract_images(dest, pic_dir)
        if imgs:
            say(f"  pictures inside the PDF: {len(imgs)}")
            if pictures is None and not yesno(f"  use the {len(imgs)} pictures from the PDF?", True): shutil.rmtree(pic_dir, ignore_errors=True); imgs = []
        cover_done = False
        for k, (pn, f) in enumerate(imgs, 1):
            final = finalize_image(f, os.path.join(pic_dir, f"fig-{k:02d}.png"))
            if not cover_done and pn <= 1: cover = posix(final); cover_done = True; continue
            idx = page_last[pn - 1] if 0 < pn <= len(page_last) and paras else 0
            figs.append({"src": posix(final), "after": max(0, min(idx, max(0, len(paras) - 1))), "cap": ""})
        if not cover and figs: cover = figs[0]["src"]
        if not imgs: shutil.rmtree(pic_dir, ignore_errors=True)
    flip = []
    if pages and which("pdftoppm"):
        os.makedirs(pic_dir, exist_ok=True); subprocess.run(["pdftoppm", "-png", "-r", "90", dest, os.path.join(pic_dir, "page")], capture_output=True)
        flip = [posix(f) for f in sorted(glob.glob(os.path.join(pic_dir, "page-*.png")))]; say(f"  rendered {len(flip)} page images (flip-through reader)")
    elif pages: say("  (--pages needs poppler-utils / pdftoppm)")
    if not cover:
        os.makedirs("assets/img/covers", exist_ok=True); cdest = f"assets/img/covers/{name}.png"
        if which("pdftoppm"):
            subprocess.run(["pdftoppm", "-png", "-r", "60", "-f", "1", "-l", "1", "-singlefile", dest, cdest[:-4]], capture_output=True)
            if os.path.exists(cdest): cover = cdest
    blurb = next((p for p in paras if len(p) > 60), ""); blurb = ask("One-line blurb", (blurb[:140].rsplit(" ", 1)[0] + "…") if blurb else "")
    sid = slug(title)
    if f'id: "{sid}"' in read() or f'"id": "{sid}"' in read(): sid += "-" + TODAY[2:4]
    e = {"id": sid, "title": title, "date": TODAY, "tags": tags, "blurb": blurb, "quote": "", "cover": cover, "pdf": posix(dest)}
    if paras: e["text"] = paras
    if figs: e["figures"] = figs
    if flip: e["pages"] = flip
    if not insert("stories", e): return None
    queue_log("story", f"Published story: {title}", f"{len(paras)} paragraphs" + (f", {len(figs)} pictures" if figs else "") + (f", {len(flip)} pages" if flip else ""), f"stories.html#{sid}")
    if figs:
        add = to_gallery if to_gallery is not None else (False if YES else yesno("  also add the pictures from this PDF to the Gallery?", False))
        if add:
            for i, f in enumerate(figs, 1):
                src, th = process_image(f["src"], f"{name}-{i}"); ent = {"t": f"{title} — picture {i}", "src": src, "tag": slug(title), "note": f"from the story “{title}”", "date": TODAY}
                if th: ent["thumb"] = th
                insert("gallery", ent, quiet=True)
            queue_log("picture", f"Added {len(figs)} pictures from “{title}” to the gallery", "", "gallery.html")
    return e

# ---------------------------------------------------------------- project / log
def add_work(img=None):
    title = ask("Project title", "My new project"); year = ask("Year", str(datetime.date.today().year)); status = ask("Status (Idea / In progress / Done)", "In progress")
    tags = [t.strip() for t in ask("Tags (comma separated)", "ESP32, Electronics").split(",") if t.strip()]; blurb = ask("What is it? (1–2 sentences)", ""); specs = {}
    for kv in ask("Specs as Key=Value; Key=Value", "MCU=ESP32; Language=C++").split(";"):
        if "=" in kv: k, v = kv.split("=", 1); specs[k.strip()] = v.strip()
    parts = [p.strip() for p in ask("Parts list (comma separated)", "").split(",") if p.strip()]; link = ask("Link (GitHub repo / demo, optional)", ""); img = img or ask("Path to a photo (optional)", ""); imgp = ""
    if img and os.path.isfile(img): imgp, _ = process_image(img, slug(title), "works")
    e = {"id": slug(title), "title": title, "year": int(year) if year.isdigit() else year, "status": status, "tags": tags, "blurb": blurb, "specs": specs, "parts": parts, "img": imgp, "link": link, "date": TODAY}
    if insert("works", e): queue_log("project", f"New project: {title}", blurb, f"works.html#{e['id']}"); return e

def add_log(text, tag="update"):
    return insert("devlog", {"d": TODAY, "tag": tag, "t": text, "body": ""})

# ---------------------------------------------------------------- inbox
def auto():
    global YES; YES = True; box = "inbox"; os.makedirs(box, exist_ok=True); n = 0
    for dp, dn, fn in os.walk(box):
        if "done" in dp.split(os.sep): continue
        tag = os.path.basename(dp) if dp != box else None
        for f in sorted(fn):
            p = os.path.join(dp, f); ext = os.path.splitext(f)[1].lower()
            if f.startswith(".") or f.lower() == "readme.txt": continue
            ok = None
            if ext in IMG_EXT: ok = add_image(p, title=nice(os.path.splitext(f)[0]), tag=tag or "pics", note="", quiet=True)
            elif ext in VID_EXT: ok = add_video(p, title=nice(os.path.splitext(f)[0]), tag=tag or "build", note="")
            elif ext == ".pdf": ok = add_pdf(p, tag=tag or "story", pictures=True)
            elif ext == ".txt":
                for line in open(p, encoding="utf8", errors="ignore"):
                    line = line.strip()
                    if yt_id(line) and "youtu" in line: ok = add_video(line, title="YouTube video", tag=tag or "build", note="") or ok
            else: say(f"skip (unknown type): {p}")
            if ok:
                n += 1; dest = os.path.join(box, "done", os.path.relpath(p, box)); os.makedirs(os.path.dirname(dest), exist_ok=True); shutil.move(p, uniq(dest))
    say(f"\nprocessed {n} file(s). Originals moved to inbox/done/"); return n

# ---------------------------------------------------------------- list / remove / retag / optimize
def listing():
    for kind, title in (("gallery", "🖼 gallery"), ("videos", "🎬 videos"), ("stories", "📖 stories"), ("works", "🔧 projects"), ("devlog", "📝 dev log")):
        pos, data = entries(kind); say(f"\n{title} ({len(data)})")
        for i, e in enumerate(data, 1):
            extra = e.get("tag") or ",".join(e.get("tags", [])) or e.get("status", ""); fs = files_of(e); sz = sum(os.path.getsize(f) for f in fs if os.path.exists(f))
            say(f"  {i:>2}. {title_of(e)[:46]:<46} {str(extra)[:18]:<18} {e.get('date', e.get('d', ''))}  {'%.1f MB' % (sz/1048576) if sz > 100000 else ''}{'  (placeholder)' if e.get('gen') else ''}")

def remove(kind, q):
    k = KIND.get(kind.lower())
    if not k: say("kinds: gallery video story work log"); return False
    i, pos, data = find_entry(k, q)
    if i is None: say(f"✘ no single match for “{q}” — run  add.py list  to see numbers"); return False
    e = data[i]
    if not YES and not yesno(f"Remove “{title_of(e)}” and its files?", False): return False
    txt = read(); s, en = pos[i]; before = txt[:s].rstrip(); after = txt[en:]
    if after.lstrip().startswith(","): after = after.lstrip()[1:]
    elif before.endswith(","): before = before[:-1]
    backup(); open(CONTENT, "w", encoding="utf8").write(before + "\n    " + after.lstrip()); rest = read(); gone = 0
    for f in files_of(e):
        if os.path.exists(f) and f not in rest: os.remove(f); gone += 1
    for d in sorted({os.path.dirname(f) for f in files_of(e)}, key=len, reverse=True):
        while d.startswith('assets/') and os.path.isdir(d) and not os.listdir(d): os.rmdir(d); d = os.path.dirname(d)
    say(f"✔ removed “{title_of(e)}” ({gone} file(s) deleted)")
    if k != "devlog": queue_log("site", f"Removed {kind}: {title_of(e)}", "", "")
    return True

def retag(kind, q, tag):
    k = KIND.get(kind.lower()); i, pos, data = find_entry(k, q) if k else (None, None, None)
    if i is None: say("✘ not found"); return False
    txt = read(); s, en = pos[i]; seg = txt[s:en]
    if re.search(r"""["']?tag["']?\s*:\s*["']""", seg): seg2 = re.sub(r"""(["']?tag["']?\s*:\s*)(["'])(.*?)\2""", lambda m: f'{m.group(1)}"{tag}"', seg, 1)
    else: seg2 = seg[:-1].rstrip() + f', "tag": "{tag}"' + seg[-1]
    backup(); open(CONTENT, "w", encoding="utf8").write(txt[:s] + seg2 + txt[en:]); say(f"✔ tag of “{title_of(data[i])}” → {tag}"); return True

def optimize():
    try: from PIL import Image, ImageOps
    except ImportError: say("optimize needs Pillow:  pip install pillow"); return
    n = saved = 0
    for f in glob.glob("assets/img/gallery/*") + glob.glob("assets/img/works/*"):
        if os.path.splitext(f)[1].lower() not in (".jpg", ".jpeg", ".png", ".webp"): continue
        sz = os.path.getsize(f); im = Image.open(f)
        if max(im.size) > 2200 or sz > 1500000:
            im = ImageOps.exif_transpose(im); im.thumbnail((2200, 2200)); keep = f.lower().endswith(".png") and "A" in im.getbands()
            (im if keep else im.convert("RGB")).save(f, **({"optimize": True} if keep else {"quality": 85, "optimize": True})); saved += sz - os.path.getsize(f); n += 1
    say(f"✔ resized {n} picture(s), saved {saved/1048576:.1f} MB")

# ---------------------------------------------------------------- check
def load_site():
    if which("node"):
        r = subprocess.run(["node", "-e", "global.window={};require('./assets/js/content.js');console.log(JSON.stringify(window.SITE))"], capture_output=True, text=True)
        if r.returncode == 0:
            try: return json.loads(r.stdout)
            except Exception: pass
    return None

def check():
    txt = read(); site = load_site(); miss, todo, ok = [], [], 0
    for p in sorted(set(re.findall(r"""["'](assets/[^"']+?\.[A-Za-z0-9]{2,5})["']""", txt))):
        if os.path.exists(p): ok += 1
        else: miss.append(f"file referenced in content.js but not on disk: {p}")
    for must in ["index.html", "manifest.webmanifest", "sw.js", "assets/icons/icon-192.png", "assets/icons/icon-512.png", "assets/icons/maskable-512.png", "assets/css/style.css", "assets/js/core.js", "assets/js/audio.js", "assets/js/fx.js"]:
        if not os.path.exists(must): miss.append(f"site file missing: {must}  (run: python3 tools/build.py)")
    if "YOUR-USERNAME" in txt: todo.append("replace YOUR-USERNAME in content.js with your GitHub username")
    if site:
        for w in site.get("works", []):
            if not w.get("img"): todo.append(f"project “{w['title']}” has no photo — send a picture (or run add.py work)")
            if not w.get("link") and w.get("id") != "template" and w.get("status") != "Idea": todo.append(f"project “{w['title']}” has no link (GitHub/demo) — optional")
        for v in site.get("videos", []):
            if not v.get("yt") and not v.get("file"): todo.append(f"video slot “{v['t']}” is empty — send a video file or a YouTube link")
        gen = [g for g in site.get("gallery", []) if g.get("gen")]
        if gen: todo.append(f"gallery still shows {len(gen)} generated placeholder pictures — send real photos/art, then remove the “Generated …” ones (add.py remove gallery <name>)")
        for s in site.get("stories", []):
            if not s.get("cover"): todo.append(f"story “{s['title']}” has no cover image")
        if len(site.get("stories", [])) < 2: todo.append("only one story so far — add more PDFs")
        if not site.get("meowSamples"): todo.append("(optional) real cat recordings: put mp3/ogg files in assets/audio/ and list them in meowSamples in content.js")
        if not (site.get("giscus") or {}).get("repo"): todo.append("(optional) shared comments (giscus) — needs your GitHub repo IDs, see the Sticky Wall page")
    big = []
    for dp, _, fn in os.walk("assets"):
        for f in fn:
            p = os.path.join(dp, f)
            if os.path.getsize(p) > 25 * 1048576: big.append(f"{p} ({os.path.getsize(p)//1048576} MB)")
    say(f"\n=== SITE CHECK ===   {ok} referenced files found")
    say("\nMISSING FILES:" if miss else "\n✔ no missing files"); [say("  ✘", m) for m in miss]
    say("\nSTILL PLACEHOLDERS / WOULD BE NICE:" if todo else "\n✔ no placeholders left"); [say("  •", t) for t in todo]
    for b in big: say("  ⚠ large file (GitHub limit 100 MB, slow for visitors):", b)
    say("\nTip: drop files into  inbox/  then run  python3 tools/add.py auto"); return not miss

def rebuild():
    if os.path.exists("tools/build.py"): subprocess.run([sys.executable, "tools/build.py"], stdout=subprocess.DEVNULL); say("(pages + offline cache rebuilt)")

def guide():
    g = os.path.join(ROOT, "GUIDE.md"); say(open(g, encoding="utf8").read() if os.path.exists(g) else __doc__)

def menu():
    while True:
        say("\n=== MyBad_ — add & organise ===\n 1 picture   2 video / YouTube   3 PDF story   4 project   5 dev-log note\n 6 process inbox/   7 list everything   8 remove something   9 check what's missing\n 0 shrink big pictures   g guide   q quit")
        c = ask("choose", "q").lower(); ch = False
        if c in ("q", "quit", ""): return
        if c == "1": ch = bool(add_image(ask("path to picture").strip('"\' ')))
        elif c == "2": ch = bool(add_video(ask("path to video OR YouTube link").strip('"\' ')))
        elif c == "3": ch = bool(add_pdf(ask("path to PDF").strip('"\' '), pages=yesno("render every page as an image too (for comics/scans)?", False)))
        elif c == "4": ch = bool(add_work())
        elif c == "5": ch = bool(add_log(ask("what changed?"), ask("tag", "update")))
        elif c == "6": ch = auto() > 0
        elif c == "7": listing()
        elif c == "8": ch = remove(ask("kind (gallery/video/story/work/log)"), ask("number, id or part of the title"))
        elif c == "9": check()
        elif c == "0": optimize()
        elif c == "g": guide()
        if ch: flush_log(); rebuild()

def main():
    global YES, NOLOG
    ap = argparse.ArgumentParser(add_help=True); ap.add_argument("cmd", nargs="?", default="menu"); ap.add_argument("arg", nargs="*")
    for o in ("--title", "--tag", "--note", "--img"): ap.add_argument(o)
    ap.add_argument("-y", "--yes", action="store_true")
    for o in ("--no-log", "--no-pictures", "--pages", "--to-gallery"): ap.add_argument(o, action="store_true")
    a = ap.parse_args(); YES = a.yes; NOLOG = a.no_log; c = a.cmd.lower(); arg = " ".join(a.arg).strip('"\' '); ch = False; multi = len(a.arg) > 1
    if c == "menu": menu(); return
    elif c in ("image", "img", "pic", "picture", "photo", "gallery"):
        for p in a.arg or [ask("path to picture")]: ch = bool(add_image(p.strip('"\' '), None if multi else a.title, a.tag, a.note)) or ch
    elif c in ("video", "vid"):
        for p in a.arg or [ask("path or YouTube link")]: ch = bool(add_video(p.strip('"\' '), None if multi else a.title, a.tag, a.note)) or ch
    elif c in ("pdf", "story"):
        for p in a.arg or [ask("path to PDF")]: ch = bool(add_pdf(p.strip('"\' '), None if multi else a.title, a.tag, False if a.no_pictures else None, a.pages, True if a.to_gallery else None)) or ch
    elif c in ("work", "project"): ch = bool(add_work(a.img))
    elif c == "log": ch = bool(add_log(arg or ask("what changed?"), a.tag or "update"))
    elif c == "auto": ch = auto() > 0
    elif c == "check": sys.exit(0 if check() else 1)
    elif c == "list": listing(); return
    elif c in ("remove", "rm", "delete"):
        if len(a.arg) < 2: say("usage: add.py remove <gallery|video|story|work|log> <number|id|title>"); return
        ch = remove(a.arg[0], " ".join(a.arg[1:]))
    elif c == "retag":
        if len(a.arg) < 2 or not a.tag: say("usage: add.py retag <kind> <number|title> --tag newtag"); return
        ch = retag(a.arg[0], " ".join(a.arg[1:]), a.tag)
    elif c == "optimize": optimize(); return
    elif c == "guide": guide(); return
    else: say(__doc__); return
    flush_log()
    if ch: rebuild()

if __name__ == "__main__":
    main()
