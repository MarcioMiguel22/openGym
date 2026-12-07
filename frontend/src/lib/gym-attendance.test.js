import { describe, it, expect } from 'vitest'
import { activeVisit, registerEntry, registerExit, sortedVisits, durationMinutes } from './gym-attendance.js'
import { mergeStates, stampChange } from './sync-merge.js'

describe('gym attendance', () => {
  it('records entry without QR card and rejects duplicate entry and stale exit', () => {
    const s = {}
    expect(registerEntry(s, { id: 'one', now: 1000 })).toBe(true)
    expect(registerEntry(s, { id: 'two', now: 2000 })).toBe(false)
    expect(registerExit(s, 'wrong', 3000)).toBe(false)
    expect(registerExit(s, 'one', 500)).toBe(false)
    expect(registerExit(s, 'one', 61000)).toBe(true)
    expect(registerExit(s, 'one', 62000)).toBe(false)
    expect(activeVisit(s.gymVisits)).toBeNull()
    expect(durationMinutes(s.gymVisits[0])).toBe(1)
    expect(registerEntry(s, { id: 'two', card: { id: 'a', label: 'Gym' }, now: 63000 })).toBe(true)
    expect(sortedVisits(s.gymVisits).map(v => v.id)).toEqual(['two', 'one'])
    expect(activeVisit(s.gymVisits).gymLabel).toBe('Gym')
  })
  it('merges independently logged visits and preserves checkout', () => {
    const old = { _ts: 1000, gymVisits: [] }
    const a = structuredClone(old)
    registerEntry(a, { id: 'a', now: 2000 }); stampChange(old, a, 2000)
    const b = structuredClone(a)
    registerExit(b, 'a', 62000); stampChange(a, b, 62000)
    const c = structuredClone(a)
    registerExit(c, 'a', 60000); stampChange(a, c, 60000)
    const before = structuredClone(c)
    registerEntry(c, { id: 'c', now: 70000 }); stampChange(before, c, 70000)
    const merged = mergeStates(b, c)
    expect(merged.gymVisits.map(v => v.id).sort()).toEqual(['a', 'c'])
    expect(merged.gymVisits.find(v => v.id === 'a').exitedAt).not.toBeNull()
  })
})
