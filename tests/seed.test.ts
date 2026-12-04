import { describe, expect, it, vi } from 'vitest'
import type { PrismaClient } from '@prisma/client'
import { categories } from '@/prisma/data/categories'
import { orders } from '@/prisma/data/orders'
import { products } from '@/prisma/data/products'
import { seedDatabase } from '@/prisma/data/seed-database'
import { assertSeedAllowed } from '@/prisma/data/seed-guard'

const url = 'postgresql://usuario:secreta@localhost:5432/next_cafe'

describe('assertSeedAllowed', () => {
  it.each([undefined, '', '0', 'true'])('se niega con ALLOW_SEED=%s', (value) => {
    expect(() => assertSeedAllowed({ ALLOW_SEED: value, DATABASE_URL: url })).toThrow(/ALLOW_SEED=1/)
  })

  it('devuelve solo host y base', () => {
    expect(assertSeedAllowed({ ALLOW_SEED: '1', DATABASE_URL: url })).toEqual({
      host: 'localhost:5432',
      database: 'next_cafe',
    })
  })

  it.each([undefined, 'no es una url', 'postgresql://usuario:12/secreta@localhost/next_cafe'])(
    'se niega sin una URL utilizable (%#) y no muestra la clave',
    (value) => {
      expect(() => assertSeedAllowed({ ALLOW_SEED: '1', DATABASE_URL: value })).toThrow(
        /^(?!.*secreta)DATABASE_URL/,
      )
    },
  )
})

describe('datos del seed', () => {
  it('no repite nombres de producto', () => {
    const names = products.map((product) => product.name.trim().toLowerCase())
    expect(new Set(names).size).toBe(names.length)
  })

  it('usa precios enteros positivos y categorias existentes', () => {
    const slugs = categories.map((category) => category.slug)
    for (const product of products) {
      expect(Number.isInteger(product.priceCents) && product.priceCents > 0).toBe(true)
      expect(slugs).toContain(product.category)
    }
  })

  it('incluye entre 6 y 8 pedidos, pendientes y listos', () => {
    expect(orders.length).toBeGreaterThanOrEqual(6)
    expect(orders.length).toBeLessThanOrEqual(8)
    expect(new Set(orders.map((order) => order.ready))).toEqual(new Set([true, false]))
  })
})

describe('seedDatabase', () => {
  function fakeClient() {
    const calls: string[] = []
    const record = (name: string) => vi.fn(async () => void calls.push(name))
    const tx = {
      orderProducts: { deleteMany: record('orderProducts') },
      order: { deleteMany: record('order'), create: vi.fn() },
      product: {
        deleteMany: record('product'),
        createMany: vi.fn(),
        findMany: vi.fn(async () => products.map((product, i) => ({ ...product, id: i + 1 }))),
      },
      category: {
        deleteMany: record('category'),
        upsert: vi.fn(async ({ where }: { where: { slug: string } }) => ({
          id: 100 + categories.findIndex((category) => category.slug === where.slug),
        })),
      },
    }
    const client = { $transaction: vi.fn((run: (t: typeof tx) => unknown) => run(tx)) }
    return { calls, tx, client: client as unknown as PrismaClient }
  }

  it('borra en orden y enlaza las categorias por slug', async () => {
    const { calls, tx, client } = fakeClient()

    await seedDatabase(client)

    expect(calls).toEqual(['orderProducts', 'order', 'product', 'category'])
    expect(tx.category.upsert).toHaveBeenCalledTimes(categories.length)
    const created = tx.product.createMany.mock.calls[0][0].data
    expect(created[0]).toEqual({ name: products[0].name, priceCents: 5990, image: 'cafe_01', categoryId: 100 })
    expect(tx.order.create).toHaveBeenCalledTimes(orders.length)
    expect(tx.order.create.mock.calls[0][0].data.totalCents).toBe(2 * 2990 + 1990)
  })

  it('propaga el error', async () => {
    const { tx, client } = fakeClient()
    tx.order.create.mockRejectedValue(new Error('fallo'))

    await expect(seedDatabase(client)).rejects.toThrow('fallo')
  })
})
