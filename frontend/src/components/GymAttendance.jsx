import { useState } from 'react'
import { useStore } from '../store/useStore.js'
import { t, dateLocale } from '../lib/i18n.js'
import { uid } from '../lib/format.js'
import { activeVisit, sortedVisits, registerEntry, registerExit, durationMinutes } from '../lib/gym-attendance.js'
import { Button } from './ui.jsx'

const dateTime = at => new Date(at).toLocaleString(dateLocale(), {
  year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
})
const duration = v => {
  const mins = durationMinutes(v)
  return Math.floor(mins / 60) + ' h ' + String(mins % 60).padStart(2, '0') + ' min'
}

export default function GymAttendance({ card }) {
  const visits = useStore(s => s.S.gymVisits)
  const update = useStore(s => s.update)
  const [limit, setLimit] = useState(10)
  const active = activeVisit(visits)
  const ordered = sortedVisits(visits)
  const enter = () => update(s => { registerEntry(s, { id: uid(), card }) })
  const leave = () => update(s => { if (active) registerExit(s, active.id) })

  return <section className="card" style={{ marginBottom: 16 }}>
    <div className="row between" style={{ marginBottom: 12 }}>
      <div>
        <div className="ttl">{t('Gym attendance')}</div>
        <div className="small" style={{ color: active ? 'var(--green)' : undefined }}>
          {active ? t('Inside the gym') : t('Outside the gym')}
        </div>
      </div>
      <span className="muted small">{ordered.length}</span>
    </div>
    {active && <div className="small" style={{ marginBottom: 12 }}>
      {active.gymLabel && <div>{active.gymLabel}</div>}
      {t('From')}: {dateTime(active.enteredAt)}
    </div>}
    <Button variant="primary" style={{ width: '100%' }} onClick={active ? leave : enter}>
      {active ? t('Register exit') : t('Register entry')}
    </Button>
    <div className="sect-t" style={{ marginTop: 16, marginBottom: 8 }}>{t('History')}</div>
    {!ordered.length && <div className="muted small">{t('No visits yet')}</div>}
    {ordered.slice(0, limit).map(v => <div key={v.id} style={{ borderTop: '1px solid var(--line)', paddingBlock: 10 }}>
      {v.gymLabel && <div>{v.gymLabel}</div>}
      <div className="small">{t('From')}: {dateTime(v.enteredAt)}</div>
      <div className="small">{v.exitedAt == null ? t('Inside the gym') : t('To') + ': ' + dateTime(v.exitedAt)}</div>
      {v.exitedAt != null && <div className="muted small">{t('Duration')}: {duration(v)}</div>}
    </div>)}
    {ordered.length > limit && <Button variant="tinted" onClick={() => setLimit(n => n + 10)}>{t('Show more')}</Button>}
  </section>
}
