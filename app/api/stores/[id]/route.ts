import { NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { Stores } from '@/lib/db'

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const store = await Stores.find(params.id)
  if (!store) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { name, code, location } = await req.json()
  const patch = {
    name: name?.trim() ?? store.name,
    code: code?.trim().toUpperCase() ?? store.code,
    location: location?.trim() || null,
  }
  await Stores.update(params.id, patch)
  return NextResponse.json({ ...store, ...patch })
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.role !== 'admin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  await Stores.delete(params.id)
  return NextResponse.json({ success: true })
}
