import { NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { Assets, Stores, Audits, Categories } from '@/lib/db'
import { seedIfEmpty } from '@/lib/db/seed'

export async function GET(req: Request) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try { await seedIfEmpty() } catch { /* ignore if DB not ready */ }

  const [allAssets, stores, categories, audits] = await Promise.all([
    Assets.allSimple(),
    Stores.all(),
    Categories.all(),
    Audits.query({ only_store: session.role === 'oe' ? (session.storeId ?? undefined) : undefined }),
  ])

  let assets = allAssets as any[]
  if (session.role === 'oe' && session.storeId) {
    assets = assets.filter((a: any) => a.store_id === session.storeId)
  }

  const total      = assets.length
  const working    = assets.filter((a: any) => a.status === 'working').length
  const damaged    = assets.filter((a: any) => a.status === 'damaged').length
  const underRepair = assets.filter((a: any) => a.status === 'under_repair').length
  const retired    = assets.filter((a: any) => a.status === 'retired').length

  const catMap: Record<string, number> = {}
  for (const a of assets) {
    const cat = (categories as any[]).find((c: any) => c.id === a.category_id)?.name ?? 'Unknown'
    catMap[cat] = (catMap[cat] ?? 0) + 1
  }

  const storeMap: Record<string, { name: string; total: number; damaged: number }> = {}
  for (const a of assets) {
    const store = (stores as any[]).find((s: any) => s.id === a.store_id)
    if (!store) continue
    if (!storeMap[store.id]) storeMap[store.id] = { name: store.name, total: 0, damaged: 0 }
    storeMap[store.id].total++
    if (a.status === 'damaged' || a.status === 'under_repair') storeMap[store.id].damaged++
  }

  const recentAudits = (audits as any[]).slice(0, 5)

  return NextResponse.json({
    stats: { total, working, damaged, underRepair, retired, storeCount: (stores as any[]).length },
    byCat: catMap,
    byStore: Object.values(storeMap).sort((a, b) => b.total - a.total),
    recentAudits,
  })
}
