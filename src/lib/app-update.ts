import { registerSW } from 'virtual:pwa-register'
import { debugLog } from '@/lib/debug'

/** A new version may take over only when it interrupts nothing: no song playing and the app out of sight. */
export function canUpdateNow(playing: boolean, hidden: boolean) {
  return !playing && hidden
}

/**
 * Registers the service worker. A new version waits instead of reloading
 * the page under a song: it is taken once nothing plays and the app is in
 * the background, or the next time the app is opened.
 */
export function startAppUpdates(
  isPlaying: () => boolean,
  onPlayerChange: (listener: () => void) => void
) {
  let waiting = false
  const tryUpdate = () => {
    if (!waiting || !canUpdateNow(isPlaying(), document.hidden)) return
    waiting = false
    debugLog('update', 'reloading into the new version')
    void update(true)
  }
  const update = registerSW({
    immediate: true,
    onNeedRefresh() {
      waiting = true
      debugLog('update', 'new version waiting')
      tryUpdate()
    },
  })
  document.addEventListener('visibilitychange', tryUpdate)
  onPlayerChange(tryUpdate)
}
