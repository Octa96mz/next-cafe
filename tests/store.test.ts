import { beforeEach, describe, expect, it } from 'vitest'
import type { Product } from '@prisma/client'
import { useStore } from '@/src/store'

const latte = { id: 1, name: 'Latte', priceCents: 4 } as unknown as Product
const mocha = { id: 2, name: 'Mocha', priceCents: 5 } as unknown as Product

describe('store del pedido', () => {
  beforeEach(() => {
    useStore.setState({ order: [] })
  })

  it('anade un producto con cantidad 1 y subtotal', () => {
    useStore.getState().addToCart(latte)

    expect(useStore.getState().order).toEqual([
      expect.objectContaining({ id: 1, quantity: 1, subtotal: 4 }),
    ])
  })

  it('anadir el mismo producto incrementa la cantidad', () => {
    useStore.getState().addToCart(latte)
    useStore.getState().addToCart(latte)

    const { order } = useStore.getState()
    expect(order).toHaveLength(1)
    expect(order[0]).toMatchObject({ quantity: 2, subtotal: 8 })
  })

  it('sube la cantidad y recalcula el subtotal', () => {
    useStore.getState().addToCart(latte)
    useStore.getState().addToCart(mocha)
    useStore.getState().increaseQuantity(2)

    const { order } = useStore.getState()
    expect(order[0]).toMatchObject({ id: 1, quantity: 1, subtotal: 4 })
    expect(order[1]).toMatchObject({ id: 2, quantity: 2, subtotal: 10 })
  })

  it('baja la cantidad y recalcula el subtotal', () => {
    useStore.getState().addToCart(latte)
    useStore.getState().increaseQuantity(1)
    useStore.getState().decreaseQuantity(1)

    expect(useStore.getState().order[0]).toMatchObject({
      quantity: 1,
      subtotal: 4,
    })
  })

  it('quita solo el producto indicado', () => {
    useStore.getState().addToCart(latte)
    useStore.getState().addToCart(mocha)
    useStore.getState().removeItem(1)

    const { order } = useStore.getState()
    expect(order).toHaveLength(1)
    expect(order[0].id).toBe(2)
  })
})
