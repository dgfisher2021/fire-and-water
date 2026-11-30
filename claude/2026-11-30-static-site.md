# The site without JavaScript (2026-11-30)

music.dgfisher.com is a single page app, so a fetch that runs no JavaScript
got the head of `index.html` and an empty `#root`. This change publishes
every song as text at build time, from the data the app itself uses. The
README section "Reading the site without JavaScript" is the reference; this
file records the decisions and what was found on the way.

## Decisions

- **Loading the data.** `src/static-site/` imports `tracks.ts`, the
  collections and the catalogue as the app does. The build loads it with
  Vite's `runnerImport`, which resolves `import.meta.glob`, the JSON imports
  and the `@` alias with no dev server; vitest imports the same module
  directly. `share.json` and its script's JSON half are gone: the head tags
  now come from the same module. `scripts/share-data.py` became
  `scripts/share-images.py` and only writes the preview images.
- **The flash.** The text is inside `#root` and `createRoot` replaces it.
  The pre-paint script adds a `js` class and `html.js .static-site` is
  transparent, so a browser that runs scripts never paints it, while the
  HTML is the same for everyone and a reader with no scripts sees it at full
  opacity. If the app has not mounted after six seconds the class comes off
  and the text shows. No `display: none`, no user-agent test.
- **The homepage** goes in through `transformIndexHtml`, during the bundle,
  so the service worker's hash of `index.html` is of the final page. Song
  pages and text files are written after the bundle, as the share pages
  were.
- **Markdown** lives at `/songs/<id>.md`. No route uses `/songs`.
- **Audio URLs** follow `mediaUrl()`: the media CDN with `?v=` when
  `VITE_MEDIA_BASE` is set (the deploy), else the site.
- **Kinetic pages** carry the same article as the song's lyrics page.
- **JSON-LD**, checked against schema.org on 2026-11-30: `MusicRecording`
  with `recordingOf` a `MusicComposition` whose `lyrics` is a `CreativeWork`
  with `text`; `audio` is an `AudioObject` (the old block passed a bare
  URL); the album's `numTracks` and `track` come from `TRACK_ORDER`.
- **robots.txt** is unchanged. There is no robots directive for llms.txt;
  the convention is only that the file sits at the root.
- **The service worker** has `navigateFallbackDenylist` for `.txt`, `.md`,
  `.json` and `.xml`, or a returning visitor's browser would be handed the
  app shell at `/llms.txt`.

## Found and fixed

- `/lyrics/<id>/` with a trailing slash froze the tab, on the live site too:
  the route's `beforeLoad` redirected any path not ending in
  `/lyrics/<id>`, and the redirect landed on the same address. It now
  ignores a trailing slash.
- The hardcoded JSON-LD said 58 tracks; it is generated now (119).

## Found, not fixed

- `index.html`'s title, description and Open Graph text, and the PWA
  manifest's description, still say "Three original songs".
- A text address that does not exist (`/songs/nope.md`) gets Caddy's SPA
  fallback: the app shell, under a markdown content type. Giving those a
  404 needs the Caddyfile's `try_files` moved into `handle` blocks, and
  Caddy could not be run here to test that (Docker was not running), so the
  Caddyfile change is only the three `header` lines.
- `vite preview` has no `{path}/index.html` rule, so locally a song page is
  read at `/lyrics/<id>/` (with the slash); Caddy serves it at both.
- Thirteen songs in the app have no style prompt on file at all: Water and
  Fire, Dust I Become, Drowning but I Still Rise, Eve of the Nightsong,
  Finally Get It?, Plot Twist, Self-Taught Developer, Then Don't, Forgot To
  Catch Me, the two Dream, Deduce, Design mixes, When I Say No… and Ashes to
  Stardust. Their pages say so.

## Truncated style prompts (56)

Published as on file and labelled truncated. To backfill, replace `style`
in `src/data/suno-catalog.json` and set `styleTruncated` to false.

baritone, memories, hearts, mercy, raven, beautiful, waves, devil, county,
toomuch, better, hypnotic, name, rewrite, legend, node, binary,
constellations, resolve, heavy, love, neofolk, ritual, refuse, kindred,
anglais, elements, edm, boss, carry, prompt, plotlight, potential, whales,
valkyrie, mashup, shanty, yours, breathe, ocean, loop, lament, echoes, team,
bitter, mustang, neuro, feelfree, dopamine, firemix, wildfolk, bittercut,
bending, operatic, prince, sleepless.

## Verification

- `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`.
- With no JavaScript, against `pnpm preview`: a known lyric line on
  `/lyrics/fire/`, `/lyrics/baritone/`, `/lyrics/mirror/` (the newest song)
  and `/lyrics/espoir/` (French), and all 241 site links in `llms.txt`
  resolve.
- `fw-pw/static-site-probe.cjs` in Chrome: home, albums, lyrics (with and
  without the slash), more and the kinetic film mount with no page errors;
  the text's opacity was 0 on every frame before the app mounted, also with
  the bundle held back two seconds; with the bundle blocked the text shows
  after the delay; with JavaScript off the song page and the homepage read
  and scroll.
