'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Pencil, Trash2, Loader2, Store as StoreIcon, X } from 'lucide-react'
import { format } from 'date-fns'

export default function StoresPage() {
  const [stores, setStores] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ name: '', code: '', location: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [deleting, setDeleting] = useState<string | null>(null)
  const [assetCounts, setAssetCounts] = useState<Record<string, number>>({})

  useEffect(() => {
    fetch('/api/auth/me').then(r => r.json()).then(me => setRole(me.role ?? ''))
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    const [storesData, assetsData] = await Promise.all([
      fetch('/api/stores').then(r => r.json()),
      fetch('/api/assets?page_size=9999').then(r => r.json()),
    ])
    setStores(storesData)
    const counts: Record<string, number> = {}
    for (const a of assetsData.data ?? []) counts[a.store_id] = (counts[a.store_id] ?? 0) + 1
    setAssetCounts(counts)
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  function openAdd() { setEditing(null); setForm({ name: '', code: '', location: '' }); setError(''); setShowModal(true) }
  function openEdit(s: any) { setEditing(s); setForm({ name: s.name, code: s.code, location: s.location ?? '' }); setError(''); setShowModal(true) }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)
    const payload = { name: form.name.trim(), code: form.code.trim(), location: form.location.trim() || undefined }
    const url = editing ? `/api/stores/${editing.id}` : '/api/stores'
    const method = editing ? 'PUT' : 'POST'
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
    if (res.ok) { setShowModal(false); load() }
    else { const d = await res.json(); setError(d.error ?? 'Failed'); }
    setSaving(false)
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this store?')) return
    setDeleting(id)
    await fetch(`/api/stores/${id}`, { method: 'DELETE' })
    setDeleting(null)
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Stores</h1>
          <p className="text-sm text-gray-500 mt-1">{stores.length} stores</p>
        </div>
        {role === 'admin' && (
          <button className="btn-primary" onClick={openAdd}><Plus className="h-4 w-4" /> Add Store</button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>
      ) : stores.length === 0 ? (
        <div className="card py-16 text-center text-gray-500 text-sm">
          No stores yet.{role === 'admin' && ' Click "Add Store" to create one.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {stores.map(store => (
            <div key={store.id} className="card p-5">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="bg-blue-50 rounded-lg p-2.5"><StoreIcon className="h-5 w-5 text-blue-600" /></div>
                  <div>
                    <p className="font-semibold text-gray-900">{store.name}</p>
                    <p className="text-xs font-mono text-gray-500">{store.code}</p>
                  </div>
                </div>
                {role === 'admin' && (
                  <div className="flex gap-1">
                    <button className="p-1.5 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50" onClick={() => openEdit(store)}>
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50" onClick={() => handleDelete(store.id)} disabled={deleting === store.id}>
                      {deleting === store.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </div>
                )}
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100 space-y-1">
                {store.location && <p className="text-xs text-gray-500">{store.location}</p>}
                <p className="text-sm font-medium text-blue-600">{assetCounts[store.id] ?? 0} assets</p>
                <p className="text-xs text-gray-400">Added {format(new Date(store.created_at), 'MMM d, yyyy')}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">{editing ? 'Edit Store' : 'Add Store'}</h2>
              <button onClick={() => setShowModal(false)}><X className="h-5 w-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSave} className="px-6 py-5 space-y-4">
              <div>
                <label className="label">Store Name *</label>
                <input className="input" required placeholder="e.g. Downtown Mall" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div>
                <label className="label">Store Code *</label>
                <input className="input font-mono" required placeholder="e.g. DT01" value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value }))} />
                <p className="text-xs text-gray-500 mt-1">Short unique identifier (auto-uppercased)</p>
              </div>
              <div>
                <label className="label">Location (optional)</label>
                <input className="input" placeholder="e.g. 123 Main Street" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
              </div>
              {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{error}</div>}
              <div className="flex gap-3 pt-1">
                <button type="button" className="btn-secondary flex-1 justify-center" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary flex-1 justify-center" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? 'Save' : 'Add Store'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
