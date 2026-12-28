import type { StaticSite, StaticSong } from './content'

/** ISO 8601 duration, as schema.org's `duration` expects: 257 seconds is PT4M17S. */
const isoDuration = (seconds: number) =>
  `PT${Math.floor(seconds / 60)}M${Math.round(seconds % 60)}S`

const artist = (site: StaticSite) => ({
  '@type': 'MusicGroup',
  name: site.artist,
  sameAs: site.sunoUrl,
})

const audio = (song: StaticSong) => ({
  '@type': 'AudioObject',
  contentUrl: song.audio.url,
  encodingFormat: song.audio.type,
})

/** The homepage: the album and every recording on it, in album order. */
export function albumJsonLd(site: StaticSite) {
  return {
    '@context': 'https://schema.org',
    '@type': 'MusicAlbum',
    name: site.name,
    byArtist: artist(site),
    url: `${site.options.site}/`,
    image: site.songs[0]?.art.preview,
    numTracks: site.songs.length,
    track: site.songs.map((song) => ({
      '@type': 'MusicRecording',
      name: song.title,
      position: song.position,
      url: song.urls.page,
      duration: isoDuration(song.durationSeconds),
      audio: audio(song),
    })),
  }
}

/** A song page: the recording, the composition it records, and the composition's lyrics. */
export function songJsonLd(site: StaticSite, song: StaticSong) {
  return {
    '@context': 'https://schema.org',
    '@type': 'MusicRecording',
    name: song.title,
    url: song.urls.page,
    description: song.description,
    image: song.art.full,
    dateCreated: song.written,
    duration: isoDuration(song.durationSeconds),
    inLanguage: song.lang,
    byArtist: artist(site),
    inAlbum: {
      '@type': 'MusicAlbum',
      name: site.name,
      url: `${site.options.site}/`,
    },
    audio: audio(song),
    ...(song.urls.suno && { sameAs: song.urls.suno }),
    recordingOf: {
      '@type': 'MusicComposition',
      name: song.title,
      inLanguage: song.lang,
      ...(song.lyricsText && {
        lyrics: {
          '@type': 'CreativeWork',
          inLanguage: song.lang,
          text: song.lyricsText,
        },
      }),
    },
  }
}

/** JSON for a script element: a "<" inside the data cannot end the element early. */
export const jsonLdText = (data: unknown) =>
  JSON.stringify(data).replace(/</g, '\\u003c')
