export type Role = 'admin' | 'demo'
export type Session = { role: Role; exp: number }

export const SESSION_COOKIE = 'session'
export const SESSION_SECONDS = 8 * 60 * 60

const MIN_SECRET_BYTES = 32
const encoder = new TextEncoder()

async function secretKey() {
    const secret = encoder.encode(process.env.SESSION_SECRET ?? '')
    if (secret.length < MIN_SECRET_BYTES) return null
    return crypto.subtle.importKey('raw', secret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
}

function toBase64Url(bytes: Uint8Array) {
    return btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '')
}

function fromBase64Url(value: string) {
    return atob(value.replace(/-/g, '+').replace(/_/g, '/'))
}

async function sign(key: CryptoKey, value: string) {
    return toBase64Url(new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(value))))
}

function constantTimeEqual(a: string, b: string) {
    if (a.length !== b.length) return false
    let difference = 0
    for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i)
    return difference === 0
}

export async function createSessionToken(role: Role, now = Date.now()) {
    const key = await secretKey()
    if (!key) return null
    const session: Session = { role, exp: now + SESSION_SECONDS * 1000 }
    const payload = toBase64Url(encoder.encode(JSON.stringify(session)))
    return `${payload}.${await sign(key, payload)}`
}

export async function verifySessionToken(token: string | undefined): Promise<Session | null> {
    const key = await secretKey()
    if (!key || !token) return null

    const [payload, signature, ...rest] = token.split('.')
    if (!payload || !signature || rest.length > 0) return null
    if (!constantTimeEqual(await sign(key, payload), signature)) return null

    try {
        const { role, exp } = JSON.parse(fromBase64Url(payload))
        if (role !== 'admin' && role !== 'demo') return null
        if (typeof exp !== 'number') return null
        if (exp <= Date.now()) return null
        return { role, exp }
    } catch {
        return null
    }
}

export async function passwordMatches(input: string) {
    const password = process.env.ADMIN_PASSWORD
    if (!password) return false
    const key = await secretKey()
    if (!key) return false
    return constantTimeEqual(await sign(key, input), await sign(key, password))
}

export function isDemoLoginEnabled() {
    return process.env.DEMO_LOGIN_ENABLED === 'true'
}
