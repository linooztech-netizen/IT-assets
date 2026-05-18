'use client'

import { useEffect, useState, useCallback } from 'react'
import { Plus, Pencil, X, Loader2, UserCircle } from 'lucide-react'
import { ROLE_LABELS } from '@/lib/types'
import { format } from 'date-fns'
import clsx from 'clsx'

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([])
  const [stores, setStores] = useState<any[]>([])
  const [me, setMe] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'oe', store_id: '' })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([
      fetch('/api/auth/me').then(r => r.json()),
      fetch('/api/stores').then(r => r.json()),
    ]).then(([m, s]) => {
      setMe(m)
      setStores(s)
      setForm(f => ({ ...f, store_id: s[0]?.id ?? '' }))
    })
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    const data = await fetch('/api/users').then(r => r.json())
    setUsers(Array.isArray(data) ? data : [])
    setLoading(false)
  }, [])

  useEffect(() => { load() }, [load])

  function openAdd() {
    setEditing(null)
    setForm({ name: '', email: '', password: '', role: 'oe', store_id: stores[0]?.id ?? '' })
    setError('')
    setShowModal(true)
  }

  function openEdit(u: any) {
    setEditing(u)
    setForm({ name: u.name, email: '', password: '', role: u.role, store_id: u.store_id ?? stores[0]?.id ?? '' })
    setError('')
    setShowModal(true)
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setSaving(true)
    const url = editing ? `/api/users/${editing.id}` : '/api/users'
    const method = editing ? 'PUT' : 'POST'
    const body = editing
      ? { name: form.name, role: form.role, store_id: form.role === 'admin' ? null : form.store_id || null }
      : { name: form.name, email: form.email, password: form.password, role: form.role, store_id: form.role === 'admin' ? null : form.store_id || null }

    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    if (res.ok) { setShowModal(false); load() }
    else { const d = await res.json(); setError(d.error ?? 'Failed') }
    setSaving(false)
  }

  const roleColor = (role: string) => ({
    admin: 'bg-purple-100 text-purple-800',
    manager: 'bg-blue-100 text-blue-800',
    oe: 'bg-gray-100 text-gray-700',
  }[role] ?? 'bg-gray-100 text-gray-700')

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Users</h1>
          <p className="text-sm text-gray-500 mt-1">{users.length} users</p>
        </div>
        {(me?.role === 'admin' || me?.role === 'manager') && (
          <button className="btn-primary" onClick={openAdd}><Plus className="h-4 w-4" /> Add User</button>
        )}
      </div>

      {loading ? (
        <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-blue-600" /></div>
      ) : (
        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Name</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Role</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Store</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Added</th>
                {(me?.role === 'admin' || me?.role === 'manager') && <th className="px-4 py-3" />}
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <UserCircle className="h-5 w-5 text-gray-400 flex-shrink-0" />
                      <span className="font-medium text-gray-900">{u.name}</span>
                      {u.id === me?.id && <span className="badge bg-blue-100 text-blue-700">You</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{u.email}</td>
                  <td className="px-4 py-3">
                    <span className={clsx('badge', roleColor(u.role))}>{ROLE_LABELS[u.role as keyof typeof ROLE_LABELS]}</span>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{u.store?.name ?? (u.role === 'admin' ? '—' : 'Unassigned')}</td>
                  <td className="px-4 py-3 text-gray-500">{format(new Date(u.created_at), 'dd MMM yyyy')}</td>
                  {(me?.role === 'admin' || me?.role === 'manager') && (
                    <td className="px-4 py-3">
                      <button className="p-1.5 rounded text-gray-400 hover:text-blue-600 hover:bg-blue-50" onClick={() => openEdit(u)}>
                        <Pencil className="h-4 w-4" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <h2 className="text-lg font-semibold">{editing ? 'Edit User' : 'Add User'}</h2>
              <button onClick={() => setShowModal(false)}><X className="h-5 w-5 text-gray-400" /></button>
            </div>
            <form onSubmit={handleSave} className="px-6 py-5 space-y-4">
              <div>
                <label className="label">Full Name *</label>
                <input className="input" required placeholder="e.g. Ravi Kumar" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              {!editing && (
                <>
                  <div>
                    <label className="label">Email *</label>
                    <input className="input" type="email" required placeholder="user@company.com" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                  </div>
                  <div>
                    <label className="label">Password *</label>
                    <input className="input" type="password" required minLength={6} placeholder="Min 6 characters" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} />
                  </div>
                </>
              )}
              <div>
                <label className="label">Role *</label>
                <select className="input" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                  {me?.role === 'admin' && <option value="admin">Admin</option>}
                  {me?.role === 'admin' && <option value="manager">Manager</option>}
                  <option value="oe">Operations Executive</option>
                </select>
              </div>
              {form.role !== 'admin' && (
                <div>
                  <label className="label">Assign to Store</label>
                  <select className="input" value={form.store_id} onChange={e => setForm(f => ({ ...f, store_id: e.target.value }))}>
                    <option value="">— No store —</option>
                    {stores.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
                  </select>
                </div>
              )}
              {error && <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">{error}</div>}
              <div className="flex gap-3 pt-1">
                <button type="button" className="btn-secondary flex-1 justify-center" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn-primary flex-1 justify-center" disabled={saving}>
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : editing ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
