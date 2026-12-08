"use server"
import { prisma } from "@/src/lib/prisma";
import { OrderSchema } from "@/src/schema";

export type CreateOrderResult = { ok: true } | { ok: false; errors: { message: string }[] }

export async function createOrder(data: unknown): Promise<CreateOrderResult> {
    const result = OrderSchema.safeParse(data);
    if (!result.success) {
        return {
            ok: false,
            errors: result.error.issues.map(issue => ({ message: issue.message }))
        };
    }

    const { name, items } = result.data;

    try {
        return await prisma.$transaction(async (tx) => {
            const ids = items.map(item => item.productId);
            const products = await tx.product.findMany({
                where: { id: { in: ids } },
                select: { id: true, priceCents: true }
            });
            const prices = new Map(products.map(product => [product.id, product.priceCents]));

            if (ids.some(id => !prices.has(id))) {
                return {
                    ok: false as const,
                    errors: [{ message: 'Algún producto del pedido ya no está disponible' }]
                };
            }

            const lines = items.map(item => ({
                productId: item.productId,
                quantity: item.quantity,
                unitPriceCents: prices.get(item.productId)!
            }));
            const totalCents = lines.reduce((total, line) => total + line.unitPriceCents * line.quantity, 0);

            await tx.order.create({
                data: {
                    name,
                    totalCents,
                    orderProducts: { create: lines }
                }
            });

            return { ok: true as const };
        });
    } catch (error) {
        console.error(error instanceof Error ? error.name : 'UnknownError');
        return {
            ok: false,
            errors: [{ message: 'No se pudo registrar el pedido, inténtalo de nuevo' }]
        };
    }
}
