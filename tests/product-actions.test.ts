import { beforeEach, describe, expect, it, vi } from 'vitest'
import { prismaMock, resetPrismaMock } from './helpers/prisma'

vi.mock('@/src/lib/prisma', async () => {
  const { prismaMock } = await import('./helpers/prisma')
  return { prisma: prismaMock }
})

vi.mock('next/cache', async () => {
  const { revalidatePathMock } = await import('./helpers/next-cache')
  return { revalidatePath: revalidatePathMock }
})

import { createProducts } from '@/actions/create-product-action'
import { updateProduct } from '@/actions/update-product-action'
import { readProductForm } from '@/src/utils/product-form'

const form = { name: 'Latte', price: '19,90', categoryId: '1', image: 'latte' }
const stored = { name: 'Latte', priceCents: 1990, categoryId: 1, image: 'latte' }

describe('acciones de producto', () => {
  beforeEach(() => {
    resetPrismaMock()
  })

  it('crea el producto con el precio en centimos', async () => {
    await createProducts(form)

    expect(prismaMock.product.create).toHaveBeenCalledWith({ data: stored })
  })

  it('actualiza el producto con el precio en centimos', async () => {
    await updateProduct(form, 3)

    expect(prismaMock.product.update).toHaveBeenCalledWith({ where: { id: 3 }, data: stored })
  })

  it.each([0, -1, 1.5, Number.NaN, 2147483648])('no actualiza con el id %s', async (id) => {
    const result = await updateProduct(form, id)

    expect(result?.errors.length).toBeGreaterThan(0)
    expect(prismaMock.product.update).not.toHaveBeenCalled()
  })

  it('lee la imagen del campo que envia el formulario', () => {
    const formData = new FormData()
    for (const [key, value] of Object.entries(form)) formData.set(key, value)

    expect(readProductForm(formData)).toEqual(form)
  })
})
