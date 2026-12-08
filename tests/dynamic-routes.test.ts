import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

describe('rutas que consultan la base de datos', () => {
  it.each([
    'app/order/layout.tsx',
    'app/order/[category]/page.tsx',
    'app/orders/api/route.tsx',
    'app/admin/orders/api/route.ts',
    'app/admin/products/page.tsx',
    'app/admin/products/new/page.tsx',
    'app/admin/products/search/page.tsx',
    'app/admin/products/[id]/edit/page.tsx',
  ])('%s se declara dinamica', (file) => {
    const source = readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), 'utf8')

    expect(source).toMatch(/^export const dynamic = ['"]force-dynamic['"]/m)
  })
})
