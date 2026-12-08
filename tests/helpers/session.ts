import { vi } from 'vitest'
import { createSessionToken, SESSION_SECONDS, type Role } from '@/src/lib/session'

export const SECRET = 'a'.repeat(32)
const OTHER_SECRET = 'b'.repeat(32)

export function useSecret() {
  vi.stubEnv('SESSION_SECRET', SECRET)
}

export async function tokenFor(role: Role) {
  return (await createSessionToken(role))!
}

export async function tamperedToken() {
  const [payload, signature] = (await tokenFor('demo')).split('.')
  const session = JSON.parse(Buffer.from(payload, 'base64url').toString())
  const forged = Buffer.from(JSON.stringify({ ...session, role: 'admin' })).toString('base64url')
  return `${forged}.${signature}`
}

export async function expiredToken() {
  return (await createSessionToken('admin', Date.now() - SESSION_SECONDS * 1000 - 1))!
}

export async function foreignToken() {
  vi.stubEnv('SESSION_SECRET', OTHER_SECRET)
  const token = await tokenFor('admin')
  useSecret()
  return token
}

export const invalidSessions: [string, () => Promise<string | undefined>][] = [
  ['sin cookie', async () => undefined],
  ['cookie basura', async () => 'no-es-una-sesion'],
  ['rol cambiado sin volver a firmar', tamperedToken],
  ['sesion caducada', expiredToken],
  ['firma de otro secreto', foreignToken],
]
