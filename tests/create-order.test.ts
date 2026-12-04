import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prismaMock, resetPrismaMock, transactionMock } from './helpers/prisma'

vi.mock('@/src/lib/prisma', async () => {
  const { prismaMock, transactionMock } = await import('./helpers/prisma')
  return { prisma: { ...prismaMock, $transaction: transactionMock } }
})

import { createOrder } from '@/actions/create-order-action'

const valid = { name: 'Ana', items: [{ productId: 1, quantity: 2 }] }

describe('createOrder', () => {
  let consoleError: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    resetPrismaMock()
    transactionMock.mockImplementation((run: (tx: typeof prismaMock) => unknown) => run(prismaMock))
    prismaMock.product.findMany.mockResolvedValue([
      { id: 1, priceCents: 5990 },
      { id: 2, priceCents: 1990 },
    ])
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleError.mockRestore()
  })

  it('calcula precios y total en el servidor e ignora los del cliente', async () => {
    const result = await createOrder({
      name: '  Ana  ',
      total: 1,
      totalCents: 1,
      items: [
        { productId: 1, quantity: 2, price: 1, unitPriceCents: 1, subtotal: 1 },
        { productId: 2, quantity: 3 },
      ],
    })

    expect(result).toEqual({ ok: true })
    expect(transactionMock).toHaveBeenCalledTimes(1)
    expect(prismaMock.order.create).toHaveBeenCalledWith({
      data: {
        name: 'Ana',
        totalCents: 17950,
        orderProducts: {
          create: [
            { productId: 1, quantity: 2, unitPriceCents: 5990 },
            { productId: 2, quantity: 3, unitPriceCents: 1990 },
          ],
        },
      },
    })
  })

  it.each([
    ['cantidad 0', { ...valid, items: [{ productId: 1, quantity: 0 }] }],
    ['cantidad negativa', { ...valid, items: [{ productId: 1, quantity: -1 }] }],
    ['cantidad fraccionaria', { ...valid, items: [{ productId: 1, quantity: 1.5 }] }],
    ['cantidad 11', { ...valid, items: [{ productId: 1, quantity: 11 }] }],
    ['cantidad como texto', { ...valid, items: [{ productId: 1, quantity: '2' }] }],
    ['id 0', { ...valid, items: [{ productId: 0, quantity: 1 }] }],
    ['id fraccionario', { ...valid, items: [{ productId: 1.5, quantity: 1 }] }],
    ['lista vacia', { ...valid, items: [] }],
    [
      '21 productos',
      { ...valid, items: Array.from({ length: 21 }, (_, i) => ({ productId: i + 1, quantity: 1 })) },
    ],
    ['ids repetidos', { ...valid, items: [valid.items[0], valid.items[0]] }],
    ['nombre de 1 caracter', { ...valid, name: 'A' }],
    ['nombre de espacios', { ...valid, name: '    ' }],
    ['nombre de 101 caracteres', { ...valid, name: 'a'.repeat(101) }],
    ['sin datos', null],
  ])('rechaza %s sin tocar la base', async (_caso, data) => {
    const result = await createOrder(data)

    expect(result.ok).toBe(false)
    expect(transactionMock).not.toHaveBeenCalled()
    expect(prismaMock.order.create).not.toHaveBeenCalled()
  })

  it('devuelve error si algun producto no existe', async () => {
    const result = await createOrder({ name: 'Ana', items: [{ productId: 99, quantity: 1 }] })

    expect(result.ok).toBe(false)
    expect(prismaMock.order.create).not.toHaveBeenCalled()
  })

  it('devuelve error y no registra datos del cliente si la base falla', async () => {
    prismaMock.order.create.mockRejectedValue(new Error('fallo con Ana'))

    const result = await createOrder(valid)

    expect(result.ok).toBe(false)
    expect(JSON.stringify(consoleError.mock.calls)).not.toContain('Ana')
  })
})
