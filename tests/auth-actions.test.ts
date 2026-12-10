import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cookieStoreMock, resetCookies, setSessionCookie } from './helpers/next-headers'
import { tokenFor, useSecret } from './helpers/session'

const { loginDelayMock } = vi.hoisted(() => ({ loginDelayMock: vi.fn() }))

vi.mock('@/src/lib/login-delay', () => ({ loginDelay: loginDelayMock }))

vi.mock('next/headers', async () => {
  const { cookieStoreMock } = await import('./helpers/next-headers')
  return { cookies: async () => cookieStoreMock }
})

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`)
  },
}))

import { loginAdmin, loginDemo, logout } from '@/actions/auth-actions'
import { readSession } from '@/src/lib/auth'

const PASSWORD = 'clave-de-prueba'

function passwordForm(password?: string) {
  const formData = new FormData()
  if (password !== undefined) formData.set('password', password)
  return formData
}

describe('acceso', () => {
  beforeEach(() => {
    resetCookies()
    loginDelayMock.mockReset()
    useSecret()
    vi.stubEnv('ADMIN_PASSWORD', PASSWORD)
    vi.stubEnv('DEMO_LOGIN_ENABLED', 'true')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('crea una sesion admin con la contraseña correcta', async () => {
    await expect(loginAdmin(passwordForm(PASSWORD))).rejects.toThrow('redirect /admin/orders')

    expect((await readSession())?.role).toBe('admin')
    expect(loginDelayMock).toHaveBeenCalledTimes(1)
  })

  it.each(['otra', '', `${PASSWORD} `, undefined])('rechaza la contraseña %j', async (password) => {
    await expect(loginAdmin(passwordForm(password))).rejects.toThrow('redirect /login?error=1')

    expect(cookieStoreMock.set).not.toHaveBeenCalled()
    expect(loginDelayMock).toHaveBeenCalledTimes(1)
  })

  it.each([undefined, ''])('queda desactivado con ADMIN_PASSWORD %j', async (configured) => {
    vi.stubEnv('ADMIN_PASSWORD', configured)

    for (const attempt of ['', 'undefined', PASSWORD]) {
      await expect(loginAdmin(passwordForm(attempt))).rejects.toThrow('redirect /login?error=1')
    }
    expect(cookieStoreMock.set).not.toHaveBeenCalled()
  })

  it('no crea sesion sin SESSION_SECRET', async () => {
    vi.stubEnv('SESSION_SECRET', undefined)

    await expect(loginAdmin(passwordForm(PASSWORD))).rejects.toThrow('redirect /login?error=1')
    await expect(loginDemo()).rejects.toThrow('redirect /login?error=1')
    expect(cookieStoreMock.set).not.toHaveBeenCalled()
  })

  it('crea una sesion demo', async () => {
    await expect(loginDemo()).rejects.toThrow('redirect /admin/orders')

    expect((await readSession())?.role).toBe('demo')
  })

  it.each([undefined, '', 'false', '1'])('no ofrece la demo con DEMO_LOGIN_ENABLED %j', async (enabled) => {
    vi.stubEnv('DEMO_LOGIN_ENABLED', enabled)

    await expect(loginDemo()).rejects.toThrow('redirect /login?error=1')
    expect(cookieStoreMock.set).not.toHaveBeenCalled()
  })

  it('cierra la sesion', async () => {
    setSessionCookie(await tokenFor('admin'))

    await expect(logout()).rejects.toThrow('redirect /login')

    expect(await readSession()).toBeNull()
  })
})
