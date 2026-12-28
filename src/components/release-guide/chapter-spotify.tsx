import { Alert, AlertDescription, AlertTitle, Step, Steps } from '@dust-ui/ui'
import { GUIDE, type Distributor } from '@/data/release-guide'
import { InsightPanel } from '@/components/insights/insight-panel'
import { TagPill } from '@/components/tag-pill'
import { Cites, ConfidencePill, FactList } from './guide-parts'

const ACCEPTS: Record<Distributor['accepts'], string> = {
  yes: 'var(--success)',
  some: 'var(--warning)',
  no: 'var(--destructive)',
}

/** The release in five steps, the distributors that take Suno songs, and Spotify's rules. */
export function ChapterSpotify() {
  return (
    <>
      <InsightPanel
        marker='01'
        tag='The process'
        title='Five steps to Spotify'
        description='Spotify takes no uploads from artists. A distributor delivers the release.'
      >
        <Steps>
          {GUIDE.steps.map(({ title, body }) => (
            <Step key={title} title={title} description={body} />
          ))}
        </Steps>
        <p className='text-[12.5px] text-muted-foreground'>
          <Cites sources={GUIDE.stepSources} /> Lead times as Spotify and
          DistroKid give them.
        </p>
      </InsightPanel>

      <InsightPanel
        marker='02'
        tag='The one choice'
        title='Pick a distributor'
        description='Who takes Suno songs, and what a year costs.'
      >
        <Alert variant='success'>
          <AlertTitle>{GUIDE.pick.name}</AlertTitle>
          <AlertDescription className='text-foreground/85'>
            ${GUIDE.pick.yearly} a year for unlimited songs with your own
            release dates, and it accepts every Suno model.
          </AlertDescription>
        </Alert>
        <ul className='flex flex-col divide-y divide-border'>
          {GUIDE.distributors.map(
            ({ name, accepts, status, price, note, confidence, sources }) => (
              <li
                key={name}
                className='flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0'
              >
                <div className='flex items-center justify-between gap-3'>
                  <h3 className='text-[16px] font-medium text-foreground'>
                    {name}
                  </h3>
                  <TagPill color={ACCEPTS[accepts]}>{status}</TagPill>
                </div>
                <p className='text-[13px] font-medium text-foreground/80'>
                  {price}
                </p>
                <p className='text-[13.5px] leading-relaxed text-muted-foreground'>
                  {note}
                  <Cites sources={sources} />
                </p>
                <span>
                  <ConfidencePill level={confidence} />
                </span>
              </li>
            )
          )}
        </ul>
      </InsightPanel>

      <InsightPanel marker='03' tag='Spotify' title='What Spotify expects'>
        <FactList facts={GUIDE.spotifyRules} />
      </InsightPanel>
    </>
  )
}
