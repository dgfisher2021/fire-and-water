import { DataRow, DataRows } from '@dust-ui/ui'
import { GUIDE } from '@/data/release-guide'
import { InsightPanel } from '@/components/insights/insight-panel'
import { Cites, FactList } from './guide-parts'

/** "Jan 5, 2027" from an ISO date. */
const shortDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

/** Suno's own rules, what copyright covers, and who collects the royalties. */
export function ChapterRights() {
  return (
    <>
      <InsightPanel
        marker='01'
        tag='Suno'
        title='What Suno allows'
        description='Rewritten on 3 September 2026, after the Warner deal.'
      >
        <DataRows>
          {GUIDE.plans.map(({ id, name, monthly, yearly, downloads }) => (
            <DataRow
              key={name}
              label={
                <span className='flex flex-col'>
                  <span className='text-foreground'>
                    {name}
                    {id === GUIDE.plan && ' · your plan'}
                  </span>
                  <span className='text-[12px] text-muted-foreground'>
                    ${monthly} a month, or ${yearly.toLocaleString('en-US')} a
                    year
                  </span>
                </span>
              }
              value={downloads}
              unit='downloads a month'
            />
          ))}
        </DataRows>
        <p className='text-[12.5px] text-muted-foreground'>
          <Cites sources={['sunoPricing']} /> Read on Suno’s pricing page.
        </p>
        <FactList facts={GUIDE.sunoRules} />
      </InsightPanel>

      <InsightPanel
        marker='02'
        tag='Copyright'
        title='What is yours in law'
        description='US guidance, not legal advice. Being allowed to sell a song is not the same as owning a copyright in it.'
      >
        <FactList facts={GUIDE.copyright} />
        <DataRows>
          {GUIDE.fees.map(({ label, now, next }) => (
            <DataRow
              key={label}
              label={label}
              value={now}
              unit={`then ${next}`}
            />
          ))}
        </DataRows>
        <p className='text-[12.5px] leading-relaxed text-muted-foreground'>
          <Cites sources={['copyrightFees']} /> Registration fees rise on{' '}
          {shortDate(GUIDE.feesChange)}. Whether the group options accept a
          claim that excludes AI material was not confirmed.
        </p>
      </InsightPanel>

      <InsightPanel
        marker='03'
        tag='Royalties'
        title='Who collects for the writer'
        description='The distributor pays for the recording. These pay the songwriter, which the lyrics make you.'
      >
        <FactList facts={GUIDE.royalties} />
      </InsightPanel>
    </>
  )
}
