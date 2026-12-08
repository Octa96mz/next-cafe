import { readdirSync, readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '@prisma/client'
import { categories } from '../../prisma/data/categories'
import { orders } from '../../prisma/data/orders'
import { products } from '../../prisma/data/products'
import { seedDatabase } from '../../prisma/data/seed-database'
import { assertSeparateDatabase, assertTestDatabase } from '../helpers/database-guard'

const MIGRATIONS = new URL('../../prisma/migrations/', import.meta.url)
const CENTS_MIGRATION = '20261202000000_precios_centimos'

function migrationNames() {
  return readdirSync(MIGRATIONS, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
}

// Prisma solo admite una sentencia por llamada. Basta con partir por ";" porque
// estas migraciones no lo usan dentro de literales ni de funciones.
function migrationStatements(name: string) {
  return readFileSync(new URL(`${name}/migration.sql`, MIGRATIONS), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/--.*$/gm, '')
    .split(';')
    .map((statement) => statement.trim())
    .filter(Boolean)
}

describe.skipIf(!process.env.TEST_DATABASE_URL)('base de datos de pruebas', () => {
  let client: PrismaClient

  beforeAll(() => {
    assertTestDatabase(process.env.TEST_DATABASE_URL)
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

  it('la migracion convierte a centimos los precios ya guardados', async () => {
    const schema = `migracion_${Date.now()}`
    const url = new URL(process.env.TEST_DATABASE_URL!)
    url.searchParams.set('schema', schema)
    // BEGIN, COMMIT y search_path solo valen si todo va por la misma conexion.
    url.searchParams.set('connection_limit', '1')
    const isolated = new PrismaClient({ datasourceUrl: url.toString() })
    const run = async (statements: string[]) => {
      for (const statement of statements) {
        await isolated.$executeRawUnsafe(statement)
      }
    }

    try {
      await run([`CREATE SCHEMA "${schema}"`, `SET search_path TO "${schema}"`])

      const names = migrationNames()
      const target = names.indexOf(CENTS_MIGRATION)
      expect(target).toBeGreaterThan(0)
      for (const name of names.slice(0, target)) {
        await run(migrationStatements(name))
      }

      // 0.29, 0.57 y 1.15 por 100 quedan por debajo del entero: truncar perderia un centimo.
      await run([
        `INSERT INTO "Category" ("id", "name", "slug") VALUES (1, 'Cafe', 'cafe')`,
        `INSERT INTO "Product" ("id", "name", "price", "categoryId")
          VALUES (1, 'A', 59.9, 1), (2, 'B', 19.99, 1), (3, 'C', 0.29, 1), (4, 'D', 0.57, 1)`,
        `INSERT INTO "Order" ("id", "name", "total") VALUES (1, 'Prueba', 1.15)`,
        `INSERT INTO "OrderProducts" ("id", "orderId", "productId", "quantity")
          VALUES (1, 1, 3, 2), (2, 1, 4, 1)`,
      ])

      await run(migrationStatements(CENTS_MIGRATION))

      const productRows = await isolated.$queryRawUnsafe<{ priceCents: number }[]>(
        'SELECT "priceCents" FROM "Product" ORDER BY "id"',
      )
      const orderRows = await isolated.$queryRawUnsafe<{ totalCents: number }[]>(
        'SELECT "totalCents" FROM "Order" ORDER BY "id"',
      )
      const lineRows = await isolated.$queryRawUnsafe<{ unitPriceCents: number }[]>(
        'SELECT "unitPriceCents" FROM "OrderProducts" ORDER BY "id"',
      )

      expect(productRows.map((row) => row.priceCents)).toEqual([5990, 1999, 29, 57])
      expect(orderRows.map((row) => row.totalCents)).toEqual([115])
      expect(lineRows.map((row) => row.unitPriceCents)).toEqual([29, 57])
    } finally {
      try {
        // Si la migracion falla a medias, la transaccion queda abortada y no admite el borrado.
        await run(['ROLLBACK', `DROP SCHEMA IF EXISTS "${schema}" CASCADE`])
      } finally {
        await isolated.$disconnect()
      }
    }
  }, 30000)
})
