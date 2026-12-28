import { z } from 'zod'
import { createFileRoute, stripSearchParams } from '@tanstack/react-router'
import { GUIDE_TABS } from '@/data/release-guide'
import { ReleaseGuideScreen } from '@/screens/release-guide'

// The open chapter lives in the URL; the first one stays out of it.
const searchSchema = z.object({
  tab: z.enum(GUIDE_TABS).catch('start'),
})

export type ReleaseSearch = z.infer<typeof searchSchema>

export const Route = createFileRoute('/release')({
  validateSearch: (search: Partial<ReleaseSearch>): ReleaseSearch =>
    searchSchema.parse(search),
  search: { middlewares: [stripSearchParams({ tab: 'start' })] },
  component: ReleaseGuideScreen,
})
