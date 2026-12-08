import Heading from "@/components/ui/Heading";
import AddProductForm from "@/components/products/AddProductForm";
import ProductForm from "@/components/products/ProductForm";

export const dynamic = "force-dynamic"

export default function CreateProductPage(){
    return(
        <>

        <Heading>Nuevo Producto</Heading>

        <AddProductForm Children={<ProductForm />} />

        </>
    )
}