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

  it.each(['1.5', '1e400', '2147483648'])('rechaza la categoria "%s"', (categoryId) => {
    expect(ProductSchema.safeParse({ ...validProduct, categoryId }).success).toBe(false)
  })

  it('acepta el mayor id de categoria que admite la base', () => {
    expect(ProductSchema.parse({ ...validProduct, categoryId: '2147483647' }).categoryId).toBe(2147483647)
  })

  it.each(['0', '0,00', '-5', '1.999', 'abc', '1e3', '', '123456'])('rechaza el precio "%s"', (price) => {
    expect(ProductSchema.safeParse({ ...validProduct, price }).success).toBe(false)
  })

  it.each([
    ['19,90', 1990],
    ['3.5', 350],
    ['0.29', 29],
    ['99999.99', 9999999],
    ['12', 1200],
  ])('convierte "%s" a %i centimos', (price, cents) => {
    expect(ProductSchema.parse({ ...validProduct, price }).priceCents).toBe(cents)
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
