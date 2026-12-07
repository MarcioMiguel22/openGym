import { useEffect, useRef, useState } from 'react'
import { useStore } from '../store/useStore.js'
import { useUI } from '../store/useUI.js'
import { t } from '../lib/i18n.js'
import { uid } from '../lib/format.js'
import { MOBILE } from '../lib/mobile.js'
import { inventoryOf, saveInventoryItem, removeInventoryItem, moveInventoryItem } from '../lib/gym-inventory.js'
import { normalizeMediaRef } from '../lib/media-refs.js'
import { mediaStore } from '../lib/media-store.js'
import { syncMedia } from '../lib/media-sync.js'
import { useMediaPicker } from './CustomMediaField.jsx'
import { CustomThumb, MediaView } from './CustomMedia.jsx'
import { Button, TextField } from './ui.jsx'
import { confirmSheet } from '../sheets.jsx'

const locationName = location => location === 'bag' ? t('Gym bag') : t('Gym locker')
const toast = message => useUI.getState().toast(message)

function editItem(location, item = null) {
  useUI.getState().openSheet(close => <InventoryEditor location={location} item={item} close={close} />)
}

export default function GymInventory() {
  const raw = useStore(s => s.S.gymInventory)
  const update = useStore(s => s.update)
  const [expanded, setExpanded] = useState(null)
  const items = inventoryOf({ gymInventory: raw })

  return <section className="card" style={{ marginBottom: 16 }}>
    <div className="ttl" style={{ marginBottom: 12 }}>{t('Gym inventory')}</div>
    {['bag', 'locker'].map(location => {
      const list = items.filter(i => i.location === location)
      const open = expanded === location
      return <div key={location} style={{ marginBottom: 8 }}>
        <Button variant="tinted" style={{ width: '100%' }} aria-expanded={open} onClick={() => setExpanded(open ? null : location)}>
          {locationName(location)} · {list.length}
        </Button>
        {open && <div style={{ paddingBlock: 12 }}>
          {!list.length && <div className="muted small" style={{ marginBottom: 8 }}>{t('No items yet')}</div>}
          {list.map(item => {
            const m = normalizeMediaRef(item.media)
            const other = location === 'bag' ? 'locker' : 'bag'
            return <div key={item.id} style={{ paddingBlock: 10, borderBottom: '1px solid var(--line)' }}>
              <div className="row" style={{ gap: 10 }}>
                {m && <button type="button" className="wmedia-item" style={{ width: 64, height: 64, flexShrink: 0 }} aria-label={t('Photo') + ': ' + item.name}
                  onClick={() => useUI.getState().openSheet(close => <div><h3>{item.name}</h3><MediaView m={m} name={item.name} /><Button onClick={close}>{t('Close')}</Button></div>)}>
                  <CustomThumb ex={{ custom: true, media: m }} />
                </button>}
                <div style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}>
                  <div>{item.name} × {item.quantity}</div>
                  {item.notes && <div className="muted small">{item.notes}</div>}
                </div>
              </div>
              <div className="row" style={{ gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                <Button size="sm" variant="tinted" onClick={() => editItem(location, item)}>{t('Edit')}</Button>
                <Button size="sm" variant="tinted" onClick={() => update(s => { moveInventoryItem(s, item.id, other) })}>
                  {other === 'bag' ? t('Move to gym bag') : t('Move to gym locker')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => confirmSheet({
                  title: t('Remove this item?'), message: item.name, confirmText: t('Remove'), danger: true,
                  onConfirm: () => update(s => { removeInventoryItem(s, item.id) })
                })}>{t('Remove')}</Button>
              </div>
            </div>
          })}
          <Button variant="primary" icon="plus" style={{ marginTop: 10, width: '100%' }} onClick={() => editItem(location)}>{t('Add item')}</Button>
        </div>}
      </div>
    })}
  </section>
}

function InventoryEditor({ location, item, close }) {
  const [name, setName] = useState(item?.name || '')
  const [quantity, setQuantity] = useState(String(item?.quantity || 1))
  const [notes, setNotes] = useState(item?.notes || '')
  const [where, setWhere] = useState(location)
  const [media, setMedia] = useState(normalizeMediaRef(item?.media))
  const { pick, busy, canAdd, note } = useMediaPicker()
  const camera = useRef(null), gallery = useRef(null)
  const user = useStore(s => s.user)
  const config = useStore(s => s.config)
  const supports = (!user && MOBILE) || (!user && !config) || config?.media?.inventory === true
  const hash = media?.hash, poster = media?.poster?.hash
  useEffect(() => hash ? mediaStore.hold([hash, poster]) : undefined, [hash, poster])
  const onFile = async e => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file || !supports) return
    const got = await pick(file)
    if (got?.kind === 'image') setMedia(got)
    else if (got) toast(t('Take photo'))
  }
  const valid = name.trim() && Number.isInteger(Number(quantity)) && Number(quantity) >= 1 && Number(quantity) <= 999
  const save = () => {
    if (!valid || busy) return
    let saved = false
    useStore.getState().update(s => { saved = saveInventoryItem(s, {
      id: item?.id || uid(), name, quantity, notes, location: where, media,
    }, !!item) })
    if (!saved) return
    if (media && supports) syncMedia({ force: true })
    toast(t('Item saved'))
    close()
  }
  return <>
    <h3>{item ? t('Edit item') : t('Add item')}</h3>
    <label className="sect-t">{t('Name')}</label>
    <TextField value={name} onChange={e => setName(e.target.value)} placeholder={t('Bath towel')} maxLength={120} />
    <label className="sect-t" style={{ marginTop: 12 }}>{t('Quantity')}</label>
    <TextField type="number" min="1" max="999" step="1" value={quantity} onChange={e => setQuantity(e.target.value)} />
    <label className="sect-t" style={{ marginTop: 12 }}>{t('Item location')}</label>
    <select className="field" value={where} onChange={e => setWhere(e.target.value)}>
      <option value="bag">{locationName('bag')}</option>
      <option value="locker">{locationName('locker')}</option>
    </select>
    <label className="sect-t" style={{ marginTop: 12 }}>{t('Item notes')}</label>
    <textarea className="field" rows={3} maxLength={1000} value={notes} onChange={e => setNotes(e.target.value)} />
    {media && <div style={{ marginBlock: 12 }}><MediaView m={media} name={name} />
      <Button variant="ghost" disabled={busy} onClick={() => setMedia(null)}>{t('Remove')} {t('Photo')}</Button></div>}
    <div className="row" style={{ flexWrap: 'wrap', gap: 8, marginBlock: 12 }}>
      <Button variant="tinted" icon="camera" disabled={!canAdd || !supports} onClick={() => camera.current?.click()}>{t('Take photo')}</Button>
      <Button variant="tinted" icon="image" disabled={!canAdd || !supports} onClick={() => gallery.current?.click()}>{t('Import photo')}</Button>
    </div>
    <input type="file" accept="image/*" capture="environment" ref={camera} hidden onChange={onFile} />
    <input type="file" accept="image/*" ref={gallery} hidden onChange={onFile} />
    {!supports && <div className="muted small">{t('Inventory photos require an updated server.')}</div>}
    {note && <div className="muted small">{note}</div>}
    <Button variant="primary" disabled={!valid || busy} onClick={save}>{busy ? t('Loading…') : t('Save')}</Button>
    <Button variant="ghost" disabled={busy} onClick={close}>{t('Cancel')}</Button>
  </>
}
