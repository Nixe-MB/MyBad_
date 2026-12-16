# MyBad_ v4 — what changed

## Performance (measured in headless Chromium with software rendering, so real devices will be faster)
| scenario | before | after |
|---|---|---|
| `chaos()` | 10 fps, 700 ms hitch | ~30–35 fps, worst frame ~100 ms |
| `party()` | 18 fps and **stayed** laggy (rainbow was permanent) | ~40 fps, ends by itself after 8 s |
| matrix / synthwave / fireflies wallpapers | 39 / 35 / 32 fps | 58 / 52 / 57 fps |
| `body.rainbow` | 31 fps | 47–60 fps |

Root causes fixed
* `body.chaos .win *` animated **every** element on the page → now only buttons, tabs, cards and tiles.
* `rainbow` was a `hue-rotate` filter on `<body>` (repaints both canvases every frame) → animated gradient bars on small areas.
* Changing a theme variable repaints the whole page (~200 ms in the test browser), so chaos no longer flickers themes; it uses a transform-only glitch instead.
* The particle loop ran forever and called `getComputedStyle` + `fillText(emoji)` per particle per frame → colours are cached, glyphs are pre-rendered sprites, the loop sleeps when nothing is on screen.
* Wallpapers: fireflies built a radial gradient per firefly per frame; matrix drew ~600 `fillText` per frame; synthwave re-drew its gradients every frame → pre-rendered sprites / static layer, fading-trail technique, 30 fps cap.
* CSS wallpapers (grid, dots, aurora) animated `background-position` (+ a 30 px blur) → now `transform`.
* New **adaptive quality governor** (Settings → Performance: auto / low / high). Everything that spawns particles scales with it.
* Canvas wallpapers now respect *Animations: off* and pause when the tab is hidden; resize is debounced.

## Bugs / security
* **Security:** wall items from an imported file or a shared `#b=` link were pasted raw into inline `style`/attributes → script injection possible. All fields are now coerced/whitelisted (`clean()` in pages-b.js).
* Portal iframe: same-origin pages no longer get `allow-same-origin` + `allow-scripts` together (that combination lets a page remove its own sandbox).
* Chaos could stack heavy effects and be spammed; it is now budgeted (1 heavy + 1 particle + 1 light effect), rate-limited, time-limited and cleaned up when you leave the page.
* In-page tabs had no keyboard support / ARIA wiring and clipped silently → arrows, Home/End, `aria-controls`, scroll arrows, edge fades.
* Arcade cards now also open with Space. Stage background now fills the whole row (no pale band under short pages).
* Found during testing and fixed in the same pass: a negative animation step could throw inside the particle loop.

## Sound
* **New meow engine** with 8 selectable voices (Settings → Sound → Meow voice): Kitten (default), Classic, Plush, Nya~, Chirp/trill, 8-bit, "My recordings", Surprise me. A glottal-style source runs through gliding formant filters ("ee → a → oo") with jitter, vibrato, nasal "m" onset, breath, trill/growl. Rendered offline and checked on spectrograms.
* SFX core: master limiter (no more clipping when sounds stack), 4 ms attacks (no clicks), per-sound throttle, hard voice cap, 3 new packs (wood, glass, kawaii), new sounds `nya`, `mrrp`, `yowl`.

## Look & feel
* New `assets/css/v4.css` design layer, bundled display font (Bricolage Grotesque, OFL, works offline), Lucide SVG icon set (+ a custom four-leaf clover) replacing emoji icons in tabs / dock / window controls.
* Pill tabs with a sliding indicator (main nav and in-page tabs), floating dock, glossy title bar, tab-body entrance animation, sidebar stagger, animated title underline, card/button polish. All motion is transform/opacity and honours *Animations: off* and reduced-motion.
* Themes: Mint Soda, Ink & Paper. Wallpapers: Constellation (reacts to the pointer), Lanterns.
* Game: **Clover Dash** (endless runner) → Arcade now has 15 games.

## Editing notes
* Pages are generated: edit `tools/build.py`, then run `python3 tools/build.py`.
* Icons live in `tools/icons.py` (add inner SVG markup to `ICONS`).
