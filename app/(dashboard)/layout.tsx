import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth'
import Sidebar from '@/components/layout/Sidebar'
import { Users, Stores } from '@/lib/db'
import { seedIfEmpty } from '@/lib/db/seed'
import type { Profile } from '@/lib/types'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  try { await seedIfEmpty() } catch { /* DB may not be ready on first load */ }

  const session = await getSession()
  if (!session) redirect('/login')

  const user = await Users.find(session.userId)
  if (!user) redirect('/login')

  const store = user.store_id ? await Stores.find(user.store_id) : null

  const profile: Profile = {
    id: user.id,
    name: user.name,
    role: user.role as Profile['role'],
    store_id: user.store_id ?? null,
    created_at: user.created_at,
    store: store ? (store as any) : undefined,
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50">
      <Sidebar profile={profile} />
      <main className="flex-1 overflow-y-auto">
        <div className="p-6 lg:p-8 pt-16 lg:pt-8">
          {children}
        </div>
      </main>
    </div>
  )
}
