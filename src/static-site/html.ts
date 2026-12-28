import {
  TRUNCATED_NOTE,
  clock,
  isSectionTag,
  type StaticSite,
  type StaticSong,
} from './content'

export const escapeHtml = (text: string) =>
  text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')

const link = (href: string, text: string) =>
  `<a href="${escapeHtml(href)}">${escapeHtml(text)}</a>`

/** A stanza as markup: each section tag a heading, the sung lines a paragraph with their breaks. */
function stanzaHtml(stanza: string[]) {
  const out: string[] = []
  let sung: string[] = []
  const flush = () => {
    if (sung.length) out.push(`<p>${sung.map(escapeHtml).join('<br />\n')}</p>`)
    sung = []
  }
  for (const line of stanza) {
    if (isSectionTag(line)) {
      flush()
      out.push(`<h3>${escapeHtml(line)}</h3>`)
    } else sung.push(line)
  }
  flush()
  return out.join('\n')
}

function styleHtml(song: StaticSong) {
  if (!song.stylePrompt)
    return '<p>No style prompt is on file for this song.</p>'
  const note = song.stylePromptTruncated
    ? `\n<p><strong>${escapeHtml(TRUNCATED_NOTE)}</strong></p>`
    : ''
  return `<p>${escapeHtml(song.stylePrompt).replace(/\n/g, '<br />\n')}</p>${note}`
}

/** The song as an article a reader with no JavaScript gets: metadata, style, cover, audio, lyrics, links. */
export function songArticle(site: StaticSite, song: StaticSong) {
  const { songs, options } = site
  const prev = songs[song.position - 2]
  const next = songs[song.position]
  const lyrics = song.lyrics.length
    ? song.lyrics.map(stanzaHtml).join('\n')
    : '<p>No lyrics are on file for this song.</p>'
  const source =
    song.lyricsSource === 'transcribed'
      ? '\n<p>These words were transcribed from the recording by ear.</p>'
      : ''
  const nav = [
    prev && `<li>Previous: ${link(prev.urls.page, prev.title)}</li>`,
    next && `<li>Next: ${link(next.urls.page, next.title)}</li>`,
    `<li>${link(`${options.site}/`, `All songs: ${site.name}`)}</li>`,
    `<li>${link(song.urls.markdown, 'This song as markdown')}</li>`,
    song.urls.film &&
      `<li>${link(song.urls.film, 'The kinetic lyric film')}</li>`,
    song.urls.suno && `<li>${link(song.urls.suno, 'This song on Suno')}</li>`,
  ].filter(Boolean)
  return `<article class="static-site" data-static="song" lang="${song.lang}">
<header>
<h1>${escapeHtml(song.title)}</h1>
<p>${escapeHtml(song.artist)}</p>
</header>
<img src="${escapeHtml(song.art.full)}" alt="Cover art for ${escapeHtml(song.title)}" loading="lazy" decoding="async" />
<dl>
<dt>Dedication</dt>
<dd>${escapeHtml(song.dedication)}</dd>
<dt>Written</dt>
<dd><time datetime="${song.written}">${song.written}</time></dd>
<dt>Voice</dt>
<dd>${escapeHtml(song.voice)}</dd>
<dt>Album</dt>
<dd>${escapeHtml(song.album.label)}</dd>
<dt>Length</dt>
<dd>${clock(song.durationSeconds)}</dd>
<dt>Audio</dt>
<dd><a href="${escapeHtml(song.audio.url)}" type="${song.audio.type}">${escapeHtml(song.audio.file)}</a></dd>
</dl>
<section>
<h2>About this song</h2>
<p>${escapeHtml(song.description)}</p>
</section>
<section>
<h2>Suno style prompt</h2>
${styleHtml(song)}
</section>
<section>
<h2>Lyrics</h2>${source}
${lyrics}
</section>
<nav aria-label="More songs">
<ul>
${nav.join('\n')}
</ul>
</nav>
</article>`
}

/** The homepage as an index: what the site is, then every song in album order. */
export function homeIndex(site: StaticSite) {
  const { options, songs } = site
  const rows = songs.map(
    (s) =>
      `<li>${link(s.urls.page, s.title)}. ${escapeHtml(s.dedication)}, written <time datetime="${s.written}">${s.written}</time>. ${link(s.urls.markdown, 'markdown')}</li>`
  )
  return `<main class="static-site" data-static="home">
<h1>${escapeHtml(site.name)}</h1>
<p>${escapeHtml(site.artist)}. ${escapeHtml(site.tagline)}</p>
<p>${escapeHtml(site.about)}</p>
<h2>All ${songs.length} songs</h2>
<ol>
${rows.join('\n')}
</ol>
<h2>For language models and other readers</h2>
<ul>
<li>${link(`${options.site}/llms.txt`, 'llms.txt')}: what this site is and where everything lives</li>
<li>${link(`${options.site}/llms-full.txt`, 'llms-full.txt')}: every song, its style prompt and its lyrics in one file</li>
<li>${link(`${options.site}/songs.json`, 'songs.json')}: every song as data</li>
</ul>
</main>`
}
