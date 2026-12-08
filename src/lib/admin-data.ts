import { redirect } from 'next/navigation'
import { requireRole } from './auth'
import { prisma } from './prisma'

// El middleware no basta: cada lectura del panel vuelve a comprobar la sesión.
async function requireViewer() {
    if (!(await requireRole('viewer'))) redirect('/login')
}

export async function getProductsPage(page: number, pageSize: number) {
    await requireViewer()
    const [products, totalProducts] = await Promise.all([
        prisma.product.findMany({
            take: pageSize,
            skip: (page - 1) * pageSize,
            include: { category: true }
        }),
        prisma.product.count()
    ])
    return { products, totalProducts }
}

export type ProductsWithCategory = Awaited<ReturnType<typeof getProductsPage>>['products']

export async function searchProducts(searchTerm: string) {
    await requireViewer()
    return prisma.product.findMany({
        where: {
            name: {
                contains: searchTerm,
                mode: 'insensitive'
            }
        },
        include: { category: true }
    })
}

export async function getProductById(id: number) {
    await requireViewer()
    return prisma.product.findUnique({ where: { id } })
}

export async function getCategories() {
    await requireViewer()
    return prisma.category.findMany()
}
