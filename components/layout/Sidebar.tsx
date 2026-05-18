'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  LayoutDashboard, Package, ClipboardList,
  Store, Users, Monitor, LogOut, Menu, X,
} from 'lucide-react'
import { useState } from 'react'
import type { Profile } from '@/lib/types'
import { ROLE_LABELS } from '@/lib/types'
import clsx from 'clsx'

const navItems = [
  { href: '/dashboard', label: 'Dashboard',  icon: LayoutDashboard, roles: ['admin','manager','oe'] },
  { href: '/assets',    label: 'Assets',     icon: Package,          roles: ['admin','manager','oe'] },
  { href: '/audits',    label: 'Audits',     icon: ClipboardList,    roles: ['admin','manager','oe'] },
  { href: '/stores',    label: 'Stores',     icon: Store,            roles: ['admin','manager','oe'] },
  { href: '/users',     label: 'Users',      icon: Users,            roles: ['admin','manager'] },
]

export default function Sidebar({ profile }: { profile: Profile }) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)

  async function handleLogout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  const visible = navItems.filter(n => n.roles.includes(profile.role))

  return (
    <>
      <button
        className="fixed top-4 left-4 z-50 lg:hidden bg-white rounded-lg p-2 shadow-md border border-gray-200"
        onClick={() => setOpen(!open)}
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
      )}

      <aside className={clsx(
        'fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 flex flex-col transition-transform lg:translate-x-0 lg:static lg:flex',
        open ? 'translate-x-0' : '-translate-x-full'
      )}>
        <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-200">
          <div className="bg-blue-600 rounded-lg p-1.5">
            <Monitor className="h-5 w-5 text-white" />
          </div>
          <div className="leading-tight">
            <p className="font-bold text-gray-900 text-sm">IT Assets</p>
            <p className="text-xs text-gray-500">Store Management</p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visible.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + '/')
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors',
                  active ? 'bg-blue-50 text-blue-700' : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                )}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                {label}
              </Link>
            )
          })}
        </nav>

        <div className="px-3 py-4 border-t border-gray-200">
          <div className="px-3 py-2 mb-2 rounded-lg bg-gray-50">
            <p className="text-sm font-medium text-gray-900 truncate">{profile.name}</p>
            <p className="text-xs text-gray-500">{ROLE_LABELS[profile.role]}</p>
            {profile.store && <p className="text-xs text-blue-600 mt-0.5">{profile.store.name}</p>}
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-700 transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  )
}
