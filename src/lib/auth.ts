import { cookies } from 'next/headers'
import { createSessionToken, SESSION_COOKIE, SESSION_SECONDS, verifySessionToken, type Role } from './session'

export async function createSession(role: Role) {
    const token = await createSessionToken(role)
    if (!token) return false

    const store = await cookies()
    store.set(SESSION_COOKIE, token, {
        httpOnly: true,
        secure: true,
        sameSite: 'lax',
        path: '/',
        maxAge: SESSION_SECONDS
    })
    return true
}

export async function destroySession() {
    const store = await cookies()
    store.delete(SESSION_COOKIE)
}

export async function readSession() {
    const store = await cookies()
    return verifySessionToken(store.get(SESSION_COOKIE)?.value)
}

export async function requireRole(required: 'admin' | 'viewer') {
    const session = await readSession()
    if (!session) return null
    if (required === 'admin' && session.role !== 'admin') return null
    return session
}
