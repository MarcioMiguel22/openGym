import { describe, it, expect } from 'vitest'
import { inventoryOf, saveInventoryItem, removeInventoryItem, moveInventoryItem } from './gym-inventory.js'
import { mergeStates, stampChange } from './sync-merge.js'
import { referencedHashes } from './media-refs.js'

describe('gym inventory', () => {
  const towel = { id: 't', name: 'Toalha', quantity: 2, location: 'bag' }
  it('creates, edits, transfers and removes belongings', () => {
    const s = {}
    expect(saveInventoryItem(s, towel)).toBe(true)
    expect(saveInventoryItem(s, towel)).toBe(false)
    expect(saveInventoryItem(s, { ...towel, quantity: 0 }, true)).toBe(false)
    expect(moveInventoryItem(s, 't', 'locker')).toBe(true)
    expect(inventoryOf(s)[0].location).toBe('locker')
    expect(saveInventoryItem(s, { ...towel, location: 'locker', notes: 'Azul' }, true)).toBe(true)
    expect(inventoryOf(s)[0].notes).toBe('Azul')
    expect(removeInventoryItem(s, 't')).toBe(true)
    expect(inventoryOf(s)).toEqual([])
  })
  it('merges separate belongings', () => {
    const old = { _ts: 1, gymInventory: [] }
    const a = structuredClone(old), b = structuredClone(old)
    saveInventoryItem(a, towel); stampChange(old, a, 2)
    saveInventoryItem(b, { ...towel, id: 'b' }); stampChange(old, b, 3)
    expect(inventoryOf(mergeStates(a, b)).map(i => i.id).sort()).toEqual(['b', 't'])
  })
  it('keeps referenced photo and thumbnail blobs', () => {
    const hash = 'a'.repeat(64), poster = 'b'.repeat(64)
    expect(referencedHashes({ gymInventory: [{ ...towel, media: { hash, poster: { hash: poster } } }] })).toEqual(new Set([hash, poster]))
  })
})
