"use server"
import { ProductIdSchema, ProductSchema } from "@/src/schema"
import { requireRole } from "@/src/lib/auth"
import { prisma } from "@/src/lib/prisma"
import { productWriteError } from "@/src/lib/product-errors"
import { revalidatePath } from "next/cache"

export async function updateProduct(
    data: unknown,
    id: number
): Promise<{ errors: { message: string }[] } | undefined> {
    if (!(await requireRole('admin'))) return { errors: [{ message: 'No autorizado' }] }

    const productId = ProductIdSchema.safeParse(id)
    if (!productId.success) {
        return {
            errors: productId.error.issues.map(issue => ({ message: issue.message }))
        }
    }

    const result = ProductSchema.safeParse(data)
    if (!result.success) {
        return {
            errors: result.error.issues.map(issue => ({ message: issue.message }))
        }
    }

    try {
        await prisma.product.update({
            where: { id: productId.data },
            data: result.data
        })
    } catch (error) {
        const known = productWriteError(error)
        if (known) return known
        throw error
    }

    revalidatePath('/admin/products')
}
