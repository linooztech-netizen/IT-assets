import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { Users, Stores } from '@/lib/db'
import { getSessionFromRequest } from '@/lib/auth'
import { v4 as uuid } from 'uuid'

export async function GET(req: Request) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['admin', 'manager'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const users = await Users.all()
  const stores = await Stores.all()
  const storeMap = new Map(stores.map((s: any) => [s.id, s]))

  return NextResponse.json(users.map((u: any) => ({
    id: u.id, name: u.name, email: u.email, role: u.role,
    store_id: u.store_id, created_at: u.created_at,
    store: u.store_id ? (storeMap.get(u.store_id) ?? null) : null,
  })))
}

export async function POST(req: Request) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (!['admin', 'manager'].includes(session.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { name, email, password, role, store_id } = await req.json()
  if (!name || !email || !password || !role) {
    return NextResponse.json({ error: 'name, email, password, role required' }, { status: 400 })
  }
  if (session.role === 'manager' && role !== 'oe') {
    return NextResponse.json({ error: 'Managers can only create OE users' }, { status: 403 })
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'Password must be at least 6 characters' }, { status: 400 })
  }

  const existing = await Users.findByEmail(email)
  if (existing) return NextResponse.json({ error: 'Email already in use' }, { status: 400 })

  const hash = bcrypt.hashSync(password, 10)
  const user = {
    id: uuid(), name: name.trim(), email: email.trim().toLowerCase(),
    password_hash: hash, role,
    store_id: role === 'admin' ? null : (store_id || null),
    created_at: new Date().toISOString(),
  }
  await Users.insert(user)
  return NextResponse.json({ id: user.id, name: user.name, email: user.email, role: user.role, store_id: user.store_id, created_at: user.created_at }, { status: 201 })
}
