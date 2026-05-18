import { NextResponse, type NextRequest } from 'next/server'

const COOKIE = 'it_assets_session'
const SECRET = process.env.JWT_SECRET ?? 'it-assets-super-secret-key-change-in-prod-2024'

async function getSecretKey() {
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify']
  )
}

function base64UrlDecode(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/').padEnd(str.length + (4 - str.length % 4) % 4, '=')
  const binary = atob(padded)
  return Uint8Array.from(binary, c => c.charCodeAt(0))
}

async function verifyJWT(token: string): Promise<boolean> {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return false

    const key = await getSecretKey()
    const data = new TextEncoder().encode(`${parts[0]}.${parts[1]}`)
    const sig = base64UrlDecode(parts[2])

    const valid = await crypto.subtle.verify('HMAC', key, sig.buffer as ArrayBuffer, data)
    if (!valid) return false

    const payload = JSON.parse(new TextDecoder().decode(base64UrlDecode(parts[1])))
    if (payload.exp && payload.exp < Date.now() / 1000) return false

    return true
  } catch {
    return false
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const isPublic = pathname.startsWith('/login') || pathname === '/api/auth/login'

  const token = request.cookies.get(COOKIE)?.value
  const valid = token ? await verifyJWT(token) : false

  if (!valid && !isPublic) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (valid && pathname.startsWith('/login')) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
