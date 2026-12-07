import { normalizeMediaRef } from './media-refs.js'

export const inventoryOf = S => (Array.isArray(S?.gymInventory) ? S.gymInventory : [])
  .filter(i => i && typeof i.id === 'string' && typeof i.name === 'string' && (i.location === 'bag' || i.location === 'locker'))

export function saveInventoryItem(S, input, editing = false) {
  const name = typeof input.name === 'string' ? input.name.trim().slice(0, 120) : ''
  const quantity = Number(input.quantity)
  if (!name || typeof input.id !== 'string' || !input.id || !['bag', 'locker'].includes(input.location)
      || !Number.isInteger(quantity) || quantity < 1 || quantity > 999) return false
  const list = inventoryOf(S)
  const existing = list.find(i => i.id === input.id)
  if (editing !== !!existing) return false
  const media = normalizeMediaRef(input.media)
  const item = { ...existing, id: input.id, name, quantity, location: input.location,
    notes: typeof input.notes === 'string' ? input.notes.trim().slice(0, 1000) : '',
    media: media?.kind === 'image' ? media : null }
  S.gymInventory = editing ? list.map(i => i.id === item.id ? item : i) : [...list, item]
  return true
}

export function removeInventoryItem(S, id) {
  const list = inventoryOf(S)
  if (!list.some(i => i.id === id)) return false
  S.gymInventory = list.filter(i => i.id !== id)
  return true
}

export function moveInventoryItem(S, id, location) {
  if (!['bag', 'locker'].includes(location)) return false
  const list = inventoryOf(S)
  if (!list.some(i => i.id === id)) return false
  S.gymInventory = list.map(i => i.id === id ? { ...i, location } : i)
  return true
}
