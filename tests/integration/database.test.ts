import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaClient } from '@prisma/client'

describe.skipIf(!process.env.TEST_DATABASE_URL)('base de datos de pruebas', () => {
  let client: PrismaClient

  beforeAll(() => {
    client = new PrismaClient({ datasourceUrl: process.env.TEST_DATABASE_URL })
  })

  afterAll(async () => {
    await client?.$disconnect()
  })

  it('responde a una consulta de lectura', async () => {
    const rows = await client.$queryRaw<{ ok: number }[]>`SELECT 1 AS ok`
    expect(Number(rows[0].ok)).toBe(1)
  })
})
