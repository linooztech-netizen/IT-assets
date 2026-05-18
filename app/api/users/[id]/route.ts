import { NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { Users, Stores } from '@/lib/db'

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['admin', 'manager'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const user = await Users.find(params.id)
  if (!user) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { name, role, store_id } = await req.json()
  if (session.role === 'manager' && role && role !== 'oe') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const newRole = role ?? user.role
  const patch = {
    name: name?.trim() ?? user.name,
    role: newRole,
    store_id: newRole === 'admin' ? null : (store_id ?? user.store_id),
  }
  await Users.update(params.id, patch)

  const store = patch.store_id ? await Stores.find(patch.store_id) : null
  return NextResponse.json({ ...user, ...patch, store })
}
