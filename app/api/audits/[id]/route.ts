import { NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { Audits, Assets, AuditItems } from '@/lib/db'
import { v4 as uuid } from 'uuid'

export async function GET(req: Request, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const audit = await Audits.find(params.id)
  if (!audit) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (session.role === 'oe' && session.storeId && audit.store_id !== session.storeId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const [storeAssets, items] = await Promise.all([
    Assets.allForStore(audit.store_id),
    AuditItems.forAudit(params.id),
  ])

  return NextResponse.json({ ...audit, store_assets: storeAssets, audit_items: items })
}

export async function PUT(req: Request, { params }: { params: { id: string } }) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const audit = await Audits.find(params.id)
  if (!audit) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (session.role === 'oe' && session.storeId && audit.store_id !== session.storeId) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { items, status, completed_at } = await req.json()

  if (items?.length > 0) {
    await AuditItems.upsertMany(
      items.map((item: { asset_id: string; condition: string; notes?: string }) => ({
        id: uuid(), audit_id: params.id, asset_id: item.asset_id,
        condition: item.condition, notes: item.notes ?? null,
        checked_by: session.userId, checked_at: new Date().toISOString(),
      }))
    )
  }

  await Audits.update(params.id, { status, completed_at })
  return NextResponse.json({ success: true })
}
