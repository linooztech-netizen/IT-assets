'use client'

import { useEffect, useState, useCallback } from 'react'
import AssetModal from '@/components/assets/AssetModal'
import { Plus, Search, Pencil, Trash2, Loader2, ChevronLeft, ChevronRight } from 'lucide-react'
import type { Asset, Store, AssetCategory } from '@/lib/types'
import { ASSET_STATUS_LABELS, ASSET_STATUS_COLORS } from '@/lib/types'
import clsx from 'clsx'
import { format } from 'date-fns'

const PAGE_SIZE = 20

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [stores, setStores] = useState<Store[]>([])
  const [categories, setCategories] = useState<AssetCategory[]>([])
  const [me, setMe] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [filterStore, setFilterStore] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterStatus, setFilterStatus] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<Asset | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([
      fetch('/api/auth/me').then(r => r.json()),
      fetch('/api/stores').then(r => r.json()),
      fetch('/api/categories').then(r => r.json()),
    ]).then(([me, stores, cats]) => {
      setMe(me)
      setStores(stores)
      setCategories(cats)
    })
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams({
      page: String(page),
      page_size: String(PAGE_SIZE),
      ...(search && { search }),
      ...(filterStore && { store_id: filterStore }),
      ...(filterCategory && { category_id: filterCategory }),
      ...(filterStatus && { status: filterStatus }),
    })
    const { data, total } = await fetch(`/api/assets?${params}`).then(r => r.json())
    setAssets(data)
    setTotal(total)
    setLoading(false)
  }, [page, search, filterStore, filterCategory, filterStatus])

  useEffect(() => { load() }, [load])

  async function handleDelete(id: string) {
    setDeleting(id)
    await fetch(`/api/assets/${id}`, { method: 'DELETE' })
    setDeleting(null)
    load()
  }

  const totalPages = Math.ceil(total / PAGE_SIZE)
  const canAdd = !!me

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Assets</h1>
          <p className="text-sm text-gray-500 mt-1">{total} assets total</p>
        </div>
        {canAdd && (
          <button className="btn-primary" onClick={() => { setEditing(null); setShowModal(true) }}>
            <Plus className="h-4 w-4" /> Add Asset
          </button>
        )}
      </div>

      <div className="card p-4">
        <div className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input className="input pl-9" placeholder="Search serial number…" value={search}
              onChange={e => { setSearch(e.target.value); setPage(0) }} />
          </div>
          <select className="input w-auto min-w-[160px]" value={filterStore}
            onChange={e => { setFilterStore(e.target.value); setPage(0) }}>
            <option value="">All Stores</option>
            {stores.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className="input w-auto min-w-[160px]" value={filterCategory}
            onChange={e => { setFilterCategory(e.target.value); setPage(0) }}>
            <option value="">All Categories</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="input w-auto min-w-[140px]" value={filterStatus}
            onChange={e => { setFilterStatus(e.target.value); setPage(0) }}>
            <option value="">All Status</option>
            <option value="working">Working</option>
            <option value="damaged">Damaged</option>
            <option value="under_repair">Under Repair</option>
            <option value="retired">Retired</option>
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="flex justify-center items-center py-16">
            <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          </div>
        ) : assets.length === 0 ? (
          <div className="py-16 text-center text-gray-500 text-sm">
            No assets found. Click "Add Asset" to get started.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Serial Number</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Category</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Store</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Description</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Updated</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {assets.map(asset => (
                  <tr key={asset.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono font-medium text-gray-900">{asset.serial_number}</td>
                    <td className="px-4 py-3 text-gray-700">{(asset.category as any)?.name}</td>
                    <td className="px-4 py-3 text-gray-700">{(asset.store as any)?.name}</td>
                    <td className="px-4 py-3">
                      <span className={clsx('badge', ASSET_STATUS_COLORS[asset.status])}>
                        {ASSET_STATUS_LABELS[asset.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 max-w-[180px] truncate">{asset.name ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                      {format(new Date(asset.updated_at), 'dd MMM yyyy')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          className="p-1.5 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          onClick={() => { setEditing(asset); setShowModal(true) }}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {me?.role !== 'oe' && (
                          <button
                            className="p-1.5 rounded text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            onClick={() => handleDelete(asset.id)}
                            disabled={deleting === asset.id}
                          >
                            {deleting === asset.id
                              ? <Loader2 className="h-4 w-4 animate-spin" />
                              : <Trash2 className="h-4 w-4" />}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
            <p className="text-sm text-gray-600">
              Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total}
            </p>
            <div className="flex gap-2">
              <button className="btn-secondary py-1.5 px-3 disabled:opacity-40"
                disabled={page === 0} onClick={() => setPage(p => p - 1)}>
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button className="btn-secondary py-1.5 px-3 disabled:opacity-40"
                disabled={page >= totalPages - 1} onClick={() => setPage(p => p + 1)}>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <AssetModal
          asset={editing}
          stores={stores}
          categories={categories}
          defaultStoreId={me?.store_id ?? undefined}
          onClose={() => setShowModal(false)}
          onSaved={() => { setShowModal(false); load() }}
        />
      )}
    </div>
  )
}
