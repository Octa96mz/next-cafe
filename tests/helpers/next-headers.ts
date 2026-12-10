import { vi } from 'vitest'

const jar = new Map<string, string>()

export const cookieStoreMock = {
  get: vi.fn((name: string) => {
    const value = jar.get(name)
    return value === undefined ? undefined : { name, value }
  }),
  set: vi.fn((name: string, value: string, options?: object) => {
    void options
    jar.set(name, value)
  }),
  delete: vi.fn((name: string) => {
    jar.delete(name)
  }),
}

export function setSessionCookie(token: string | null | undefined) {
  jar.clear()
  if (token) jar.set('session', token)
}

export function resetCookies() {
  jar.clear()
  cookieStoreMock.set.mockClear()
  cookieStoreMock.delete.mockClear()
}
