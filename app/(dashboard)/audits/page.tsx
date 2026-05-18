'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Loader2, ClipboardCheck, ChevronRight } from 'lucide-react'
import { format, startOfWeek, endOfWeek } from 'date-fns'
import clsx from 'clsx'
import Link from 'next/link'

export default function AuditsPage() {
  const [audits, setAudits] = useState<any[]>([])
  const [stores, setStores] = useState<any[]>([])
  const [me, setMe] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [newStoreId, setNewStoreId] = useState('')
  const [showNew, setShowNew] = useState(false)
  const [filterStore, setFilterStore] = useState('')
  const [filterStatus, setFilterStatus] = useState('')

  useEffect(() => {
    Promise.all([
      fetch('/api/auth/me').then(r => r.json()),
      fetch('/api/stores').then(r => r.json()),
    ]).then(([me, s]) => {
      setMe(me)
      setStores(s)
      setNewStoreId(me?.store_id ?? s[0]?.id ?? '')
    })
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({
      ...(filterStore && { store_id: filterStore }),
      ...(filterStatus && { status: filterStatus }),
    })
    const data = await fetch(`/api/audits?${params}`).then(r => r.json())
    setAudits(Array.isArray(data) ? data : [])
    setLoading(false)
  }, [filterStore, filterStatus])

  useEffect(() => { load() }, [load])

  async function createAudit() {
    if (!newStoreId || !me) return
    setCreating(true)
    const now = new Date()
    const week_start = format(startOfWeek(now, { weekStartsOn: 1 }), 'yyyy-MM-dd')
    const week_end   = format(endOfWeek(now,   { weekStartsOn: 1 }), 'yyyy-MM-dd')

    await fetch('/api/audits', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ store_id: newStoreId, week_start, week_end }),
    })
    setShowNew(false)
    setCreating(false)
    load()
  }

  const statusBadge = (s: string) => ({
    pending:     'bg-gray-100 text-gray-600',
    in_progress: 'bg-yellow-100 text-yellow-800',
    completed:   'bg-green-100 text-green-800',
  }[s] ?? 'bg-gray-100 text-gray-600')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Audits</h1>
          <p className="text-sm text-gray-500 mt-1">Weekly IT asset audits by store</p>
        </div>
        <button className="btn-primary" onClick={() => setShowNew(true)}>
          <Plus className="h-4 w-4" /> New Audit
        </button>
      </div>

      {showNew && (
        <div className="card p-5 border-blue-200 bg-blue-50">
          <h2 className="text-sm font-semibold text-blue-900 mb-3">Create Weekly Audit</h2>
          <div className="flex flex-wrap gap-3 items-end">
            <div>
              <label className="label text-blue-800">Select Store</label>
              <select className="input min-w-[200px]" value={newStoreId} onChange={e => setNewStoreId(e.target.value)}>
                {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div className="flex gap-2">
              <button className="btn-secondary" onClick={() => setShowNew(false)}>Cancel</button>
              <button className="btn-primary" onClick={createAudit} disabled={creating || !newStoreId}>
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Create'}
              </button>
            </div>
          </div>
          <p className="text-xs text-blue-700 mt-2">
            Current week: {format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'MMM d')} – {format(endOfWeek(new Date(), { weekStartsOn: 1 }), 'MMM d, yyyy')}
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <select className="input w-auto min-w-[160px]" value={filterStore} onChange={e => setFilterStore(e.target.value)}>
          <option value="">All Stores</option>
          {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select className="input w-auto min-w-[140px]" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="">All Status</option>
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>
      ) : audits.length === 0 ? (
        <div className="card py-16 text-center text-gray-500 text-sm">
          No audits yet. Click "New Audit" to start.
        </div>
      ) : (
        <div className="card divide-y divide-gray-100">
          {audits.map(audit => (
            <Link key={audit.id} href={`/audits/${audit.id}`}
              className="flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors">
              <div className="flex items-center gap-4">
                <div className={clsx('rounded-xl p-2.5', audit.status === 'completed' ? 'bg-green-100' : 'bg-gray-100')}>
                  <ClipboardCheck className={clsx('h-4 w-4', audit.status === 'completed' ? 'text-green-600' : 'text-gray-500')} />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{audit.store?.name ?? 'Unknown Store'}</p>
                  <p className="text-xs text-gray-500">
                    {format(new Date(audit.week_start), 'MMM d')} – {format(new Date(audit.week_end), 'MMM d, yyyy')}
                    {' · '}{audit.conducted_by_profile?.name ?? 'Unassigned'}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className={clsx('badge', statusBadge(audit.status))}>{audit.status.replace('_',' ')}</span>
                <ChevronRight className="h-4 w-4 text-gray-400" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
