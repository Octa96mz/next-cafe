import { describe, expect, it, vi } from 'vitest'
import { submitOrder } from '@/src/utils/submit-order'

const order = [{ id: 1, name: 'Latte', priceCents: 400, quantity: 2, subtotal: 800 }]

describe('submitOrder', () => {
  it('envia solo nombre, producto y cantidad', async () => {
    const send = vi.fn().mockResolvedValue({ ok: true })

    await expect(submitOrder('Ana', order, send)).resolves.toEqual({ ok: true })
    expect(send).toHaveBeenCalledWith({ name: 'Ana', items: [{ productId: 1, quantity: 2 }] })
  })

  it('no envia un pedido invalido', async () => {
    const send = vi.fn()

    const result = await submitOrder('A', order, send)

    expect(result.ok).toBe(false)
    expect(send).not.toHaveBeenCalled()
  })

  it('conserva el fallo del servidor', async () => {
    const failure = { ok: false, errors: [{ message: 'no' }] } as const
    const send = vi.fn().mockResolvedValue(failure)

    await expect(submitOrder('Ana', order, send)).resolves.toEqual(failure)
  })

  it('un envio que lanza no cuenta como hecho', async () => {
    const send = vi.fn().mockRejectedValue(new Error('red'))

    const result = await submitOrder('Ana', order, send)

    expect(result.ok).toBe(false)
  })
})
