# MyBad_ — the complete guide

A hobby website that runs as plain files (HTML/CSS/JS). No server, no database, no build step needed to *view* it.
This guide shows how to **add things**, **organise them**, **put it online**, and **fix problems**.

---------------------------------------------------------------------------------------------------

## 1. The 60-second way to add anything

1. Put your files in the **`inbox/`** folder.
   * pictures → `inbox/` (or `inbox/art/` — the sub-folder name becomes the picture's **tag**)
   * videos (`.mp4 .webm .mov`) → `inbox/`
   * PDF stories → `inbox/` (or `inbox/stories/`)
   * YouTube links → a text file `inbox/links.txt`, one link per line
2. Open a terminal **inside the website folder** and run:
   ```
   python3 tools/add.py auto
   ```
3. Upload / push the folder to GitHub. Done.

What happens automatically: files are copied to the right folders, pictures are resized + get thumbnails,
PDFs get their text + cover + **every picture inside them** extracted, `assets/js/content.js` is updated
(backup in `tools/.backup/`), the **Dev Log gets a new line**, items show a **NEW** badge for 14 days,
and the offline cache is rebuilt.

> Windows: use `python` or `py` instead of `python3`. Mac/Linux: `python3`. Need Python? https://python.org (3.8+).

---------------------------------------------------------------------------------------------------

## 2. Where everything lives

| Path | What it is |
|---|---|
| `assets/js/content.js` | **all your content** — the Python helper edits it for you |
| `assets/img/gallery/` `thumbs/` `works/` `covers/` `pdf/<story>/` `posters/` | pictures (made by the helper) |
| `assets/pdf/` | PDF stories |
| `assets/video/` | video files (**under 100 MB each**, GitHub's limit) |
| `assets/audio/` | optional real cat recordings |
| `inbox/` | the drop zone for `add.py auto` (`inbox/done/` keeps your originals) |
| `tools/add.py` | add / list / remove / retag / optimise / check |
| `tools/build.py` | rebuilds the pages + offline cache (add.py runs it for you) |
| `GUIDE.md` | this guide (also on the site: **guide.html**) |

---------------------------------------------------------------------------------------------------

## 3. The Python helper (`tools/add.py`)

Optional extras make it nicer — everything still works without them:

| Extra | Install | Gives you |
|---|---|---|
| Pillow | `pip install pillow` | auto-resize (max 2200 px) + thumbnails |
| poppler-utils | Linux: `sudo apt install poppler-utils` · Mac: `brew install poppler` · Windows: poppler zip + PATH | PDF text, cover and **picture extraction**, flip-book pages |
| PyMuPDF | `pip install pymupdf` | fallback for PDF pictures if poppler isn't available |
| ffmpeg | https://ffmpeg.org | a poster image for each video |
| Node.js | https://nodejs.org | `list`, `remove`, `check` can read your data exactly |

### Commands

```
python3 tools/add.py                       # friendly menu — just answer the questions
python3 tools/add.py auto                  # everything in inbox/
python3 tools/add.py image photo.jpg --title "Soldering day" --tag build --note "first try"
python3 tools/add.py image a.jpg b.jpg c.jpg --tag trip      # several at once
python3 tools/add.py video clip.mp4                           # a file…
python3 tools/add.py video https://youtu.be/XXXXXXXXXXX       # …or a YouTube link
python3 tools/add.py pdf story.pdf                            # story + text + pictures
python3 tools/add.py work                                     # a project card (asks questions)
python3 tools/add.py log "Fixed the encoder bug" --tag firmware
python3 tools/add.py list                                     # everything with numbers
python3 tools/add.py remove gallery 3                         # by number, id, or part of the title
python3 tools/add.py retag gallery 3 --tag art
python3 tools/add.py optimize                                 # shrink big pictures
python3 tools/add.py check                                    # what's missing?
```
Add `-y` to skip questions (defaults are used) and `--no-log` to skip the automatic dev-log line.
Kinds for `remove` / `retag`: `gallery` `video` `story` `work` `log`.

### The Dev Log writes itself
Every add creates a line like *“Added picture: Soldering day”* or *“Published story: X — 14 paragraphs, 3 pictures”*,
with a link to the item. Adding more than two things at once is summarised as *“Added 7 pictures”*.
Removing something logs a note too. The home page's **“Fresh from the oven”** list and the **NEW** badges use the same dates.

### PDFs that contain pictures
`python3 tools/add.py pdf story.pdf` will:

1. extract the text into the in-site reader (paragraphs, not a wall of lines);
2. pull out every **embedded picture** (tiny icons and duplicates are skipped) into `assets/img/pdf/<story>/`;
3. use the first big picture on page 1 as the **cover**;
4. place the other pictures **between the paragraphs where they appear in the PDF** (the reader shows them inline,
   click to enlarge) and in a **🖼 Pictures** tab;
5. optionally add them to the **Gallery** too (`--to-gallery`, tagged with the story name).

Other options: `--no-pictures` (skip), `--pages` (render **every page as an image** — for comics, zines or scanned
PDFs; the reader gets a flip-through **📚 Pages** tab), `--title "…" --tag a,b`.

### Organising
* `list` shows numbered entries. `remove` deletes the entry **and its files** (only files nothing else uses).
* Want tags to group the gallery? `retag` or use sub-folders in `inbox/`.
* `check` lists **missing files** and leftover placeholders (the Checklist page does the same in the browser).
* Every change is backed up to `tools/.backup/content-*.js`. Broke something? Copy the newest backup over `assets/js/content.js`.

---------------------------------------------------------------------------------------------------

## 4. Editing `content.js` by hand

Open `assets/js/content.js`. Entries are plain JavaScript objects. Keep the commas and quotes; keep the
`/*@@GALLERY@@*/`-style marker comments (the helper uses them).

```js
// gallery
{ t: "Title", src: "assets/img/gallery/pic.jpg", thumb: "assets/img/thumbs/pic.jpg", tag: "art", note: "caption", date: "2026-12-10" }
// video   (use yt OR file)
{ t: "Build log", yt: "dQw4w9WgXcQ", file: "", poster: "", tag: "build", note: "", date: "2026-12-10" }
// story
{ id: "my-story", title: "My Story", date: "2026-12-10", tags: ["short story"], blurb: "one line", quote: "pull quote",
  cover: "assets/img/covers/my-story.png", pdf: "assets/pdf/my-story.pdf",
  text: ["paragraph 1", "paragraph 2"],                       // optional: in-site reader
  figures: [{ src: "assets/img/pdf/x/fig-02.jpg", after: 4, cap: "" }],   // optional: picture after paragraph #4 (0-based)
  pages: ["assets/img/pdf/x/page-1.png"] }                    // optional: flip-through pages
// project
{ id: "my-project", title: "My Project", year: 2026, status: "In progress", tags: ["ESP32"], blurb: "…",
  specs: { MCU: "ESP32" }, parts: ["part 1"], img: "assets/img/works/x.jpg", link: "https://…", date: "2026-12-10" }
```
Other top-level settings: `name`, `tagline`, `bio`, `info`, `github` (your user + other website), `sites` (shown in the
Other Sites page), `socials`, `timeline`, `uses`, `facts`, `quotes`, `kaomoji`, `hub` (defaults for the Hobby Hub),
`meowSamples`, `giscus`.

### Real meow recordings (optional)
The site makes its own meows (6 kinds, random pitch every time). If you have real recordings:
put `.mp3/.ogg/.wav` files in `assets/audio/` and list them: `meowSamples: ["assets/audio/meow1.mp3", …]`.
They are then used ~80% of the time. (No keyless "meow API" exists, so files are the honest way to get real meows.)

### Shared comments with giscus (optional — needs you)
A static site has no database, so the **Sticky Wall** is saved in each visitor's browser (and can be shared as a link).
For real shared comments: make the repo public → enable Discussions → install the giscus app → get the 4 values at
https://giscus.app → paste into the `giscus: { … }` block. Comments then appear on the Sticky Wall page.

---------------------------------------------------------------------------------------------------

## 5. Put it online (GitHub Pages)

1. On GitHub create a repository (e.g. `portfolio`).
2. Upload **everything in this folder** (keep the structure) — or `git add . && git commit -m "site" && git push`.
3. Repo → **Settings → Pages → Build from branch → `main` / `(root)`** → Save.
4. Wait a minute. Your site is at `https://USERNAME.github.io/REPO/`. Installing it as an app works there (https).
5. Whenever you add something: run `add.py`, upload again. Visitors get fresh files next load.

Preview locally: `python3 -m http.server` then open http://localhost:8000
(double-clicking `index.html` also works, but page-to-page music continuity, the offline cache and install need http/https).

---------------------------------------------------------------------------------------------------

## 6. What's on the site

Home dashboard · About · Stories (reader, fonts/themes, read-aloud, bookmarks, ✏ doodle) · Projects ·
Gallery (masonry / grid / polaroids / contact sheet, slideshow) · Videos · **Hobby Hub** (levels, habits, goals,
shelves, mood) · **Arcade** (14 games) · **Lofi Radio** (12 tracks, ambience mixer, beat maker, piano, focus timers)
+ a **floating radio** that follows you everywhere · **Chaos Lab** (19 tools) · **Lucky Corner** 🍀 ·
**Cat Maker** (your cat becomes the mascot and the walking cat) · **Studio** (notes, pixel art with animation, code lab,
kanban, melody maker, image→ASCII, sketchpad) · **Sticky Wall** · **Terminal + Mochi** (a helper cat that answers
how-to questions and runs actions) · **Other Sites** (mini browser for any website + random cat pictures) ·
GitHub · Links · Dev Log · Guide · Checklist · Settings (10 themes, 15 wallpapers, sound packs, data backup).

**Keyboard:** `Ctrl/⌘+K` or `/` quick actions · `Alt+M` music · `Alt+D` doodle · `Alt+R` random page · type `clover` or `mochi` anywhere.

**Where visitors' data lives:** notes, hub, wall, scores, cat, settings… are saved in *their own browser*
(`localStorage`). Settings → *export everything* makes a backup file.

---------------------------------------------------------------------------------------------------

## 7. Make it yours

* **Name / bio / links:** top of `content.js`.
* **Themes / wallpapers / sounds:** Settings page (or Mochi: “night theme”, “snow wallpaper”).
* **Add a page:** add a row to `PAGES` in `tools/build.py`, create `App.pageInit.<slug>` in one of `assets/js/pages-*.js`, run `python3 tools/build.py`.
* **Icons:** replace the PNGs in `assets/icons/` (192, 512, maskable-512, apple-touch 180, favicon 32) — keep the names.
* **Real cat/dog photos widget** uses free public APIs (cataas.com, thecatapi.com, dog.ceo, randomfox.ca); jokes/advice use
  icanhazdadjoke.com / adviceslip.com / meowfacts. The browser's “text view” uses r.jina.ai and “old copy” uses the Wayback Machine.
  All are optional and fall back gracefully when offline.

---------------------------------------------------------------------------------------------------

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| Site shows old content | Hard-refresh (Ctrl+Shift+R). Installed app: Settings → *Clear cache*, reopen. |
| Video won't upload to GitHub | Over 100 MB → compress it or use a YouTube link. |
| No sound | Click ▶ once (browsers require a click). Check 🔊 in the bottom bar and Settings → volume. |
| Music stops when I reload | Reloading restarts the page; the radio shows “tap to resume”. Soft navigation (clicking tabs) never interrupts it. |
| Browser tab is blank for a site | That site forbids embedding → use ↗ new tab / 📖 text view / 🕰 old copy. |
| add.py “marker not found” | A `/*@@…@@*/` comment was deleted in content.js. Put it back before the closing `]`, or paste the printed entry by hand. |
| I broke content.js | Copy the newest file from `tools/.backup/` over it. |
| Something feels slow | Settings → Animations: off, wallpaper: plain, falling particles: off. |
| What am I missing? | `python3 tools/add.py check` or the Checklist page. |
