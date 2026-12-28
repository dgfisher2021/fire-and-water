import { useNavigate } from '@tanstack/react-router'
import { Route } from '@/routes/release'
import {
  CitationSources,
  MobileAppScreen,
  useMobileShellFramed,
} from '@dust-ui/blocks'
import {
  Button,
  MobilePageHeader,
  Provenance,
  SegmentedControl,
} from '@dust-ui/ui'
import { CITATIONS, GUIDE, type GuideTab } from '@/data/release-guide'
import { ChapterRights } from '@/components/release-guide/chapter-rights'
import { ChapterSpotify } from '@/components/release-guide/chapter-spotify'
import { ChapterStart } from '@/components/release-guide/chapter-start'
import { ChapterYoutube } from '@/components/release-guide/chapter-youtube'
import { ConfidencePill } from '@/components/release-guide/guide-parts'

const AS_OF = new Date(`${GUIDE.asOf}T12:00:00`).toLocaleDateString('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

const TABS: { value: GuideTab; label: string }[] = [
  { value: 'start', label: 'Start' },
  { value: 'spotify', label: 'Spotify' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'rights', label: 'Rights' },
]

const CHAPTERS: Record<GuideTab, () => React.JSX.Element> = {
  start: ChapterStart,
  spotify: ChapterSpotify,
  youtube: ChapterYoutube,
  rights: ChapterRights,
}

/**
 * Releasing the Suno songs on Spotify and YouTube: the research in four
 * chapters, each finding marked by how well it was checked and cited to
 * the sources at the foot.
 */
export function ReleaseGuideScreen() {
  const framed = useMobileShellFramed()
  const navigate = useNavigate()
  const { tab } = Route.useSearch()
  const Chapter = CHAPTERS[tab]

  return (
    <MobileAppScreen
      className='style-ramp'
      header={
        <MobilePageHeader
          eyebrow='Suno to Spotify and YouTube'
          title={
            <span className='font-display text-[26px] font-medium'>
              Release guide
            </span>
          }
          subtitle={`Researched ${AS_OF}`}
          trailing={
            <Button
              variant='ghost'
              onClick={() => void navigate({ to: '/more' })}
              className='rounded-md bg-card/60 px-3 text-[13px] backdrop-blur-md'
            >
              Done
            </Button>
          }
          statusBarInset={framed}
        />
      }
    >
      <div className='flex flex-col gap-5 px-4 pt-1 pb-6'>
        <SegmentedControl
          aria-label='Chapter'
          // The shell's 44px touch targets: the labels centre in the thumb.
          height={44}
          options={TABS}
          value={tab}
          onChange={(value) =>
            void navigate({
              to: '/release',
              search: { tab: value as GuideTab },
              replace: true,
            })
          }
        />

        <Chapter />

        <section
          aria-label='How this was checked'
          className='flex flex-col gap-3 rounded-lg border border-border bg-card/85 p-4 backdrop-blur-md'
        >
          <ul className='flex flex-col gap-2 text-[12.5px] text-muted-foreground'>
            <li className='flex items-center gap-2'>
              <ConfidencePill level='verified' />
              Confirmed by three independent checks
            </li>
            <li className='flex items-center gap-2'>
              <ConfidencePill level='single' />
              Read on the company’s own page, once
            </li>
            <li className='flex items-center gap-2'>
              <ConfidencePill level='unconfirmed' />
              Reported elsewhere, not confirmed
            </li>
          </ul>
          <CitationSources sources={CITATIONS} />
        </section>

        <Provenance
          count={CITATIONS.length}
          unit='sources'
          asOf={AS_OF}
          items={['Research, not legal advice']}
          className='px-1'
        />
      </div>
    </MobileAppScreen>
  )
}
