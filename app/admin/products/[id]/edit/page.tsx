import { getProductById } from "@/src/lib/admin-data"
import { notFound } from "next/navigation"
import Heading from "@/components/ui/Heading"
import EditProductForm from "@/components/products/EditProductForm"
import ProductForm from "@/components/products/ProductForm"
import GoBackButton from "@/components/ui/GoBackButton"

export const dynamic = "force-dynamic"


export default async function EditProductsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params;
  const product = await getProductById(Number(id));
  if (!product) notFound();

  return (
    <>
      <Heading>Editar Producto: {product.name}</Heading>
      <GoBackButton />
      <EditProductForm Children={<ProductForm product={product} />} />
    </>
  );
}
