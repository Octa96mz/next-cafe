"use server"
import {revalidatePath} from 'next/cache';
import { requireRole } from '@/src/lib/auth';
import { prisma } from '@/src/lib/prisma';
import { OrderIdSchema } from '@/src/schema';


export async function completeOrder(formData: FormData) {
    if (!(await requireRole('admin'))) return

    const data ={
        orderId : formData.get('orderId')
    }

    const result = OrderIdSchema.safeParse(data)

    if(result.success){

         try{
        await prisma.order.update({
            where: {
                id: result.data.orderId

            },
            data: {
                status: true,
                orderReadyAt: new Date(Date.now())
            }
        })

        revalidatePath('/admin/orders')

    }catch(error){
        console.error('Error completing order:', error)
    }

    }

    }
