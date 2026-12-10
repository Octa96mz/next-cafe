import { getCategories } from "@/src/lib/admin-data"
import { readSession } from "@/src/lib/auth"
import { centsToInput } from "@/src/utils"
import ImageUpload from "./ImageUpload"
import { Product } from "@prisma/client"

type ProductFormProps = {
    product?: Product 
}

export default async function ProductForm({product}: ProductFormProps) {

    const categories = await getCategories()
    const session = await readSession()

    return (
        <>
            <div className="space-y-2">
                <label
                    className="text-slate-800"
                    htmlFor="name"
                >Nombre:</label>
                <input
                    id="name"
                    type="text"
                    name="name"
                    className="block w-full p-3 bg-slate-100"
                    placeholder="Nombre Producto"
                    defaultValue={product?.name}
                />
            </div>

            <div className="space-y-2">
                <label
                    className="text-slate-800"
                    htmlFor="price"
                >Precio:</label>
                <input
                    id="price"
                    name="price"
                    className="block w-full p-3 bg-slate-100"
                    placeholder="Precio Producto"
                    defaultValue={product ? centsToInput(product.priceCents) : undefined}
                />
            </div>

            <div className="space-y-2">
                <label
                    className="text-slate-800"
                    htmlFor="categoryId"
                >Categoría:</label>
                <select
                    className="block w-full p-3 bg-slate-100"
                    id="categoryId"
                    name="categoryId"
                    defaultValue={product?.categoryId}
                >
                    <option value="">-- Seleccione --</option>

                    {categories.map(category => (
                        <option
                        key={category.id}
                        value={category.id}
                        >{category.name}</option>
                    ))}
                </select>
            </div>

            {session?.role === 'admin' && <ImageUpload image={product?.image ?? undefined} />}

        </>
    )
}