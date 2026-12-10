import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { prismaMock, resetPrismaMock } from './helpers/prisma'
import { revalidatePathMock } from './helpers/next-cache'
import { resetCookies, setSessionCookie } from './helpers/next-headers'
import { invalidSessions, tokenFor, useSecret } from './helpers/session'

vi.mock('@/src/lib/prisma', async () => {
  const { prismaMock } = await import('./helpers/prisma')
  return { prisma: prismaMock }
})

vi.mock('next/cache', async () => {
  const { revalidatePathMock } = await import('./helpers/next-cache')
  return { revalidatePath: revalidatePathMock }
})

vi.mock('next/headers', async () => {
  const { cookieStoreMock } = await import('./helpers/next-headers')
  return { cookies: async () => cookieStoreMock }
})

vi.mock('next/navigation', () => ({
  redirect: (url: string) => {
    throw new Error(`redirect ${url}`)
  },
}))

import { completeOrder } from '@/actions/complete-order-action'
import { createProducts } from '@/actions/create-product-action'
import { updateProduct } from '@/actions/update-product-action'
import { GET } from '@/app/admin/orders/api/route'
import { config, middleware } from '@/middleware'
import { getCategories, getProductById, getProductsPage, searchProducts } from '@/src/lib/admin-data'

const form = { name: 'Latte', price: '19,90', categoryId: '1', image: 'latte' }

function orderForm() {
  const formData = new FormData()
  formData.set('orderId', '7')
  return formData
}

function prismaCalls() {
  return Object.values(prismaMock)
    .flatMap(model => Object.values(model))
    .reduce((total, method) => total + method.mock.calls.length, 0)
}

const reads: [string, () => Promise<unknown>][] = [
  ['listado de productos', () => getProductsPage(1, 10)],
  ['busqueda', () => searchProducts('latte')],
  ['edicion', () => getProductById(1)],
  ['categorias', () => getCategories()],
]

async function expectWritesRejected() {
  await completeOrder(orderForm())
  const created = await createProducts(form)
  const updated = await updateProduct(form, 3)

  expect(created).toEqual({ errors: [{ message: 'No autorizado' }] })
  expect(updated).toEqual({ errors: [{ message: 'No autorizado' }] })
  expect(prismaCalls()).toBe(0)
  expect(revalidatePathMock).not.toHaveBeenCalled()
}

function request(path: string, token?: string) {
  return new NextRequest(`http://localhost${path}`, {
    headers: token ? { cookie: `session=${token}` } : {},
  })
}

beforeEach(() => {
  resetPrismaMock()
  revalidatePathMock.mockReset()
  resetCookies()
  useSecret()
})

afterEach(() => {
  vi.unstubAllEnvs()
})

describe.each(invalidSessions)('%s', (_, token) => {
  beforeEach(async () => {
    setSessionCookie(await token())
  })

  it('no permite escribir', async () => {
    await expectWritesRejected()
  })

  it('la API de pedidos responde 401', async () => {
    const response = await GET()

    expect(response.status).toBe(401)
    expect(prismaCalls()).toBe(0)
  })

  it.each(reads)('no permite leer: %s', async (_, read) => {
    await expect(read()).rejects.toThrow('redirect /login')
    expect(prismaCalls()).toBe(0)
  })

  it('el middleware redirige al login y responde 401 en la API', async () => {
    const value = await token()

    const page = await middleware(request('/admin/products', value))
    const api = await middleware(request('/admin/orders/api', value))

    expect(page.headers.get('location')).toBe('http://localhost/login')
    expect(api.status).toBe(401)
  })
})

describe('sesion demo', () => {
  beforeEach(async () => {
    setSessionCookie(await tokenFor('demo'))
  })

  it('no permite escribir', async () => {
    await expectWritesRejected()
  })

  it('permite consultar los pedidos y el panel', async () => {
    prismaMock.order.findMany.mockResolvedValue([])
    prismaMock.category.findMany.mockResolvedValue([])

    expect((await GET()).status).toBe(200)
    await expect(getCategories()).resolves.toEqual([])
  })
})

describe('sesion admin', () => {
  beforeEach(async () => {
    setSessionCookie(await tokenFor('admin'))
  })

  it('permite escribir', async () => {
    await completeOrder(orderForm())
    await createProducts(form)
    await updateProduct(form, 3)

    expect(prismaMock.order.update).toHaveBeenCalledTimes(1)
    expect(prismaMock.product.create).toHaveBeenCalledTimes(1)
    expect(prismaMock.product.update).toHaveBeenCalledTimes(1)
  })

  it('permite leer', async () => {
    prismaMock.order.findMany.mockResolvedValue([])

    for (const [, read] of reads) await read()

    expect((await GET()).status).toBe(200)
    expect(prismaMock.product.findMany).toHaveBeenCalledTimes(2)
  })

  it('el middleware deja pasar', async () => {
    const response = await middleware(request('/admin/orders', await tokenFor('admin')))

    expect(response.headers.get('x-middleware-next')).toBe('1')
  })
})

describe('cobertura del panel', () => {
  it('el middleware cubre todo el panel', () => {
    expect(config.matcher).toBe('/admin/:path*')
  })

  it.each([
    'app/admin/layout.tsx',
    'app/admin/orders/page.tsx',
    'app/admin/products/page.tsx',
    'app/admin/products/new/page.tsx',
    'app/admin/products/search/page.tsx',
    'app/admin/products/[id]/edit/page.tsx',
    'components/products/ProductForm.tsx',
  ])('%s no consulta prisma sin pasar por la comprobacion de sesion', (file) => {
    const source = readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), 'utf8')

    expect(source).not.toContain('@/src/lib/prisma')
  })
})
