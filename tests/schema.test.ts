import { describe, expect, it } from 'vitest'
import { OrderIdSchema, ProductSchema } from '@/src/schema'

const validProduct = {
  name: 'Latte',
  price: '3.5',
  categoryId: '1',
  image: 'latte',
}

describe('ProductSchema', () => {
  it('acepta un producto valido', () => {
    expect(ProductSchema.safeParse(validProduct).success).toBe(true)
  })

  it('rechaza un nombre vacio', () => {
    const result = ProductSchema.safeParse({ ...validProduct, name: '   ' })
    expect(result.success).toBe(false)
  })

  it('rechaza una categoria vacia', () => {
    const result = ProductSchema.safeParse({ ...validProduct, categoryId: '' })
    expect(result.success).toBe(false)
  })
})

describe('OrderIdSchema', () => {
  it('convierte un id positivo a numero', () => {
    const result = OrderIdSchema.safeParse({ orderId: '12' })
    expect(result.success).toBe(true)
    if (result.success) expect(result.data.orderId).toBe(12)
  })

  it.each(['0', '-1', 'abc'])('rechaza %s', (orderId) => {
    expect(OrderIdSchema.safeParse({ orderId }).success).toBe(false)
  })
})
