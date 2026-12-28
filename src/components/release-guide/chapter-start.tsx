import { useState } from 'react'
import { CircleDollarSign, Download, Music2, Radio } from 'lucide-react'
import { KpiCard, KpiProgressBar } from '@dust-ui/charts'
import { MotionNumber } from '@dust-ui/motion'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  DataRow,
  DataRows,
  SegmentedControl,
} from '@dust-ui/ui'
import { CATALOGUE, GUIDE, monthsToDownload } from '@/data/release-guide'
import { InsightPanel } from '@/components/insights/insight-panel'
import { TagPill } from '@/components/tag-pill'

type PlanId = (typeof GUIDE.plans)[number]['id']

const PLAN_OPTIONS = GUIDE.plans.map(({ id, name }) => ({
  value: id,
  label: name,
}))
/** The plan the account is on. */
const YOURS = GUIDE.plans.find((p) => p.id === GUIDE.plan) ?? GUIDE.plans[0]

const TILES = [
  {
    label: 'Songs on Suno',
    value: String(CATALOGUE.songs),
    hint: `${CATALOGUE.v6} made on v6`,
    icon: Music2,
    tint: 'text-chart-1',
  },
  {
    label: 'Downloads a month',
    value: String(YOURS.downloads),
    hint: `on ${YOURS.name}, your plan`,
    icon: Download,
    tint: 'text-chart-4',
  },
  {
    label: 'Distributor',
    value: `$${GUIDE.pick.yearly}`,
    hint: 'a year, unlimited songs',
    icon: CircleDollarSign,
    tint: 'text-chart-7',
  },
  {
    label: 'Streams before pay',
    value: GUIDE.streamThreshold.toLocaleString('en-US'),
    hint: 'per song, per year',
    icon: Radio,
    tint: 'text-chart-10',
  },
]

/** The answer, the four numbers that shape it, the cost, and what to settle first. */
export function ChapterStart() {
  const [planId, setPlanId] = useState<PlanId>(YOURS.id)
  const plan = GUIDE.plans.find((p) => p.id === planId) ?? YOURS
  const months = monthsToDownload(plan.downloads)

  return (
    <>
      <section
        aria-label='The short answer'
        className='flex flex-col gap-3 rounded-lg border border-border bg-card/85 p-4 backdrop-blur-md'
      >
        <p className='font-display text-[21px] leading-snug text-foreground italic'>
          {GUIDE.verdict}
        </p>
        <div className='flex flex-wrap gap-1.5'>
          <TagPill color='var(--success)'>Allowed on a paid plan</TagPill>
          <TagPill color='var(--warning)'>Copyright in the lyrics only</TagPill>
          <TagPill color='var(--info)'>Say it is AI</TagPill>
        </div>
      </section>

      <div className='grid grid-cols-2 gap-3'>
        {TILES.map(({ label, value, hint, icon: Icon, tint }) => (
          <KpiCard
            key={label}
            label={label}
            value={value}
            hint={hint}
            icon={<Icon className={`size-4 ${tint}`} aria-hidden />}
            className='backdrop-blur-md'
          />
        ))}
      </div>

      <InsightPanel
        marker='01'
        tag='Your library'
        title='How long the downloads take'
        description={`You are on ${YOURS.name}: ${YOURS.downloads} downloads a month, and each song you release uses one. The other plans are here to compare.`}
      >
        <SegmentedControl
          aria-label='Suno plan'
          // The shell's 44px touch targets: the labels centre in the thumb.
          height={44}
          options={PLAN_OPTIONS}
          value={planId}
          onChange={(value) => setPlanId(value as PlanId)}
        />
        <p className='text-[15px] text-muted-foreground'>
          <span className='font-display text-[40px] leading-none font-medium text-foreground'>
            <MotionNumber value={months} />
          </span>{' '}
          {months === 1 ? 'month' : 'months'} to download all {CATALOGUE.songs}{' '}
          at {plan.downloads} a month, for ${plan.monthly} a month.
        </p>
        <KpiProgressBar
          value={(CATALOGUE.v6 / CATALOGUE.songs) * 100}
          percent
          label={
            <span className='text-[13px] font-medium text-foreground'>
              Made on v6
            </span>
          }
          ariaLabel='Songs made on Suno v6'
          showValue={
            <span className='text-[12px] text-muted-foreground'>
              <span className='text-foreground'>{CATALOGUE.v6}</span> of{' '}
              {CATALOGUE.songs}
            </span>
          }
          color='var(--chart-4)'
        />
        <p className='text-[12.5px] leading-relaxed text-muted-foreground'>
          TuneCore takes only v6 songs. The other {CATALOGUE.earlier} need a
          distributor that accepts earlier models, such as DistroKid.
        </p>
      </InsightPanel>

      <InsightPanel
        marker='02'
        tag='Money'
        title='What it costs'
        description='Spotify and YouTube charge nothing. The distributor is the one new bill.'
      >
        <DataRows>
          {GUIDE.costs.map(({ label, value, unit, note }) => (
            <DataRow
              key={label}
              label={
                <span className='flex flex-col'>
                  <span className='text-foreground'>{label}</span>
                  <span className='text-[12px] text-muted-foreground'>
                    {note}
                  </span>
                </span>
              }
              value={value}
              unit={unit}
            />
          ))}
          <DataRow
            weight='total'
            label='New cost to start'
            value={`$${GUIDE.pick.yearly}`}
            unit='a year'
          />
        </DataRows>
      </InsightPanel>

      <InsightPanel
        marker='03'
        tag='Before you release'
        title='Settle these first'
        description='The research could not answer these; each one decides which songs can go out.'
      >
        <div className='flex flex-col gap-2.5'>
          {GUIDE.open.map(({ title, body }) => (
            <Alert key={title} variant='warning'>
              <AlertTitle>{title}</AlertTitle>
              <AlertDescription className='text-foreground/85'>
                {body}
              </AlertDescription>
            </Alert>
          ))}
        </div>
      </InsightPanel>
    </>
  )
}
