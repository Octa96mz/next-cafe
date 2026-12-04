import type { PrismaClient } from '@prisma/client'
import { categories } from './categories'
import { orders } from './orders'
import { products } from './products'

export async function seedDatabase(client: PrismaClient) {
  await client.$transaction(async (tx) => {
    await tx.orderProducts.deleteMany()
    await tx.order.deleteMany()
    await tx.product.deleteMany()
    await tx.category.deleteMany()

    const categoryIds = new Map<string, number>()
    for (const category of categories) {
      const saved = await tx.category.upsert({
        where: { slug: category.slug },
        update: { name: category.name },
        create: category,
      })
      categoryIds.set(category.slug, saved.id)
    }

    await tx.product.createMany({
      data: products.map(({ category, ...product }) => {
        const categoryId = categoryIds.get(category)
        if (categoryId === undefined) {
          throw new Error(`Categoria desconocida: ${category}`)
        }
        return { ...product, categoryId }
      }),
    })

    const saved = await tx.product.findMany()
    const byName = new Map(saved.map((product) => [product.name, product]))

    for (const order of orders) {
      const lines = order.items.map((item) => {
        const product = byName.get(item.product)
        if (!product) {
          throw new Error(`Producto desconocido: ${item.product}`)
        }
        return { productId: product.id, quantity: item.quantity, unitPriceCents: product.priceCents }
      })

      await tx.order.create({
        data: {
          name: order.name,
          totalCents: lines.reduce((total, line) => total + line.unitPriceCents * line.quantity, 0),
          status: order.ready,
          orderReadyAt: order.ready ? new Date() : null,
          orderProducts: { create: lines },
        },
      })
    }
  })
}
