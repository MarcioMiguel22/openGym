// A personal attendance log, not a confirmation from the gym's access system.
export const sortedVisits = visits => (Array.isArray(visits) ? visits : [])
  .filter(v => v && typeof v.id === 'string' && Number.isFinite(v.enteredAt))
  .slice().sort((a, b) => b.enteredAt - a.enteredAt || a.id.localeCompare(b.id))

export const activeVisit = visits => sortedVisits(visits).find(v => v.exitedAt == null) || null

export function registerEntry(state, { id, card, now = Date.now() }) {
  if (activeVisit(state.gymVisits) || !id || !Number.isFinite(now)) return false
  state.gymVisits = [...(Array.isArray(state.gymVisits) ? state.gymVisits : []), {
    id, gymId: card?.id || null, gymLabel: card?.label || null, enteredAt: now, exitedAt: null,
  }]
  return true
}

export function registerExit(state, id, now = Date.now()) {
  const active = activeVisit(state.gymVisits)
  if (!active || active.id !== id || !Number.isFinite(now) || now < active.enteredAt) return false
  state.gymVisits = state.gymVisits.map(v => v?.id === id ? { ...v, exitedAt: now } : v)
  return true
}

export function durationMinutes(visit, now = Date.now()) {
  return Math.max(0, Math.floor(((visit.exitedAt ?? now) - visit.enteredAt) / 60000))
}
