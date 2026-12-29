# CLAUDE.md

Guidance for Claude Code in this repository.

## Commands

```bash
pnpm dev        # Vite on 4600 (check nothing already listens first)
pnpm build      # tsc -b && vite build - THE verification gate
pnpm lint       # eslint, 0 warnings expected
pnpm typecheck  # tsc -b --noEmit
pnpm test       # vitest: track data, files, sheets, timing, sizes
pnpm format     # prettier on src/
```

## What this is

A phone app for Dustin's songs, built on the Dust UI mobile kit. Four
tabs behind a `NavBottom` (Songs, Albums, the center play/pause action,
which on Now Playing acts on the song on screen and, held or swiped up,
opens the play fan (`components/play-fan/`: Orbit, Dial or Deck, from
Settings),
Lyrics, More), with a `MiniPlayer` above the bar once a song plays: Songs
(artwork stage + a newest-first timeline of `MobileListGroup` rows, or
album order, A to Z, by album), Albums (`MotionAccordion type='single'` of
light glass cards with a song's cover per album; an open album's blurb and
songs sit below its card, not inside it),
Lyrics, i.e. Now Playing (the player folded to `NowPlayingBar` by default
above a sing-along pane, a `MobileMessageActions` icon row for copy,
download, side by side, share and "…"; side by side is two songs in synced
columns, pair in the URL as `?with=`) and More (`MobileListGroup` rows for
appearance, downloads, Drive links, sharing, and the About note from
`ALBUM.about`, whose artist row opens the creator profile). React 19 +
TypeScript strict + Vite 8 + TanStack Router + Tailwind v4 on
`@dust-ui/ui` 0.37, `@dust-ui/blocks` 0.26, `@dust-ui/motion` 0.16.1,
`@dust-ui/tokens` 0.14, `@dust-ui/3d` 0.12.3 and `@dust-ui/charts` 0.16.0 from
GitHub Packages (blocks and 3d pin an exact ui, blocks an exact motion and
charts: bump them together or two copies install). Each package's compiled
`dist` is an `@source` in `index.css`; a package missing there renders its
classes unstyled (the shell's backdrop went to zero height without blocks).

- `src/components/phone-shell.tsx` the chrome on `@dust-ui/blocks`'
  `MobileAppShell`: on phones the screen fills the viewport with a fixed
  nav; from 768px wide it sits in a `DeviceFrame` over a blurred copy of
  the backdrop when the screen is 700px tall or has a mouse (`FRAME_QUERY`,
  passed as `frameQuery`: a short desktop window still frames, the frame
  scales to fit, while a landscape phone is wide, short and touch and stays
  fluid). Framed, the shell renders the backdrop twice, so
  `SongBackdrop` draws the artwork in the window copy and the chosen
  background only inside the phone (one WebGL scene, never two). The nav,
  mini player (`overlay`, `strip`) and toasts are shell props; the pulse
  glow and its variables mount inside, where `useMobileShellRoot` has the
  root. Screens are `MobileAppScreen`; `useMobileShellRoot` (for
  `SheetAction`/toast portals) and `useMobileShellFramed` come from blocks.
  The `short:` variant (max-height 560px, never inside the frame) lays the
  album stage sideways and hides the Now Playing card.
- `src/screens/lyrics.tsx` keeps the Now Playing card and bar both mounted
  and starts folded to the bar; a tap unfolds the card for that song
  (grid-rows transition, `inert` on the hidden one). The screen has no
  `MobilePageHeader`: a title row (`MotionTextMorph` title, then the
  written date beside the kit's `MobileMessageActions` toolbar, sized up
  from 22px to 36px targets) sits above the control in both states. Copy
  writes `songText` (`lib/song-text.ts`: title, date, description, Suno
  style, lyrics); "…" is a `SheetAction` with `container` for the rarer
  actions. `?with=<id>` swaps the reader for `LyricsCompare` (two
  `LyricsReader`s in `LyricsSplit`); `/compare?left&right` redirects there.
  The card holds the description and the Suno style (`data/suno-style.ts`)
  beside the cover, then shuffle · prev · play · next · repeat (the frame's
  status-bar inset is padding on the wrapper). Neither the Songs screen has
  a header: its stage title does the announcing and the theme button sits
  alone at the top.
- Glass (the `glass` prop on `MobileListGroup`, `MobileSearchBar` and
  `MediaPlayer`, or `bg-card/85 backdrop-blur-md` on the app panels) needs
  no backdrop root between it and the artwork: a `mask-image`, an `opacity`
  below 1, a filter, or a filled opacity animation on any ancestor leaves
  it nothing to frost.
- `src/routes/` `/` songs (`?sort=album|title|collection`, zod-validated;
  the default `written` timeline is stripped so the URL stays clean; More's
  "The story so far" and the old `/story` land there), `/albums`,
  `/lyrics/$track` now playing (`?with=` side by side), `/compare` (a
  redirect), `/more`, `/settings`, `/profile` and `/time/$track`, the
  tap-to-time tool (no tab; Settings and the profile keep More lit). The URL owns what is open; the store owns playback.
- `src/store/player.ts` zustand player state bound to the one `<audio>`
  element (`src/lib/audio.ts`) by `useAudioEngine`. A finished song hands
  off by `playMode` (`nextAfterEnd`: album order, repeat, shuffle; the
  card's shuffle and repeat toggles set it, off is album order); that and
  lock-screen prev/next go through `requestTrack`, which the lyrics screen
  follows. Subscribe with selectors: `currentTime` updates every frame.
  Selectors must return stable values, never a fresh object.
- `src/lib/toaster.ts` one `createMobileToaster` for the in-frame
  `MobileToastStack` (`toaster.push` from anywhere). `src/store/prefs.ts`
  stays zustand: the kit's `useLocalStorage` does not sync two hooks in one
  tab, so a Settings change would not reach the shell.
- `src/data/tracks.ts` zod-validated track data; `src/data/lyrics/<id>.json`
  the lyric sheets, globbed by `src/data/lyrics/index.ts` (plain stanzas or
  `{ source: 'transcribed', stanzas }`), written by `scripts/lyrics/`
  (import-suno.py from a Suno zip, from-transcript.py from Whisper), never
  typed into components; `src/data/audio-sizes.json` (from
  `scripts/audio-sizes.py`) the download sizes; `src/data/audio-envelopes.json`
  (from `scripts/audio-envelope.py`) the loudness strip the waveform draws;
  `src/data/timing.json` the sing-along start times (per stanza and line,
  and per word for the lines the aligner heard, null otherwise) that
  `LyricsReader` lights by (the kit's `activeLyricsPosition` and
  `activeLyricsWord`). Generated by
  `scripts/timing/` (Whisper word timestamps aligned to the lyrics, README
  "Timing the lyrics"), or by hand on the `/time/$track` page; missing songs
  read by scroll. The kit's `toLrc` writes the same data out as an LRC
  file and `lyricsToText` as plain text for the clipboard (`copyText` in
  `lib/share.ts`). Both JSON files are laid out by their scripts and
  excluded from Prettier. `src/data/suno-catalog.json` is the Suno library
  as logged on 2026-10-06 (title, creation date, model, duration, style
  prompt per song), enriched by `scripts/suno-catalog.py` with `appId`,
  `addedToApp`, the album description and file locations, plus `source:
"app"` entries for album songs the log missed; `suno-catalog.test.ts`
  checks it against `TRACK_ORDER`. Re-run the script (with `--dates` for
  `written`) after adding a song. `--suno-ids` fills each album song's
  `sunoId` from the public Suno profile (the website's own endpoint, not a
  documented API: a song-drop step, never called from the app), matching
  on title, length and style prompt, with `SUNO_IDS` for songs titled
  differently there; `data/suno-link.ts` turns it into `sunoSongUrl`, which
  Now Playing's "…" menu ("Open on Suno") and the static pages
  (`urls.suno`) read. A song with no public Suno song has no link. The download zips live in the ignored
  `downloads/` folder:
  `scripts/lyrics/import-suno.py` reads sheets from them (`--only=id,id`
  with `--force` replaces a few; re-run `scripts/timing/align.py` for those
  ids after, the timing follows the sheet) and `scripts/audio-convert.py`
  turns their M4A into MP3 or WAV with ffmpeg. A drop can also come with
  no zip, from Suno's official MCP server (`suno`) in a session: the
  results are saved under `downloads/` by song id and the same scripts read
  them (`suno-records/<id>.json`, an `audio-retrieve` record, is a sheet
  for `import-suno.py`; `suno-alignment/<id>.json`, an
  `audio-lyrics-alignment` result, becomes a transcript pass through
  `scripts/timing/from-suno.py`, no Whisper needed; `suno-library.json`,
  the `library-list` items, is what `--suno-ids` matches when it exists,
  public songs only). The reads are free; `audio-download` spends a
  download credit per song and is asked for first; audio never comes from
  Suno's CDN. README "From Suno's MCP server".
  `src/data/collections.ts` groups the songs by theme into the albums
  (`COLLECTIONS` in display order, each with the `cover` song that stands for it; the last, `elementals`, mirrors the album Dustin published on Suno, in its order;
  `COLLECTION_OF` typed over every `TrackId` so a new song must be placed);
  `src/lib/sort.ts` orders the Songs list (`sortTracks`, `groupTracks` for
  the albums, `groupTracksByMonth` for the timeline, newest first) and the
  `SortButton` offers the orders in a `SheetAction`.
- `src/components/` app compositions on the published packages: no forks.
  The kit supplies the shell, `MediaRow`, `MediaPlayer` (the `/time` bar),
  `MediaPlayButton`, `MediaScrubber`, `MediaWaveform`, `MotionMarquee
overflowOnly`, `MotionTextMorph maxChars` (it morphs per character again from
  motion 0.16.1; 0.12 to 0.16.0 only faded), `SheetAction` `checked`,
  `useHotkeys`, `useMediaSession`, `filterByText`, `shareLink`,
  `downloadUrl`/`downloadText` and `formatTime`. What is still app-level and
  why: `LyricsReader` and `LyricsSplit` (the kit's `MediaLyricsReader` and
  `MediaLyricsSplit` style the sung line with a glow only, no glass pill or
  halo, fade the pane with a mask, which stops the glass frosting, have no
  per-stanza fade-up, and do not re-centre the sung line when the pane
  resizes as the player folds, and follow the sung stanza rather than the
  line, so a verse taller than the pane runs past its edges; those are the
  upstream asks),
  `NowPlayingCard` and `NowPlayingBar` (the kit's `MediaPlayer` has no slot
  for a description or the waveform, so the unfolded control is composed
  here: `MediaScrubber` in the card, `MediaWaveform` as the bar's slider,
  shuffle and repeat flanking the transport, and a chevron on each that
  folds or unfolds by hand; `lyrics.tsx` keeps that choice per song),
  `MiniPlayer` (kept instead of
  `MediaNowPlayingBar` for the progress ring around play),
  `PlayFan` (the kit has no fan on an arc, and `NavBottomCenter` takes only
  `onClick`, with no hold props or aria pass-through: `use-fan-gesture.ts`
  listens on the document for `[data-slot="nav-bottom-center"]`, eats the
  click after a hold and sets `aria-haspopup`/`aria-expanded` on it; the
  scrim sits at z-50 and the fan at z-65 around the nav's forced z-60; the
  Dial's band frosts through a `mask-image` on the glass itself, since
  `clip-path` alone frosts its whole box in Chrome),
  `TrackRow` (song data on `MediaRow`, with a play control that opens Now
  Playing), `SongPicker` (`MobileListPicker` items have no trailing glyph
  and need a `value`, and More's download and Drive pickers show a download
  or link glyph per row with no chosen song), `TagPill` (`Pill` at the
  kit's smallest readable step), `ArtworkStage` (the art is
  `min(216px, 28dvh)` so the stage's actions stay above the mini player on
  short phones). `SwipeRow` keeps its action strip mounted behind a closed
  row, which shows through this app's translucent `--card`, so the
  tracklist has no swipe actions.
- `src/screens/profile.tsx` the creator profile: a `MobilePageHeader`, a
  card with the Suno link, then one glass panel per insight from
  `src/components/insights/` (`InsightPanel` wraps the kit's
  `SectionHeader`): `KpiCard` + `MotionNumber`, `KpiProgressBar` +
  `SegmentedControl`, `Timeline`, `ChartArea` + `KpiTracker`,
  `ChartRadialBar` + `MobileProgressRing`, `ChartSankey` (Cinematic fanned
  to its counted pairs), the charts on `variant='gradient'`. The style
  orbs and the duration range bars are hand-made (no packed-bubble chart
  in the kit; its boxplot is vertical and marks a median, the export an
  average). The recharts-based charts make the profile chunk about 138 kB
  gzipped; it stays lazy. Figures come only from
  `src/data/creator-insights.ts`, transcribed from Suno's export image
  (`asOf`, a refresh note at the top, a consistency test). A tapped style
  opens `StyleSongsSheet`: the album songs whose Suno style names it
  (`songsInStyle` in `data/suno-style.ts`).
- `src/screens/release-guide.tsx` the release guide at `/release` (no tab
  and no link from More: reached by URL; `?tab=spotify|youtube|rights`,
  the first chapter stays out of the URL). Research into putting the Suno
  songs on Spotify and YouTube, in four chapters from
  `src/components/release-guide/` on the profile's `InsightPanel`, with the
  kit's `Steps`, `Alert`, `DataRows`, `KpiCard`, `SegmentedControl` and
  the blocks' `CitationSources` and `InlineCitation`. Every word and figure
  comes from `src/data/release-guide.ts` (`asOf`, each finding marked
  verified, one source or unconfirmed, and cited; the library counts are
  read from `suno-catalog.json`); a test checks every listed source is
  cited. Prices and platform rules there go stale: re-research, then bump
  `asOf`. Not in the static site or the sitemap.
- `src/styles/index.css` the token contract, the three presets, the brand
  default (light paper / dark navy, scoped `:root:not([data-theme])`),
  the voice tokens (`--fire`, `--water`, one set per song, named by the
  id) and the accent on `:root[data-track]`, which out-ranks every theme.
  `usePageMeta` sets the open song's `--track-*` (from its voice) and the
  kit's `--media-*` accent (`mediaAccentVars`, deep and glow from the
  voice) inline on `<html>`, so there is no CSS block per song. The
  profile has its own palette, never the playing song's: one fire-to-water
  ramp (`--ramp-fire`/`--ramp-water`, the deep voices in light and the
  bright ones in dark, mixed `in oklch decreasing hue` for ember, rose,
  violet, ocean), the `--style-*` tokens placed on it by rank, and
  `.style-ramp` on the screen root setting the kit's `--chart-1..10` along
  it with `--primary` pinned to the fire end. The `glass-orb`, `glow-dot`,
  `meter-glow` and `tracker-sheen` utilities give its marks the glass
  treatment (no borders or outlines).

- The site without JavaScript: `src/static-site/` (pure, tested by
  `static-site.test.ts`) turns the app's own data into text, and the
  `staticSite` plugin in `vite.config.ts` loads it with Vite's
  `runnerImport` and writes it on `pnpm build`: the homepage index and
  album JSON-LD inside `index.html` (through `transformIndexHtml`, so the
  service worker hashes the final page), `dist/lyrics/<id>/index.html` (and
  `kinetic/<id>` for a film) with that song's head tags, article and
  JSON-LD, and `llms.txt`, `llms-full.txt`, `songs.json`, `sitemap.xml` and
  `songs/<id>.md`. Caddy serves a song page before its SPA fallback
  (a `file` matcher trying `{path} {path}/index.html /index.html`); the service worker
  ignores the pages and the text files. The text sits inside `#root` and
  the app replaces it; `html.js .static-site` in `index.html` keeps it
  transparent until then (never `display: none`, and it shows after six
  seconds if the app has not mounted). A new song needs nothing for this
  beyond `python3 scripts/share-images.py` for its preview image
  (`public/assets/og/<id>.jpg`). Lyrics are published exactly as the sheet
  has them; catalogue entries with no `appId` are never published; a
  `styleTruncated` prompt is labelled truncated, never completed. There is
  no hand-written sitemap or JSON-LD to keep in step.
  `scripts/caddy-check.sh` (CI, after the build; Docker locally) serves
  `dist/` with the deploy's Caddyfile and checks the pages, the text
  files' types and the 404 for a missing text file: change the Caddyfile
  only with that check passing.
- Share a moment: `/lyrics/$track?line=<stanza>-<line>` (1-based, labels
  counted; `lib/moment.ts` parses, addresses and times it, a dash because
  the router's JSON search parsing turns `3.10` into 3.1). `LyricsReader`
  takes `marked` (centres the line once by layout offsets, `data-marked`
  rim in `--primary`) and `onLineMenu`; `use-line-hold.ts` fires it on a
  450 ms hold, a right click or the menu key. The pane scrolls, so the
  touch is not taken as the play fan takes it: the lines are
  `pointer-coarse:select-none` with the iOS callout off, and the click a
  hold leaves is eaten at the document (it would land on the new sheet's
  scrim and close it). The line `SheetAction` and the "Play from here"
  pill live in `screens/lyrics.tsx`. A line link previews as its song.
- Film links: `TrackRow` shows a `TagPill` "Film" for `KINETIC_SONGS`
  (not in pickers); `FilmLink` in `now-playing.tsx` is a real `Link`
  styled with `buttonVariants` (the kit's `Button` with `render` gives an
  anchor `role=button`), in the card's style row and on the bar.
- `src/kinetic/` the kinetic lyric films, at `/kinetic/$track` (`screens/kinetic.tsx`):
  the one route outside `PhoneShell` (`__root.tsx` branches on it), full
  window, forced dark. `songs.ts` directs a song (per line: hero word,
  scene cues, and whether the hero is cast in solid letters or sand; per
  word: its material; per section: accent, energy and line style),
  `materials.ts` is the library of looks, entrances and motions,
  `timeline.ts` builds the lines, the section cards and the `KineticFrame`
  the scene reads (`types.ts`, twenty-six cues plus the solid and sand
  hero; a cue can wait for a word of its line, a section can add cues to
  all its lines, and `moments` hold a cue by the clock), `text-engine.ts` draws the typography as plain DOM for any song
  time (imperative, no React per frame; a gradient needs
  `background-clip: text` per letter, so glows are a blurred copy behind,
  never `text-shadow`), `stage.ts` holds the two stages (1920x1080, and
  1080x1920 for a window narrower than 0.8, each with its layout constants
  and `heart`, the clockwork heart's place) and the pose maths both layers
  share, `layout.ts` the stack arithmetic and the fit check (`?check=1` in
  dev lists lines that overlap, leave the margins or cross the heart),
  `signals.ts` what the film hears (a live analyser from `lib/audio.ts`
  while the song plays, the precomputed pulse otherwise and for held
  frames), `scene*.tsx` is one react-three-fiber canvas with
  `@react-three/postprocessing` bloom, the kit's in-canvas `SparkField`
  and `GlowTrail` (`Studio` is a procedural drei `Environment` the metal
  reflects; the kit's Scene/Stage/Backdrop components each open
  their own WebGL context, so they are not used here), `scene-solid.tsx`
  (extruded hero letters from `cinzel-black.typeface.json`, written by
  `scripts/kinetic-font.mjs`; transparent materials at render order 80 so
  they draw over the hush veil) and `scene-sand.tsx` (grains sampled from
  the hero's glyphs, placed in stage space by the same pose),
  `scene-cover.tsx` (the song's own cover from `TRACKS[id].art`: the picture
  resolving in the intro, its gold as grains, a wash, the perched figure
  cut from it, the wings of `wing.ts`). The clockwork heart (cue `orb`) is light, not a model: always at `stage.heart` in the rings, only on
  lines about the heart, pulse or machine, and lines that share its frame
  are laid out clear of it (`line.reserve`). The effects are ports of the real ones, not
  look-alikes: `scene-runes.tsx` is the Runic Alphabet showpiece's shader
  (react-ui-animation-examples), `scene-aurora.tsx` the app's aurora curtains (rise and
  choir), the Shader Lines showpiece's rings (the clockwork heart, cue
  `orb`) and the Shader Hero showpiece's filaments (wire, the bridge), `scene-constellation.tsx` a few real constellations drawn
  simply (he found a generated web of lines too complicated). The film sets
  `solo` in the player store so its song ends without a hand-off, and shows
  a poster until it is played. When an effect looks cheap,
  find its source in those repos and port that. A line keeps leaving for
  `TAIL` seconds after the next lands, so hand-offs overlap. The grade is cold
  (navy, teal, silver, aurora violet); gold only where the lyric says gold.
  Readability is a rule: `scene-guard.tsx` shades the scene behind the words' box
  (`timeline.guard`, written by the text engine), materials keep a
  brightness floor, and late words rush their entrance; after changing an
  effect or a material, look at every line at rest in both orientations. `lib/audio.ts` owns the
  one Web Audio graph: a song loads with CORS only after the media origin
  answers a HEAD probe (the R2 rule allows the site and localhost:4600),
  never on iOS, and the analyser attaches only to a clean source, because
  an element without CORS routed into a graph plays silence. The text
  layer writes each cast hero's box and pose into its `HeroWord`; the scene
  hides nothing itself: the DOM hero of a cast word is simply not painted.
  Everything is a function of song time (no springs, no accumulated state
  beyond cosmetic drift), which is what keeps `?t=&hold=1` honest. The
  first three frames draw every material once, tiny, to compile shaders
  before the song needs them. React owns only the header
  (`MotionTextMorph`), the section cards (`MotionText`, `MotionSparkles`)
  and the controls. The clock is `getAudio().currentTime`; `?t=&hold=1`
  freezes a frame for screenshots.

## Dust UI rules (house rules, non-negotiable)

- Semantic tokens only: `bg-primary`, `text-muted-foreground`,
  `var(--track-glow)`. No raw palette utilities, hex, or pixel radii.
- Import from `@dust-ui/*` first. New UI checks the library before it is
  written. The `@dust-ui-source/<name>` door only to fork or to take a
  component newer than the last publish; a fork records its delta in
  `../dust-ui/specs/`.
- No `asChild`: polymorphism is `render={<Link/>}`. Base UI state hooks
  are `data-active:` style, never `data-[state=...]`.
- `AppearanceProvider` owns dark mode and presets (`main.tsx`); never
  query `prefers-color-scheme` yourself. The accent and font sections of
  the drawer are hidden on purpose: the track owns the accent, the album
  owns the faces.
- `MotionProvider` mounts once at the root; under reduced motion show the
  end state, never leave content at `opacity: 0`.

## Verifying visually

Headless Chromium cannot launch in this WSL2 environment, but Windows
Chrome can be driven from WSL: `'/mnt/c/Program Files/Google/Chrome/
Application/chrome.exe' --headless=new --screenshot=... --window-size=...
http://localhost:4600/`. Desktop Chrome clamps the window to about 500px
wide, so the phone layout is verified through the 393px `DeviceFrame`
(open the app at 1440px), not through a 390px window.

## The dust-ui MCP

`.mcp.json` ships the shadcn MCP server and `components.json` declares the
`@dust-ui` and `@dust-ui-source` registries. Approve the server once with
`/mcp`. The registries are dust-ui's token-gated catalogue on its private
repo's `registry` branch
(`https://raw.githubusercontent.com/dgfisher2021/dust-ui/registry/r/...`,
`source/` for the fork door), sent with `Authorization: token
${DUST_UI_REGISTRY_TOKEN}` from the git-ignored `.env.local` (a token with
read access to dust-ui). dust-ui's GitHub Pages is gone. Offline, serve
dust-ui's compiled registry locally (`python3 -m http.server 4180 --bind
127.0.0.1 --directory <dust-ui>/apps/docs/public`) and point both URLs at
`http://127.0.0.1:4180/r/...`; the server reads `components.json` once at
start, so restart the session after a swap. The
`@dust-ui` door's descriptions are boilerplate: the real ones are the
`description` prop of dust-ui's docs routes and the props are in the
installed `node_modules/@dust-ui/ui/dist/<name>.d.ts`.

## Deploy

`main` deploys to Railway behind Cloudflare at https://music.dgfisher.com,
the way dust-ui ships ui.dgfisher.com. `.github/workflows/ci.yml`
classifies the diff (drafts and prose-only diffs run nothing more), then
lints, tests and builds at base `/`; on `main`, while the repo variable
`DEPLOY_ENABLED` is `true`, it copies `dist/` to `deploy/railway/site/` and
`railway up`s that folder (Caddy: SPA fallback, hashed `/assets/`
immutable, everything else `no-cache`, text-only compression, byte ranges
for the songs) to the service `web` with the secret `RAILWAY_TOKEN`, a
project token. The service has no repo connected. The songs and hook
videos are not in that upload: they live in the R2 bucket
`fire-and-water-media` at https://media.dgfisher.com, versioned by content
hash in `src/data/media.json` (`pnpm media:sync` uploads what changed;
`mediaUrl()` in `src/lib/media.ts` adds `?v=` when `VITE_MEDIA_BASE` is
set, else serves `public/`). CI checks the manifest, and on `main` with the
`MEDIA_BASE` variable verifies every file answers there, then drops the
media from `dist/`. A new or replaced song needs `pnpm media:sync` before
merge. The README has the one-time setup. Installing `@dust-ui/*`
needs the repo secret `DUST_UI_READ_TOKEN` (classic PAT, `read:packages`):
the packages belong to the `dust-ui` org and this repo does not, so the
workflow token cannot be granted access to them.

## Docs

Specs, analysis and plans live in `claude/`. The README explains the
features; keep code comments short.
