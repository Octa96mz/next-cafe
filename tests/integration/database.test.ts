import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { categories } from '../../prisma/data/categories'
import { orders } from '../../prisma/data/orders'
import { products } from '../../prisma/data/products'
import { seedDatabase } from '../../prisma/data/seed-database'
import { assertSeparateDatabase } from '../helpers/database-guard'

describe.skipIf(!process.env.TEST_DATABASE_URL)('base de datos de pruebas', () => {
  let client: PrismaClient

  beforeAll(() => {
    assertSeparateDatabase(process.env.TEST_DATABASE_URL, process.env.DATABASE_URL)
    client = new PrismaClient({ datasourceUrl: process.env.TEST_DATABASE_URL })
  })

  afterAll(async () => {
    await client?.$disconnect()
  })

  it('responde a una consulta de lectura', async () => {
    const rows = await client.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`
    expect(Number(rows[0].ok)).toBe(1)
  })

  it('el seed se puede repetir sin duplicar datos', async () => {
    const count = () =>
      Promise.all([client.category.count(), client.product.count(), client.order.count()])

    await seedDatabase(client)
    const first = await count()
    await seedDatabase(client)

    expect(await count()).toEqual(first)
    expect(first).toEqual([categories.length, products.length, orders.length])
  }, 30000)

  it('la conversion de la migracion pasa 59.9 a 5990', async () => {
    const rows = await client.$queryRaw<{ cents: number }[]>`
      SELECT ROUND(59.9::double precision * 100)::INTEGER AS cents`
    expect(rows[0].cents).toBe(5990)
  })
})
