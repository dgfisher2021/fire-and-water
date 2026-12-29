import { describe, expect, it } from 'vitest'
import { isLyricsLabel } from '@dust-ui/ui'
import envelopes from './audio-envelopes.json'
import sizes from './audio-sizes.json'
import { TRACKS, TRACK_ORDER, comparePartner } from './tracks'

// File names only: the files are never imported, just found.
const audio = Object.keys(import.meta.glob('../../public/*.{m4a,mp3}'))
const art = Object.keys(import.meta.glob('../../public/assets/*.webp'))
const sheets = Object.keys(import.meta.glob('./lyrics/*.json'))
const exists = (files: string[], name: string) =>
  files.some((f) => f.endsWith(`/${name}`))

describe('the album', () => {
  it('lists every song once', () => {
    expect(new Set(TRACK_ORDER).size).toBe(TRACK_ORDER.length)
    expect([...TRACK_ORDER].sort()).toEqual(Object.keys(TRACKS).sort())
  })

  it('has a lyric sheet for every song and no stray sheets', () => {
    for (const sheet of sheets) {
      const id = sheet.replace(/^.*\//, '').replace(/\.json$/, '')
      expect(TRACK_ORDER, sheet).toContain(id)
    }
    for (const id of TRACK_ORDER)
      expect(TRACKS[id].lyrics.length, `${id} has no lyrics`).toBeGreaterThan(0)
  })

  it('pairs every song with another one', () => {
    for (const id of TRACK_ORDER) {
      const partner = comparePartner(id)
      expect(partner).not.toBe(id)
      expect(TRACKS[partner]).toBeDefined()
    }
  })
})

describe.each(TRACK_ORDER)('%s', (id) => {
  const t = TRACKS[id]

  it('points at audio and art that exist', () => {
    expect(exists(audio, t.audioFile), t.audioFile).toBe(true)
    expect(exists(art, t.art.full.replace('assets/', '')), t.art.full).toBe(
      true
    )
    expect(exists(art, t.art.thumb.replace('assets/', '')), t.art.thumb).toBe(
      true
    )
  })

  it('has a download size on record', () => {
    expect((sizes as Record<string, number>)[t.audioFile]).toBeGreaterThan(0)
  })

  it('has a waveform on record', () => {
    expect((envelopes as Record<string, number[]>)[t.audioFile]).toHaveLength(
      160
    )
  })

  it('times every line of its sheet, or none', () => {
    if (!t.timing) return
    expect(t.timing.stanzas).toHaveLength(t.lyrics.length)
    expect(t.timing.lines).toHaveLength(t.lyrics.length)
    t.lyrics.forEach((stanza, i) => {
      expect(t.timing?.lines[i], `stanza ${i}`).toHaveLength(stanza.length)
    })
  })

  // A transcript in the wrong place still "anchors" its lines, squeezed into
  // seconds: four or more starting within 0.35 s of each other is that fault.
  it('does not cram its lines on top of each other', () => {
    if (!t.timing) return
    const flat = t.timing.lines.flat()
    let run = 0
    let worst = 0
    flat.slice(1).forEach((start, i) => {
      const gap = start - flat[i]
      run = gap > 0 && gap < 0.35 ? run + 1 : 0
      worst = Math.max(worst, run)
    })
    expect(worst).toBeLessThan(4)
  })

  it('times every word of a line it times by word', () => {
    const words = t.timing?.words
    if (!words) return
    expect(words).toHaveLength(t.lyrics.length)
    t.lyrics.forEach((stanza, i) => {
      expect(words[i], `stanza ${i}`).toHaveLength(stanza.length)
      stanza.forEach((line, j) => {
        const starts = words[i][j]
        if (starts === null) return
        expect(isLyricsLabel(line), `label ${i}.${j} timed by word`).toBe(false)
        expect(starts, `${i}.${j}`).toHaveLength(line.split(/\s+/).length)
        starts.forEach((s, k) => {
          if (k > 0) expect(s).toBeGreaterThanOrEqual(starts[k - 1])
        })
      })
    })
  })

  it('has at least one sung line per stanza', () => {
    for (const stanza of t.lyrics)
      expect(stanza.some((line) => !isLyricsLabel(line))).toBe(true)
  })
})
