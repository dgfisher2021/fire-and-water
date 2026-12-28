import catalog from './suno-catalog.json'
import type { TrackId } from './tracks'

/** The id each album song has on Suno, from the catalogue. */
const SUNO_ID = new Map(
  catalog.songs
    .filter((s) => s.appId && s.sunoId)
    .map((s) => [s.appId as TrackId, s.sunoId as string])
)

/** The song's own page on Suno, or undefined when it has no public song there. */
export const sunoSongUrl = (id: TrackId): string | undefined =>
  SUNO_ID.has(id) ? `https://suno.com/song/${SUNO_ID.get(id)}` : undefined
