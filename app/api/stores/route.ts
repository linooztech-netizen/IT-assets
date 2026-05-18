import { NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { Stores } from '@/lib/db'
import { v4 as uuid } from 'uuid'

export async function GET(req: Request) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(await Stores.all())
}

export async function POST(req: Request) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { name, code, location } = await req.json()
  if (!name || !code) return NextResponse.json({ error: 'name and code required' }, { status: 400 })

  const upper = code.trim().toUpperCase()
  const existing = await Stores.findByCode(upper)
  if (existing) return NextResponse.json({ error: 'Store code already exists' }, { status: 400 })

  const store = { id: uuid(), name: name.trim(), code: upper, location: location?.trim() || null, created_at: new Date().toISOString() }
  await Stores.insert(store)
  return NextResponse.json(store, { status: 201 })
}
