import ProductTable from "@/components/products/ProductsTable";
import Heading from "@/components/ui/Heading";
import { searchProducts } from "@/src/lib/admin-data";
import ProductSearchForm from '@/components/products/ProductSearchForm';

export const dynamic = "force-dynamic"

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string }>
}) {
  const { search } = await searchParams; 
  const query = search || '';

  const products = await searchProducts(query)

  return (
      <>

            <Heading>Resultado de búsqueda</Heading>

            <div className='flex flex-col lg:flex-row lg:justify-end gap-5'>

                <ProductSearchForm />

            </div>

            {products.length ? (
                <ProductTable
                    products={products}
                />
            ) : <p className="text-center text-lg">No se encontraron productos.</p>}

        </>
    )
}