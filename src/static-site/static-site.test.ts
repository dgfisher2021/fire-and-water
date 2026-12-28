import { describe, expect, it } from 'vitest'
import catalog from '@/data/suno-catalog.json'
import { TRACKS, TRACK_ORDER } from '@/data/tracks'
import { isSectionTag } from './content'
import { escapeHtml } from './html'
import { buildStaticSite } from './index'

const SITE = 'https://music.example'
const built = buildStaticSite({ site: SITE, mediaBase: '' })
const pages = new Map(built.songs.map((s) => [s.id, s]))
const json = JSON.parse(built.files['songs.json']) as {
  count: number
  songs: {
    id: string
    lyrics: string[][]
    lyricsText: string
    stylePrompt: string | null
    stylePromptTruncated: boolean
    art: { full: string }
    audio: { url: string }
    urls: { page: string; markdown: string; suno: string | null }
  }[]
}
const previews = Object.keys(import.meta.glob('../../public/assets/og/*.jpg'))

// What the build publishes for readers that run no JavaScript. A new song
// in TRACK_ORDER must show up in every output with no further step.
describe('the static site', () => {
  it('has a page body, a markdown file and a songs.json entry for every song', () => {
    expect(built.songs.map((s) => s.id)).toEqual([...TRACK_ORDER])
    expect(json.songs.map((s) => s.id)).toEqual([...TRACK_ORDER])
    expect(json.count).toBe(TRACK_ORDER.length)
    for (const id of TRACK_ORDER) {
      const page = pages.get(id)
      expect(page?.body, id).toContain(
        `<h1>${escapeHtml(TRACKS[id].title)}</h1>`
      )
      expect(built.files[`songs/${id}.md`], id).toContain(`id: "${id}"`)
    }
  })

  it('puts every lyric line of a song in its page and its markdown, as written', () => {
    for (const id of TRACK_ORDER) {
      const { lyrics } = TRACKS[id]
      const body = pages.get(id)?.body ?? ''
      const markdown = built.files[`songs/${id}.md`]
      const sung = lyrics.flat().filter((line) => !isSectionTag(line))
      if (lyrics.length) expect(sung.length, id).toBeGreaterThan(0)
      for (const line of lyrics.flat()) {
        expect(body, `${id}: ${line}`).toContain(escapeHtml(line))
        expect(markdown, `${id}: ${line}`).toContain(line)
      }
      expect(markdown, id).toContain(
        lyrics.map((stanza) => stanza.join('\n')).join('\n\n')
      )
    }
  })

  it('links a song to its own page on Suno wherever it has one', () => {
    const linked = json.songs.filter((s) => s.urls.suno)
    expect(linked.length).toBeGreaterThan(100)
    for (const song of json.songs) {
      const body = pages.get(song.id as (typeof TRACK_ORDER)[number])?.body
      const markdown = built.files[`songs/${song.id}.md`]
      if (!song.urls.suno) {
        expect(body, song.id).not.toContain('suno.com/song/')
        expect(markdown, song.id).toContain('suno: null')
        continue
      }
      expect(song.urls.suno).toMatch(
        /^https:\/\/suno\.com\/song\/[0-9a-f-]{36}$/
      )
      expect(body, song.id).toContain(`href="${song.urls.suno}"`)
      expect(markdown, song.id).toContain(`suno: "${song.urls.suno}"`)
      expect(built.files['llms-full.txt'], song.id).toContain(
        `Suno: ${song.urls.suno}`
      )
    }
  })

  it('makes each section tag a heading', () => {
    const body = pages.get('fire')?.body ?? ''
    expect(body).toContain('<h3>[Verse 1]</h3>')
    expect(body).toContain('You lit the fire<br />')
  })

  it('links every song page, markdown file, cover and recording by absolute URL', () => {
    for (const song of json.songs) {
      expect(song.urls.page).toBe(`${SITE}/lyrics/${song.id}`)
      expect(song.urls.markdown).toBe(`${SITE}/songs/${song.id}.md`)
      expect(song.art.full.startsWith(`${SITE}/assets/`), song.id).toBe(true)
      expect(song.audio.url.startsWith(`${SITE}/`), song.id).toBe(true)
      expect(built.home.body, song.id).toContain(`href="${song.urls.page}"`)
      expect(built.home.body, song.id).toContain(`href="${song.urls.markdown}"`)
      expect(built.files['llms.txt'], song.id).toContain(song.urls.markdown)
      expect(built.files['sitemap.xml'], song.id).toContain(
        `<loc>${song.urls.page}</loc>`
      )
    }
  })

  it('takes the recordings from the media CDN, with their version, when one is set', () => {
    const cdn = buildStaticSite({
      site: SITE,
      mediaBase: 'https://media.example/',
    })
    const fire = cdn.site.songs.find((s) => s.id === 'fire')
    expect(fire?.audio.url).toMatch(
      /^https:\/\/media\.example\/fire-and-water\.m4a\?v=\w+$/
    )
  })

  it('publishes only songs in the app, and labels the truncated style prompts', () => {
    const inApp = catalog.songs.filter((s) => s.appId)
    const outside = catalog.songs.filter((s) => !s.appId)
    const everything = Object.values(built.files).join('\n')
    for (const s of outside)
      if (s.style && !inApp.some((a) => a.style === s.style))
        expect(everything, s.title).not.toContain(s.style)
    const truncated = inApp.filter((s) => s.style && s.styleTruncated)
    expect(json.songs.filter((s) => s.stylePromptTruncated).length).toBe(
      truncated.length
    )
    for (const s of truncated) {
      const id = s.appId as string
      expect(pages.get(id as never)?.body, id).toContain('Truncated:')
      expect(built.files[`songs/${id}.md`], id).toContain(
        'style_prompt_truncated: true'
      )
    }
    expect(
      (built.files['llms-full.txt'].match(/^Truncated:/gm) ?? []).length
    ).toBe(truncated.length)
  })

  it('counts the album from the track list in the homepage JSON-LD', () => {
    const album = JSON.parse(built.home.jsonLd) as {
      numTracks: number
      track: { name: string; position: number }[]
    }
    expect(album.numTracks).toBe(TRACK_ORDER.length)
    expect(album.track.map((t) => t.name)).toEqual(
      TRACK_ORDER.map((id) => TRACKS[id].title)
    )
  })

  it('carries the lyrics in each song page JSON-LD', () => {
    for (const page of built.songs) {
      const data = JSON.parse(page.jsonLd) as {
        '@type': string
        recordingOf: { '@type': string; lyrics?: { text: string } }
      }
      expect(data['@type']).toBe('MusicRecording')
      expect(data.recordingOf['@type']).toBe('MusicComposition')
      const text = TRACKS[page.id].lyrics.map((s) => s.join('\n')).join('\n\n')
      if (text) expect(data.recordingOf.lyrics?.text, page.id).toBe(text)
      expect(page.jsonLd, page.id).not.toContain('<')
    }
  })

  // scripts/share-images.py writes them; a new song needs a re-run.
  it('has a link preview image for every song', () => {
    for (const id of TRACK_ORDER)
      expect(previews, id).toContain(`../../public/assets/og/${id}.jpg`)
  })
})
