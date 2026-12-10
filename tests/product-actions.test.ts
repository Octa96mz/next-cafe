import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Prisma } from '@prisma/client'
import { prismaMock, resetPrismaMock } from './helpers/prisma'
import { setSessionCookie } from './helpers/next-headers'
import { tokenFor, useSecret } from './helpers/session'

vi.mock('next/headers', async () => {
  const { cookieStoreMock } = await import('./helpers/next-headers')
  return { cookies: async () => cookieStoreMock }
})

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
  beforeEach(async () => {
    useSecret()
    setSessionCookie(await tokenFor('admin'))
    resetPrismaMock()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  const knownError = (code: string) =>
    new Prisma.PrismaClientKnownRequestError('detalle interno', { code, clientVersion: 'test' })

  it.each([
    ['P2003', 'La Categoría no es válida'],
    ['P2025', 'El producto ya no existe'],
  ])('traduce el error %s sin detalles internos', async (code, message) => {
    prismaMock.product.create.mockRejectedValue(knownError(code))
    prismaMock.product.update.mockRejectedValue(knownError(code))

    expect(await createProducts(form)).toEqual({ errors: [{ message }] })
    expect(await updateProduct(form, 3)).toEqual({ errors: [{ message }] })
  })

  it('no oculta otros errores de la base de datos', async () => {
    prismaMock.product.create.mockRejectedValue(knownError('P2002'))
    prismaMock.product.update.mockRejectedValue(new Error('sin conexion'))

    await expect(createProducts(form)).rejects.toThrow('detalle interno')
    await expect(updateProduct(form, 3)).rejects.toThrow('sin conexion')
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
