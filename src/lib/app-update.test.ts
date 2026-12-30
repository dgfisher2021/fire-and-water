import { describe, expect, it, vi } from 'vitest'

vi.mock('virtual:pwa-register', () => ({ registerSW: () => () => undefined }))

const { canUpdateNow } = await import('./app-update')

describe('canUpdateNow', () => {
  it('never updates while a song plays', () => {
    expect(canUpdateNow(true, false)).toBe(false)
    expect(canUpdateNow(true, true)).toBe(false)
  })

  it('never updates while the app is on screen', () => {
    expect(canUpdateNow(false, false)).toBe(false)
  })

  it('updates when nothing plays and the app is in the background', () => {
    expect(canUpdateNow(false, true)).toBe(true)
  })
})
