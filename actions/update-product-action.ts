"use server"
import { ProductIdSchema, ProductSchema } from "@/src/schema"
import { prisma } from "@/src/lib/prisma"
import { revalidatePath } from "next/cache"

export async function updateProduct(
    data: unknown,
    id: number
): Promise<{ errors: { message: string }[] } | undefined> {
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

    await prisma.product.update({
        where: { id: productId.data },
        data: result.data
    })

    revalidatePath('/admin/products')
}
