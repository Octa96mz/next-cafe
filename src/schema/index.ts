import { z } from 'zod';

const MAX_DATABASE_INT = 2147483647

const databaseIdWith = (message: string) => z.number()
    .int(message)
    .positive(message)
    .max(MAX_DATABASE_INT, message)

const databaseId = databaseIdWith('Producto no válido')

export const ProductIdSchema = databaseId

export const OrderSchema = z.object({
    name: z.string({ message: 'Tu Nombre es Obligatorio' })
        .trim()
        .min(2, 'Tu Nombre es Obligatorio')
        .max(100, 'El nombre es demasiado largo'),
    items: z.array(z.object({
        productId: databaseId,
        quantity: z.number()
            .int('La cantidad debe ser un número entero')
            .min(1, 'La cantidad mínima es 1')
            .max(10, 'La cantidad máxima por producto es 10')
    }))
        .min(1, 'El pedido está vacío')
        .max(20, 'El pedido admite como máximo 20 productos distintos')
        .refine(
            items => new Set(items.map(item => item.productId)).size === items.length,
            { message: 'Hay productos repetidos en el pedido' }
        )
})


export const OrderIdSchema = z.object({
    orderId: z.string()
        .transform((value) => parseInt(value))
        .refine(value => value > 0, { message: 'hay errores' })
})



export const SearchSchema = z.object({
    search: z.string()
        .trim()
        .min(1, 'La busqueda no puede estar vacia')
})

export const ProductSchema = z.object({
  name: z.string()
    .trim()
    .min(1, { message: "El Nombre del Producto no puede ir vacio" }),

  price: z.string({
    message: "El Precio es obligatorio y debe ser un número válido",
  })
    .trim()
    .regex(/^\d{1,5}([.,]\d{1,2})?$/, { message: "Precio no válido" })
    .transform((value) => {
      const [units, decimals = ""] = value.split(/[.,]/)
      return Number(units) * 100 + Number(decimals.padEnd(2, "0"))
    })
    .refine((cents) => cents > 0, { message: "Precio no válido" }),

  categoryId: z.coerce.number({
    message: "La Categoría es Obligatoria y debe ser un número válido",
  }).min(1, { message: "La Categoría es Obligatoria" })
    .pipe(databaseIdWith("La Categoría no es válida")),
  image: z.string({ message: "La Imagen es Obligatoria" }).min(1, { message: "La Imagen es Obligatoria" })
}).transform(({ price, ...product }) => ({ ...product, priceCents: price }))