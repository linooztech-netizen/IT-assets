import { NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { Users } from '@/lib/db'
import { signToken, COOKIE_NAME } from '@/lib/auth'
import { seedIfEmpty } from '@/lib/db/seed'

export async function POST(req: Request) {
  try {
    await seedIfEmpty()
  } catch {
    // If seed fails (e.g. DB not yet configured), continue — login will fail with a clearer error
  }

  const { email, password } = await req.json()
  if (!email || !password) {
    return NextResponse.json({ error: 'Email and password required' }, { status: 400 })
  }

  const user = await Users.findByEmail(email)
  if (!user) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
  }

  const valid = bcrypt.compareSync(password, user.password_hash)
  if (!valid) {
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
  }

  const token = await signToken({
    userId: user.id,
    role: user.role,
    storeId: user.store_id,
    name: user.name,
  })

  const res = NextResponse.json({ success: true })
  res.cookies.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
  })
  return res
}
