'use client'

import { useState } from 'react'
import { X, Loader2 } from 'lucide-react'
import type { Asset, AssetCategory, Store } from '@/lib/types'

interface Props {
  asset?: Asset | null
  stores: Store[]
  categories: AssetCategory[]
  defaultStoreId?: string
  onClose: () => void
  onSaved: () => void
}

export default function AssetModal({ asset, stores, categories, defaultStoreId, onClose, onSaved }: Props) {
  const isEdit = !!asset

  const [form, setForm] = useState({
    serial_number: asset?.serial_number ?? '',
    name: asset?.name ?? '',
    category_id: asset?.category_id ?? categories[0]?.id ?? '',
    store_id: asset?.store_id ?? defaultStoreId ?? stores[0]?.id ?? '',
    status: asset?.status ?? 'working',
    notes: asset?.notes ?? '',
    purchase_date: asset?.purchase_date ?? '',
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  function update(field: string, value: string) {
    setForm(f => ({ ...f, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    const payload = {
      serial_number: form.serial_number.trim(),
      name: form.name.trim() || null,
      category_id: form.category_id,
      store_id: form.store_id,
      status: form.status,
      notes: form.notes.trim() || null,
      purchase_date: form.purchase_date || null,
    }

    const url = isEdit ? `/api/assets/${asset!.id}` : '/api/assets'
    const method = isEdit ? 'PUT' : 'POST'

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    if (res.ok) {
      onSaved()
    } else {
      const data = await res.json()
      setError(data.error ?? 'Failed to save')
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">{isEdit ? 'Edit Asset' : 'Add Asset'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-700"><X className="h-5 w-5" /></button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="label">Serial Number *</label>
            <input className="input font-mono" placeholder="e.g. SN-2024-00123" required
              value={form.serial_number} onChange={e => update('serial_number', e.target.value)} />
          </div>
          <div>
            <label className="label">Category *</label>
            <select className="input" required value={form.category_id} onChange={e => update('category_id', e.target.value)}>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Store *</label>
            <select className="input" required value={form.store_id} onChange={e => update('store_id', e.target.value)}>
              {stores.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
            </select>
          </div>
          <div>
            <label className="label">Status *</label>
            <select className="input" required value={form.status} onChange={e => update('status', e.target.value)}>
              <option value="working">Working</option>
              <option value="damaged">Damaged</option>
              <option value="under_repair">Under Repair</option>
              <option value="retired">Retired</option>
            </select>
          </div>
          <div>
            <label className="label">Description (optional)</label>
            <input className="input" placeholder="e.g. Front desk scanner"
              value={form.name} onChange={e => update('name', e.target.value)} />
          </div>
          <div>
            <label className="label">Purchase Date (optional)</label>
            <input type="date" className="input" value={form.purchase_date}
              onChange={e => update('purchase_date', e.target.value)} />
          </div>
          <div>
            <label className="label">Notes (optional)</label>
            <textarea className="input resize-none" rows={3} placeholder="Any additional notes…"
              value={form.notes} onChange={e => update('notes', e.target.value)} />
          </div>

          {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{error}</div>}

          <div className="flex gap-3 pt-2">
            <button type="button" className="btn-secondary flex-1 justify-center" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary flex-1 justify-center" disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : isEdit ? 'Save Changes' : 'Add Asset'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
