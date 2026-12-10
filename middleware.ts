import { NextResponse, type NextRequest } from 'next/server'
import { SESSION_COOKIE, verifySessionToken } from '@/src/lib/session'

export async function middleware(request: NextRequest) {
    const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)
    if (session) return NextResponse.next()

    if (request.nextUrl.pathname.startsWith('/admin/orders/api')) {
        return NextResponse.json({ error: 'No autorizado' }, { status: 401 })
    }
    return NextResponse.redirect(new URL('/login', request.url))
}

export const config = {
    matcher: '/admin/:path*'
}
