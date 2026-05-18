import { NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { Assets } from '@/lib/db'
import { v4 as uuid } from 'uuid'

export async function GET(req: Request) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const url = new URL(req.url)
  const opts = {
    search:      url.searchParams.get('search') ?? undefined,
    store_id:    url.searchParams.get('store_id') ?? undefined,
    category_id: url.searchParams.get('category_id') ?? undefined,
    status:      url.searchParams.get('status') ?? undefined,
    page:        parseInt(url.searchParams.get('page') ?? '0'),
    page_size:   parseInt(url.searchParams.get('page_size') ?? '20'),
    only_store:  session.role === 'oe' ? (session.storeId ?? undefined) : undefined,
  }

  const result = await Assets.query(opts)
  return NextResponse.json(result)
}

export async function POST(req: Request) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { serial_number, name, category_id, store_id, status, notes, purchase_date } = body

  if (!serial_number || !category_id || !store_id) {
    return NextResponse.json({ error: 'serial_number, category_id, store_id required' }, { status: 400 })
  }
  if (session.role === 'oe' && session.storeId && store_id !== session.storeId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const existing = await Assets.findBySerial(serial_number.trim())
  if (existing) return NextResponse.json({ error: 'Serial number already exists' }, { status: 400 })

  const now = new Date().toISOString()
  const asset = {
    id: uuid(), serial_number: serial_number.trim(),
    name: name?.trim() || null, category_id, store_id,
    status: status ?? 'working', added_by: session.userId,
    notes: notes?.trim() || null, purchase_date: purchase_date || null,
    created_at: now, updated_at: now,
  }
  await Assets.insert(asset)
  return NextResponse.json(asset, { status: 201 })
}
