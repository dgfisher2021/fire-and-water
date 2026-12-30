import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, runnerImport, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import { VitePWA } from 'vite-plugin-pwa'

const SITE = 'https://music.dgfisher.com'
const SHARE_TAGS =
  /\s*<title>[\s\S]*?<\/title>|\s*<link rel="canonical"[^>]*>|\s*<meta\s+(?:name="description"|(?:property|name)="(?:og|twitter):[^"]*")[^>]*>/g
const ROOT_DIV = '<div id="root"></div>'
const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** What src/static-site/index.ts returns, as far as the plugin reads it. */
type StaticBuild = {
  home: { body: string; jsonLd: string }
  songs: {
    id: string
    title: string
    description: string
    film: boolean
    body: string
    jsonLd: string
  }[]
  files: Record<string, string>
}
type StaticModule = {
  buildStaticSite: (options: { site: string; mediaBase: string }) => StaticBuild
}

/** Swaps one exact piece of the page for another, and fails the build if it is not there. */
function swap(html: string, from: string, to: string, what: string) {
  if (!html.includes(from))
    throw new Error(`static-site: no ${what} to replace`)
  return html.replace(from, () => to)
}

/**
 * The site as plain text for readers that run no JavaScript (crawlers, link
 * previews, language models), from the app's own data in src/static-site:
 * the homepage's index of songs and JSON-LD inside index.html, a page per
 * song link with that song's head tags, article and JSON-LD, and llms.txt,
 * llms-full.txt, songs.json, sitemap.xml and songs/<id>.md beside them.
 * The content sits inside #root, so the app replaces it when it mounts.
 */
function staticSite(): Plugin {
  let root = process.cwd()
  let outDir = 'dist'
  let built: StaticBuild
  const jsonLdTag = (json: string) =>
    `<script type="application/ld+json">${json}</script>`
  return {
    name: 'static-site',
    apply: (_, env) => env.command === 'build' || Boolean(env.isPreview),
    configResolved(config) {
      root = config.root
      outDir = path.resolve(config.root, config.build.outDir)
    },
    // The module runner resolves import.meta.glob and the JSON imports as the app build does.
    async buildStart() {
      const { module } = await runnerImport<StaticModule>(
        '/src/static-site/index.ts',
        {
          root,
          configFile: false,
          logLevel: 'error',
          resolve: { alias: { '@': path.resolve(root, 'src') } },
        }
      )
      built = module.buildStaticSite({
        site: SITE,
        mediaBase: process.env.VITE_MEDIA_BASE ?? '',
      })
    },
    // In the bundle, not after it, so the service worker hashes the final page.
    transformIndexHtml(html) {
      const withBody = swap(
        html,
        ROOT_DIV,
        `<div id="root">${built.home.body}</div>`,
        'root element'
      )
      return swap(
        withBody,
        '</head>',
        `  ${jsonLdTag(built.home.jsonLd)}\n  </head>`,
        'head'
      )
    },
    // Caddy serves /lyrics/<id> from its directory; vite preview needs telling.
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const [pathname, query] = (req.url ?? '').split('?')
        const page = path.join(outDir, pathname, 'index.html')
        if (
          pathname.length > 1 &&
          !pathname.endsWith('/') &&
          !path.extname(pathname) &&
          fs.existsSync(page)
        )
          req.url = `${pathname}/index.html${query ? `?${query}` : ''}`
        next()
      })
    },
    closeBundle() {
      const shell = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8')
      const bare = shell.replace(SHARE_TAGS, '')
      const page = (
        route: string,
        title: string,
        song: StaticBuild['songs'][number]
      ) => {
        const text = escapeHtml(song.description)
        const image = `${SITE}/assets/og/${song.id}.jpg`
        const head = `
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${text}" />
    <link rel="canonical" href="${SITE}${route}" />
    <meta property="og:type" content="music.song" />
    <meta property="og:site_name" content="Fire &amp; Water" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${text}" />
    <meta property="og:url" content="${SITE}${route}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${text}" />
    <meta name="twitter:image" content="${image}" />`
        let html = swap(bare, '</head>', `${head}\n  </head>`, 'head')
        html = swap(html, built.home.body, song.body, 'homepage body')
        html = swap(
          html,
          jsonLdTag(built.home.jsonLd),
          jsonLdTag(song.jsonLd),
          'JSON-LD'
        )
        const dir = path.join(outDir, route)
        fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(path.join(dir, 'index.html'), html)
      }
      for (const song of built.songs) {
        page(`/lyrics/${song.id}`, `${song.title} · Fire & Water`, song)
        if (song.film)
          page(`/kinetic/${song.id}`, `${song.title} · the kinetic film`, song)
      }
      for (const [file, content] of Object.entries(built.files)) {
        const target = path.join(outDir, file)
        fs.mkdirSync(path.dirname(target), { recursive: true })
        fs.writeFileSync(target, content)
      }
    },
  }
}

export default defineConfig({
  // music.dgfisher.com serves from the root; VITE_BASE_PATH builds for a subpath.
  base: process.env.VITE_BASE_PATH ?? '/',
  // 4600 extends the dust-ui 4xxx port block (docs 4100 ... real-estate 4500).
  server: { port: 4600 },
  plugins: [
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
    staticSite(),
    VitePWA({
      // A new version waits for lib/app-update.ts: autoUpdate reloads the page mid-song.
      registerType: 'prompt',
      includeAssets: ['assets/*.webp', 'assets/*.png', 'robots.txt'],
      manifest: {
        name: 'Fire & Water - Dustin & Alex',
        short_name: 'Fire & Water',
        description:
          'Original songs by Dustin Fisher. Listen, and read the lyrics as each song plays.',
        start_url: '.',
        display: 'standalone',
        background_color: '#0a0e1a',
        theme_color: '#0a0e1a',
        icons: [
          { src: 'assets/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'assets/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
      workbox: {
        // App shell, artwork and latin fonts precache; audio never does:
        // cached full bodies break range requests (seeking) in some browsers.
        globPatterns: ['**/*.{js,css,html,woff2,webp,png,svg,webmanifest}'],
        globIgnores: [
          '**/*.m4a',
          '**/*.mp3',
          '**/*.mp4',
          '**/*-cyrillic*',
          '**/*-vietnamese*',
          '**/*-latin-ext*',
          // The per-song pages are for crawlers; the app shell serves people.
          'lyrics/**',
          'kinetic/**',
          'assets/og/**',
        ],
        navigateFallback: 'index.html',
        // The text files are documents of their own, not routes of the app.
        navigateFallbackDenylist: [/\.(?:txt|md|json|xml)$/],
        runtimeCaching: [
          { urlPattern: /\.(m4a|mp3|mp4)(\?|$)/, handler: 'NetworkOnly' },
        ],
      },
    }),
  ],
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, './src') },
    // One React instance alongside the @dust-ui/* peer ranges.
    dedupe: ['react', 'react-dom', 'motion'],
  },
})
