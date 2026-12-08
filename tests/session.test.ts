import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cookieStoreMock, resetCookies, setSessionCookie } from './helpers/next-headers'
import { SECRET, tamperedToken, tokenFor, useSecret } from './helpers/session'

vi.mock('next/headers', async () => {
  const { cookieStoreMock } = await import('./helpers/next-headers')
  return { cookies: async () => cookieStoreMock }
})

import { createSession, destroySession, readSession, requireRole } from '@/src/lib/auth'
import { createSessionToken, SESSION_SECONDS, verifySessionToken } from '@/src/lib/session'

describe('sesion firmada', () => {
  beforeEach(() => {
    resetCookies()
    useSecret()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllEnvs()
  })

  it.each(['admin', 'demo'] as const)('acepta una sesion %s firmada', async (role) => {
    const session = await verifySessionToken(await tokenFor(role))

    expect(session?.role).toBe(role)
  })

  it('rechaza el rol cambiado sin volver a firmar', async () => {
    expect(await verifySessionToken(await tamperedToken())).toBeNull()
  })

  it('rechaza partes de mas', async () => {
    expect(await verifySessionToken(`${await tokenFor('admin')}.x`)).toBeNull()
  })

  it('caduca a las 8 horas', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const token = await tokenFor('admin')

    vi.setSystemTime(Date.now() + SESSION_SECONDS * 1000 - 1)
    expect(await verifySessionToken(token)).not.toBeNull()

    vi.setSystemTime(Date.now() + 1)
    expect(await verifySessionToken(token)).toBeNull()
  })

  it.each([
    ['ausente', undefined],
    ['vacio', ''],
    ['de 31 bytes', 'a'.repeat(31)],
  ])('con el secreto %s no crea ni acepta sesiones', async (_, secret) => {
    const token = await tokenFor('admin')
    vi.stubEnv('SESSION_SECRET', secret)

    expect(await createSessionToken('admin')).toBeNull()
    expect(await createSession('admin')).toBe(false)
    expect(cookieStoreMock.set).not.toHaveBeenCalled()
    expect(await verifySessionToken(token)).toBeNull()
  })

  it('cuenta los bytes del secreto y no los caracteres', async () => {
    vi.stubEnv('SESSION_SECRET', 'ñ'.repeat(16))

    expect(await createSessionToken('admin')).not.toBeNull()
  })

  it('guarda la cookie con los atributos de seguridad', async () => {
    vi.stubEnv('SESSION_SECRET', SECRET)

    expect(await createSession('admin')).toBe(true)

    expect(cookieStoreMock.set).toHaveBeenCalledWith('session', expect.any(String), {
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 8 * 60 * 60,
    })
    expect((await readSession())?.role).toBe('admin')

    await destroySession()
    expect(await readSession()).toBeNull()
  })

  it('el rol demo solo supera la lectura', async () => {
    setSessionCookie(await tokenFor('demo'))

    expect(await requireRole('viewer')).not.toBeNull()
    expect(await requireRole('admin')).toBeNull()
  })
})
