import { staticSite, type SiteOptions } from './content'
import { homeIndex, songArticle } from './html'
import { albumJsonLd, jsonLdText, songJsonLd } from './jsonld'
import {
  llmsFullTxt,
  llmsTxt,
  sitemapXml,
  songMarkdown,
  songsJson,
} from './text'

export type { SiteOptions, StaticSite, StaticSong } from './content'

/**
 * Everything the build publishes for readers that run no JavaScript, from
 * the same data the app uses: the body and JSON-LD of the homepage and of
 * each song page, and the text files written beside them (path under the
 * site root to content). The staticSite plugin in vite.config.ts writes it.
 */
export function buildStaticSite(options: SiteOptions) {
  const site = staticSite(options)
  const files: Record<string, string> = {
    'llms.txt': llmsTxt(site),
    'llms-full.txt': llmsFullTxt(site),
    'songs.json': songsJson(site),
    'sitemap.xml': sitemapXml(site),
  }
  for (const song of site.songs)
    files[`songs/${song.id}.md`] = songMarkdown(song)
  return {
    site,
    home: { body: homeIndex(site), jsonLd: jsonLdText(albumJsonLd(site)) },
    songs: site.songs.map((song) => ({
      id: song.id,
      title: song.title,
      description: song.description,
      film: Boolean(song.urls.film),
      body: songArticle(site, song),
      jsonLd: jsonLdText(songJsonLd(site, song)),
    })),
    files,
  }
}
