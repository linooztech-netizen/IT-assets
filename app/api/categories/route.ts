import { NextResponse } from 'next/server'
import { getSessionFromRequest } from '@/lib/auth'
import { Categories } from '@/lib/db'

export async function GET(req: Request) {
  const session = await getSessionFromRequest(req)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  return NextResponse.json(await Categories.all())
}
