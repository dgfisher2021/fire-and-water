import { describe, expect, it } from 'vitest'
import {
  CATALOGUE,
  CITATIONS,
  GUIDE,
  GUIDE_TABS,
  SOURCES,
  monthsToDownload,
  type Fact,
} from './release-guide'

const FACTS: readonly Fact[] = [
  ...GUIDE.sunoRules,
  ...GUIDE.spotifyRules,
  ...GUIDE.youtubeRoutes,
  ...GUIDE.youtubeRules,
  ...GUIDE.copyright,
  ...GUIDE.royalties,
]

describe('release guide', () => {
  it('cites a source for every finding it calls checked', () => {
    for (const fact of FACTS) {
      if (fact.confidence !== 'unconfirmed') {
        expect(fact.sources.length, fact.title).toBeGreaterThan(0)
      }
    }
  })

  it('uses every source it lists', () => {
    const used = new Set<string>([
      ...FACTS.flatMap((f) => f.sources),
      ...GUIDE.distributors.flatMap((d) => d.sources),
      ...GUIDE.youtubeChange.sources,
      ...GUIDE.stepSources,
      // Cited beside figures in the chapters, not on a finding.
      'sunoPricing',
      'youtubePartner',
      'copyrightFees',
    ])
    expect(Object.keys(SOURCES).filter((id) => !used.has(id))).toEqual([])
  })

  it('lists each source once, over https', () => {
    const urls = CITATIONS.map((c) => c.url)
    expect(new Set(urls).size).toBe(urls.length)
    for (const url of urls) expect(url).toMatch(/^https:\/\//)
  })

  it('counts the library and its download months', () => {
    expect(CATALOGUE.v6 + CATALOGUE.earlier).toBe(CATALOGUE.songs)
    expect(monthsToDownload(CATALOGUE.songs)).toBe(1)
    expect(monthsToDownload(20)).toBe(Math.ceil(CATALOGUE.songs / 20))
  })

  it('opens on the first chapter', () => {
    expect(GUIDE_TABS[0]).toBe('start')
  })
})
