import { InlineCitation } from '@dust-ui/blocks'
import {
  SOURCE_IDS,
  type Confidence,
  type Fact,
  type SourceId,
} from '@/data/release-guide'
import { TagPill } from '@/components/tag-pill'

const CONFIDENCE: Record<Confidence, { label: string; color: string }> = {
  verified: { label: 'Verified', color: 'var(--success)' },
  single: { label: 'One source', color: 'var(--info)' },
  unconfirmed: { label: 'Unconfirmed', color: 'var(--warning)' },
}

/** How well a fact was checked, as a tinted pill. */
export function ConfidencePill({ level }: { level: Confidence }) {
  const { label, color } = CONFIDENCE[level]
  return <TagPill color={color}>{label}</TagPill>
}

/** `[n]` markers that jump to the source rows at the foot of the guide. */
export function Cites({ sources }: { sources: readonly SourceId[] }) {
  return sources.map((id) => (
    <InlineCitation
      key={id}
      source={id}
      index={SOURCE_IDS.indexOf(id) + 1}
      className='-my-3.5 align-middle'
    />
  ))
}

/** Findings as a ruled list: a title with its confidence, then the detail and its sources. */
export function FactList({ facts }: { facts: readonly Fact[] }) {
  return (
    <ul className='flex flex-col divide-y divide-border'>
      {facts.map(({ title, body, confidence, sources }) => (
        <li
          key={title}
          className='flex flex-col gap-1.5 py-3 first:pt-0 last:pb-0'
        >
          <div className='flex items-start justify-between gap-3'>
            <h3 className='text-[15px] leading-snug font-medium text-foreground'>
              {title}
            </h3>
            <span className='shrink-0'>
              <ConfidencePill level={confidence} />
            </span>
          </div>
          <p className='text-[13.5px] leading-relaxed text-muted-foreground'>
            {body}
            <Cites sources={sources} />
          </p>
        </li>
      ))}
    </ul>
  )
}
