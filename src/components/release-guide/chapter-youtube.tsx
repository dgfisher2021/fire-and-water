import { Alert, AlertDescription, AlertTitle } from '@dust-ui/ui'
import { GUIDE } from '@/data/release-guide'
import { InsightPanel } from '@/components/insights/insight-panel'
import { Cites, FactList } from './guide-parts'

/** The two ways onto YouTube, the December 2026 payout change, and what earns. */
export function ChapterYoutube() {
  const change = GUIDE.youtubeChange
  return (
    <>
      <InsightPanel
        marker='01'
        tag='Two ways in'
        title='A channel, a release, or both'
        description='They do not compete: the channel holds your films, the release puts the songs on YouTube Music.'
      >
        <FactList facts={GUIDE.youtubeRoutes} />
      </InsightPanel>

      <Alert variant='warning' className='backdrop-blur-md'>
        <AlertTitle>{change.title}</AlertTitle>
        <AlertDescription className='text-foreground/85'>
          <p>
            {change.body}
            <Cites sources={change.sources} />
          </p>
        </AlertDescription>
      </Alert>

      <InsightPanel
        marker='02'
        tag='Earning'
        title='When a channel pays'
        description='The Partner Programme thresholds, for a channel of your own.'
      >
        <ul className='flex flex-col divide-y divide-border'>
          {GUIDE.partnerTiers.map(({ label, value, note }) => (
            <li
              key={label}
              className='flex flex-col gap-1 py-3 first:pt-0 last:pb-0'
            >
              <div className='flex items-baseline justify-between gap-3'>
                <h3 className='text-[14px] text-muted-foreground'>{label}</h3>
                <span className='text-[16px] font-medium text-foreground'>
                  {value}
                </span>
              </div>
              <p className='text-[13px] leading-relaxed text-muted-foreground'>
                {note}
              </p>
            </li>
          ))}
        </ul>
        <p className='text-[12.5px] text-muted-foreground'>
          <Cites sources={['youtubePartner']} /> Read on one page, not
          cross-checked.
        </p>
      </InsightPanel>

      <InsightPanel marker='03' tag='YouTube' title='What YouTube expects'>
        <FactList facts={GUIDE.youtubeRules} />
      </InsightPanel>
    </>
  )
}
