import { KINETIC_SONGS } from '@/kinetic/songs'
import audioSizes from '@/data/audio-sizes.json'
import { COLLECTIONS, COLLECTION_OF } from '@/data/collections'
import mediaVersions from '@/data/media.json'
import catalog from '@/data/suno-catalog.json'
import { sunoSongUrl } from '@/data/suno-link'
import { ALBUM, TRACKS, TRACK_ORDER, type TrackId } from '@/data/tracks'

/** Where the build is published; the media base is empty when songs ship with the site. */
export type SiteOptions = { site: string; mediaBase: string }

export type StaticSong = {
  id: TrackId
  position: number
  title: string
  artist: string
  dedication: string
  written: string
  lang: string
  voice: string
  description: string
  durationSeconds: number
  album: { key: string; label: string }
  /** The Suno style prompt on file, or null when none was logged. */
  stylePrompt: string | null
  /** True when the prompt on file was cut short by the log it came from. */
  stylePromptTruncated: boolean
  sunoModel: string | null
  art: { full: string; thumb: string; preview: string }
  audio: { url: string; file: string; type: string; bytes: number | null }
  /** `suno` is the song's own page on Suno, null when it has no public song there. */
  urls: {
    page: string
    markdown: string
    film: string | null
    suno: string | null
  }
  lyricsSource: 'sheet' | 'transcribed'
  /** Stanzas of lines exactly as the sheet has them; a [bracketed] line is a section tag. */
  lyrics: string[][]
  /** The same words as text: a line per line, a blank line between stanzas. */
  lyricsText: string
}

export type StaticSite = {
  options: SiteOptions
  name: string
  artist: string
  author: string
  tagline: string
  about: string
  sunoUrl: string
  songs: StaticSong[]
}

/** A line wrapped in [brackets] is a section or voice tag, not a sung line. */
export const isSectionTag = (line: string) =>
  line.startsWith('[') && line.endsWith(']')

const CATALOG = new Map(
  catalog.songs.filter((s) => s.appId).map((s) => [s.appId as string, s])
)
const VERSIONS: Record<string, string> = mediaVersions
const SIZES: Record<string, number> = audioSizes
const AUDIO_TYPE: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
}

/** The song as the app plays it: the media CDN with its content hash, else the site itself. */
function audioUrl(file: string, { site, mediaBase }: SiteOptions) {
  if (!mediaBase) return `${site}/${file}`
  const version = VERSIONS[file]
  return `${mediaBase}${file}${version ? `?v=${version}` : ''}`
}

/** Every song in the app, in album order, with absolute URLs. Catalogue entries with no appId never appear. */
export function staticSite(options: SiteOptions): StaticSite {
  const { site } = options
  const songs = TRACK_ORDER.map((id, i): StaticSong => {
    const t = TRACKS[id]
    const logged = CATALOG.get(id)
    const album = COLLECTIONS.find((c) => c.key === COLLECTION_OF[id])
    return {
      id,
      position: i + 1,
      title: t.title,
      artist: ALBUM.artist,
      dedication: t.dedication,
      written: t.written,
      lang: t.lang,
      voice: t.voice,
      description: t.description,
      durationSeconds: t.duration,
      album: { key: COLLECTION_OF[id], label: album?.label ?? '' },
      stylePrompt: logged?.style || null,
      stylePromptTruncated: Boolean(logged?.style && logged.styleTruncated),
      sunoModel: logged?.version ?? null,
      art: {
        full: `${site}/${t.art.full}`,
        thumb: `${site}/${t.art.thumb}`,
        preview: `${site}/assets/og/${id}.jpg`,
      },
      audio: {
        url: audioUrl(t.audioFile, options),
        file: t.audioFile,
        type: AUDIO_TYPE[t.audioFile.split('.').pop() ?? ''] ?? 'audio/mpeg',
        bytes: SIZES[t.audioFile] ?? null,
      },
      urls: {
        page: `${site}/lyrics/${id}`,
        markdown: `${site}/songs/${id}.md`,
        film: id in KINETIC_SONGS ? `${site}/kinetic/${id}` : null,
        suno: sunoSongUrl(id) ?? null,
      },
      lyricsSource: t.lyricsSource,
      lyrics: t.lyrics,
      lyricsText: t.lyrics.map((stanza) => stanza.join('\n')).join('\n\n'),
    }
  })
  return {
    options,
    name: ALBUM.title,
    artist: ALBUM.artist,
    author: 'Dustin Fisher',
    tagline: ALBUM.tagline,
    about: ALBUM.about,
    sunoUrl: ALBUM.sunoUrl,
    songs,
  }
}

/** "4:17" from seconds. */
export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`

/** What every output says about a style prompt that was cut short. */
export const TRUNCATED_NOTE =
  'Truncated: the prompt on file was cut short, and the rest is not recorded.'
