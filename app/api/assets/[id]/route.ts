import { NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { Assets } from '@/lib/db'

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const asset = await Assets.find(params.id)
  if (!asset) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (session.role === 'oe' && session.storeId && asset.store_id !== session.storeId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await req.json()
  await Assets.update(params.id, body)
  return NextResponse.json({ success: true })
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  if (session.role === 'oe') return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  await Assets.delete(params.id)
  return NextResponse.json({ success: true })
}
