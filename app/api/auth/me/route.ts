import { NextResponse } from 'next/server'
import { getSession } from '@/lib/auth'
import { Users, Stores } from '@/lib/db'

export async function GET() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const user = await Users.find(session.userId)
  if (!user) return NextResponse.json({ error: 'User not found' }, { status: 404 })

  const store = user.store_id ? await Stores.find(user.store_id) : null

  return NextResponse.json({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    store_id: user.store_id,
    store: store ?? null,
    created_at: user.created_at,
  })
}
