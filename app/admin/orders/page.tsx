"use client"
import useSWR from "swr"
import OrderCard from '@/components/order/OrderCard'
import Heading from '@/components/ui/Heading'
import { OrderWithProducts } from '@/src/types'



export default  function OrdersPage() {
  const url ='/admin/orders/api'
  const fetcher = () => fetch(url).then(res => {
    if (!res.ok) throw new Error('No se pudieron cargar las ordenes')
    return res.json()
  })
  const {data, error, isLoading} = useSWR<OrderWithProducts[]>(url, fetcher, {
    refreshInterval: 10000,
    revalidateOnFocus: false

  })
  if(isLoading) return <p>Cargando...</p>
  if(error) return <p className='text-center'>No se pudieron cargar las ordenes. Vuelve a <a href='/login' className='underline'>iniciar sesión</a>.</p>
  if(data)return (
    <>
    <Heading>Administrar Ordenes</Heading>

    

    {data.length ? (
      <div className='grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-5 mt-5'>
        {data.map(order => (

          <OrderCard 
            key={order.id}
            order={order}
          />

        ))}

      </div>
    )
 : <p className='text-center'> No hay ordenes pendientes</p> }
  </>
  )
}
