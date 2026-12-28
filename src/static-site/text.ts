import {
  TRUNCATED_NOTE,
  clock,
  type StaticSite,
  type StaticSong,
} from './content'

/** A YAML scalar that is always safe: a JSON string is a valid double-quoted YAML string. */
const yaml = (value: string | number | boolean | null) => JSON.stringify(value)

function frontMatter(song: StaticSong) {
  const fields: [string, string | number | boolean | null][] = [
    ['id', song.id],
    ['title', song.title],
    ['artist', song.artist],
    ['dedication', song.dedication],
    ['written', song.written],
    ['voice', song.voice],
    ['language', song.lang],
    ['album', song.album.label],
    ['position', song.position],
    ['duration_seconds', song.durationSeconds],
    ['description', song.description],
    ['style_prompt', song.stylePrompt],
    ['style_prompt_truncated', song.stylePromptTruncated],
    ['suno_model', song.sunoModel],
    ['lyrics_source', song.lyricsSource],
    ['cover', song.art.full],
    ['cover_thumbnail', song.art.thumb],
    ['audio', song.audio.url],
    ['page', song.urls.page],
    ['film', song.urls.film],
    ['suno', song.urls.suno],
  ]
  return fields.map(([key, value]) => `${key}: ${yaml(value)}`).join('\n')
}

/** One song as markdown: YAML front matter for the metadata, the lyrics as written for the body. */
export function songMarkdown(song: StaticSong) {
  const lyrics = song.lyricsText || 'No lyrics are on file for this song.'
  return `---\n${frontMatter(song)}\n---\n\n# ${song.title}\n\n${lyrics}\n`
}

function styleText(song: StaticSong) {
  if (!song.stylePrompt) return 'Style prompt: none on file.'
  const note = song.stylePromptTruncated ? `\n${TRUNCATED_NOTE}` : ''
  return `Style prompt: ${song.stylePrompt}${note}`
}

/** llms.txt: what the site is, who made it, and a link to everything else. */
export function llmsTxt(site: StaticSite) {
  const { options, songs } = site
  const truncated = songs.filter((s) => s.stylePromptTruncated).length
  const truncatedNote = truncated
    ? `${truncated} of them were cut short by the log they came from and are labelled as truncated; the missing text is not recorded anywhere. `
    : ''
  const rows = songs.map(
    (s) =>
      `- [${s.title}](${s.urls.markdown}): ${s.dedication}, written ${s.written}. Page: ${s.urls.page}`
  )
  return `# ${site.name}

> ${songs.length} original songs by ${site.author}, published as ${site.artist}, with their lyrics, dedications, cover art and recordings. The songs were made on Suno (${site.sunoUrl}).

${site.about}

The site is a single page app, so every song is also published as plain text. Each song page at ${options.site}/lyrics/<id> carries its full text in the HTML with no JavaScript needed. Lyrics are exactly as written, including section tags in [brackets], curly quotes and lines that are not in English.

Style prompts are the Suno prompts on file. ${truncatedNote}A song with no prompt on file says so.

## Everything in one place

- [llms-full.txt](${options.site}/llms-full.txt): every song's metadata, style prompt and lyrics in one file
- [songs.json](${options.site}/songs.json): every song as data, with absolute cover, audio and page URLs
- [sitemap.xml](${options.site}/sitemap.xml): every page

## Songs

${rows.join('\n')}
`
}

/** llms-full.txt: every song's metadata, style prompt and lyrics, in album order. */
export function llmsFullTxt(site: StaticSite) {
  const { songs } = site
  const blocks = songs.map((s) =>
    [
      `## ${s.position}. ${s.title}`,
      '',
      `Id: ${s.id}`,
      `Artist: ${s.artist}`,
      `Dedication: ${s.dedication}`,
      `Written: ${s.written}`,
      `Voice: ${s.voice}`,
      `Language: ${s.lang}`,
      `Album: ${s.album.label}`,
      `Length: ${clock(s.durationSeconds)}`,
      `Page: ${s.urls.page}`,
      `Markdown: ${s.urls.markdown}`,
      ...(s.urls.suno ? [`Suno: ${s.urls.suno}`] : []),
      `Cover: ${s.art.full}`,
      `Audio: ${s.audio.url}`,
      '',
      s.description,
      '',
      styleText(s),
      '',
      s.lyricsSource === 'transcribed'
        ? 'Lyrics (transcribed from the recording by ear):'
        : 'Lyrics:',
      '',
      s.lyricsText || 'No lyrics are on file for this song.',
    ].join('\n')
  )
  return `# ${site.name}: every song

> ${songs.length} original songs by ${site.author}, published as ${site.artist}. Lyrics are exactly as written. A style prompt marked truncated was cut short by the log it came from.

${blocks.join('\n\n')}
`
}

/** songs.json: the whole catalogue as data. */
export function songsJson(site: StaticSite) {
  return `${JSON.stringify(
    {
      name: site.name,
      artist: site.artist,
      author: site.author,
      url: `${site.options.site}/`,
      suno: site.sunoUrl,
      count: site.songs.length,
      songs: site.songs,
    },
    null,
    2
  )}\n`
}

/** sitemap.xml: the homepage, every song page and every film. */
export function sitemapXml(site: StaticSite) {
  const urls = [
    `${site.options.site}/`,
    ...site.songs.flatMap((s) =>
      s.urls.film ? [s.urls.page, s.urls.film] : [s.urls.page]
    ),
  ]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((url) => `  <url>\n    <loc>${url}</loc>\n  </url>`).join('\n')}
</urlset>
`
}
