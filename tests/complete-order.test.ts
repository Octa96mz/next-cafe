import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { prismaMock, resetPrismaMock } from './helpers/prisma'
import { revalidatePathMock } from './helpers/next-cache'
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

import { completeOrder } from '@/actions/complete-order-action'

function formWith(orderId: string) {
  const formData = new FormData()
  formData.set('orderId', orderId)
  return formData
}

describe('completeOrder', () => {
  let consoleError: ReturnType<typeof vi.spyOn>

  beforeEach(async () => {
    useSecret()
    setSessionCookie(await tokenFor('admin'))
    resetPrismaMock()
    revalidatePathMock.mockReset()
    consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    consoleError.mockRestore()
    vi.unstubAllEnvs()
  })

  it('actualiza el pedido y revalida con un id valido', async () => {
    prismaMock.order.update.mockResolvedValue({})

    await completeOrder(formWith('7'))

    expect(prismaMock.order.update).toHaveBeenCalledTimes(1)
    const args = prismaMock.order.update.mock.calls[0][0]
    expect(args.where).toEqual({ id: 7 })
    expect(args.data.status).toBe(true)
    expect(args.data.orderReadyAt).toBeInstanceOf(Date)
    expect(revalidatePathMock).toHaveBeenCalledWith('/admin/orders')
  })

  it.each(['abc', '0', '-1'])('no llama a prisma con el id %s', async (id) => {
    await completeOrder(formWith(id))

    expect(prismaMock.order.update).not.toHaveBeenCalled()
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })

  it('no llama a prisma sin orderId', async () => {
    await completeOrder(new FormData())

    expect(prismaMock.order.update).not.toHaveBeenCalled()
  })

  it('no revalida si prisma falla', async () => {
    prismaMock.order.update.mockRejectedValue(new Error('fallo'))

    await completeOrder(formWith('3'))

    expect(prismaMock.order.update).toHaveBeenCalledTimes(1)
    expect(revalidatePathMock).not.toHaveBeenCalled()
  })
})
