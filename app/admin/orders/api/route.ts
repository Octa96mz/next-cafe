import { requireRole } from '@/src/lib/auth'
import { prisma } from '@/src/lib/prisma'

export const dynamic = "force-dynamic"

export async function GET() {
    if (!(await requireRole('viewer'))) {
        return Response.json({ error: 'No autorizado' }, { status: 401 })
    }

    const orders = await prisma.order.findMany({
        where :{
          status: false
        },
        include: {
          orderProducts: {
            include: {
              product : true
            }
          }
        }
      })

    return Response.json(orders)
}
