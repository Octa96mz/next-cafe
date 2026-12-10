"use server"

import { requireRole } from "@/src/lib/auth"
import { prisma } from "@/src/lib/prisma"
import { productWriteError } from "@/src/lib/product-errors"
import { ProductSchema } from "@/src/schema"

export async function createProducts(
    data: unknown
): Promise<{ errors: { message: string }[] } | undefined> {
    if (!(await requireRole('admin'))) return { errors: [{ message: 'No autorizado' }] }

    const result = ProductSchema.safeParse(data)
    if (!result.success) {
        return {
            errors: result.error.issues.map(issue => ({ message: issue.message }))
        }
    }

    try {
        await prisma.product.create({
            data: result.data
        })
    } catch (error) {
        const known = productWriteError(error)
        if (known) return known
        throw error
    }
}
