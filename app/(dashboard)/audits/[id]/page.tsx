'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, CheckCircle, Loader2, Save } from 'lucide-react'
import { format } from 'date-fns'
import clsx from 'clsx'
import Link from 'next/link'

type Condition = 'working' | 'damaged' | 'under_repair' | 'missing'

const CONDITIONS: { value: Condition; label: string; active: string }[] = [
  { value: 'working',      label: 'Working',      active: 'bg-green-600 text-white' },
  { value: 'damaged',      label: 'Damaged',      active: 'bg-red-600 text-white' },
  { value: 'under_repair', label: 'Under Repair', active: 'bg-yellow-500 text-white' },
  { value: 'missing',      label: 'Missing',      active: 'bg-purple-600 text-white' },
]

export default function AuditDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [data, setData] = useState<any>(null)
  const [rows, setRows] = useState<{ asset: any; condition: Condition | null; notes: string; saved: boolean }[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    fetch(`/api/audits/${id}`)
      .then(r => r.json())
      .then(d => {
        if (d.error) { router.push('/audits'); return }
        setData(d)
        const itemMap = new Map((d.audit_items ?? []).map((i: any) => [i.asset_id, i]))
        setRows((d.store_assets ?? []).map((asset: any) => {
          const existing = itemMap.get(asset.id) as any
          return { asset, condition: existing?.condition ?? null, notes: existing?.notes ?? '', saved: !!existing }
        }))
        setLoading(false)
      })
  }, [id])

  function setCondition(assetId: string, condition: Condition) {
    setRows(r => r.map(row => row.asset.id === assetId ? { ...row, condition, saved: false } : row))
  }

  function setNotes(assetId: string, notes: string) {
    setRows(r => r.map(row => row.asset.id === assetId ? { ...row, notes, saved: false } : row))
  }

  async function saveAll() {
    setSaving(true)
    const items = rows
      .filter(r => r.condition !== null)
      .map(r => ({ asset_id: r.asset.id, condition: r.condition!, notes: r.notes || undefined }))

    const allChecked = rows.length > 0 && rows.every(r => r.condition !== null)

    await fetch(`/api/audits/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items,
        status: allChecked ? 'completed' : 'in_progress',
        completed_at: allChecked ? new Date().toISOString() : null,
      }),
    })

    setRows(r => r.map(row => row.condition !== null ? { ...row, saved: true } : row))
    setData((d: any) => ({ ...d, status: allChecked ? 'completed' : 'in_progress' }))
    setSaving(false)
  }

  if (loading) {
    return <div className="flex justify-center py-24"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>
  }

  const checked = rows.filter(r => r.condition !== null).length
  const progress = rows.length > 0 ? Math.round((checked / rows.length) * 100) : 0

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center gap-3">
        <Link href="/audits" className="btn-secondary py-1.5 px-3">
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{data.store?.name} — Weekly Audit</h1>
          <p className="text-sm text-gray-500">
            {format(new Date(data.week_start), 'MMM d')} – {format(new Date(data.week_end), 'MMM d, yyyy')}
          </p>
        </div>
        <div className="ml-auto">
          <span className={clsx('badge text-sm py-1 px-3', {
            'bg-gray-100 text-gray-600': data.status === 'pending',
            'bg-yellow-100 text-yellow-800': data.status === 'in_progress',
            'bg-green-100 text-green-800': data.status === 'completed',
          })}>
            {data.status.replace('_',' ')}
          </span>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-medium text-gray-700">Progress</p>
          <p className="text-sm text-gray-500">{checked} / {rows.length} checked</p>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="card py-12 text-center text-gray-500 text-sm">
          No active assets in this store.
        </div>
      ) : (
        <div className="card divide-y divide-gray-100">
          {rows.map(row => (
            <div key={row.asset.id} className={clsx('p-4', row.saved && 'bg-green-50/40')}>
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 font-mono">{row.asset.serial_number}</p>
                  <p className="text-xs text-gray-500">
                    {row.asset.category?.name}
                    {row.asset.name && <> · {row.asset.name}</>}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CONDITIONS.map(c => (
                    <button key={c.value} onClick={() => setCondition(row.asset.id, c.value)}
                      className={clsx('px-3 py-1.5 rounded-lg text-xs font-medium transition-all',
                        row.condition === c.value ? c.active + ' shadow-sm' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      )}>
                      {c.label}
                    </button>
                  ))}
                </div>
              </div>
              {row.condition && row.condition !== 'working' && (
                <div className="mt-2">
                  <input className="input text-xs py-1.5" placeholder="Add notes (optional)…"
                    value={row.notes} onChange={e => setNotes(row.asset.id, e.target.value)} />
                </div>
              )}
              {row.saved && (
                <p className="text-xs text-green-600 mt-1 flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" /> Saved
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {rows.length > 0 && data.status !== 'completed' && (
        <div className="flex justify-end">
          <button className="btn-primary" onClick={saveAll} disabled={saving}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            {saving ? 'Saving…' : 'Save Audit Progress'}
          </button>
        </div>
      )}
    </div>
  )
}
