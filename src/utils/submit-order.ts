import type { CreateOrderResult } from '@/actions/create-order-action'
import { OrderSchema } from '@/src/schema'
import type { OrderItem } from '@/src/types'

export async function submitOrder(
    name: unknown,
    order: OrderItem[],
    send: (data: unknown) => Promise<CreateOrderResult>
): Promise<CreateOrderResult> {
    const data = {
        name,
        items: order.map(item => ({ productId: item.id, quantity: item.quantity }))
    }
    const result = OrderSchema.safeParse(data)
    if (!result.success) {
        return {
            ok: false,
            errors: result.error.issues.map(issue => ({ message: issue.message }))
        }
    }

    try {
        return await send(data)
    } catch {
        return { ok: false, errors: [{ message: 'No se pudo enviar el pedido, inténtalo de nuevo' }] }
    }
}
