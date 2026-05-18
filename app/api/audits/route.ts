import { NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { Audits } from '@/lib/db'
import { v4 as uuid } from 'uuid'

export async function GET(req: Request) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const url = new URL(req.url)
  const rows = await Audits.query({
    store_id:   url.searchParams.get('store_id') ?? undefined,
    status:     url.searchParams.get('status') ?? undefined,
    only_store: session.role === 'oe' ? (session.storeId ?? undefined) : undefined,
  })
  return NextResponse.json(rows)
}

export async function POST(req: Request) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { store_id, week_start, week_end } = await req.json()
  if (!store_id || !week_start || !week_end) {
    return NextResponse.json({ error: 'store_id, week_start, week_end required' }, { status: 400 })
  }
  if (session.role === 'oe' && session.storeId && store_id !== session.storeId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const audit = {
    id: uuid(), store_id, conducted_by: session.userId,
    week_start, week_end, status: 'pending' as const,
    notes: null, created_at: new Date().toISOString(), completed_at: null,
  }
  await Audits.insert(audit)
  const enriched = await Audits.find(audit.id)
  return NextResponse.json(enriched, { status: 201 })
}
