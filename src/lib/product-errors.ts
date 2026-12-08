import { Prisma } from '@prisma/client'

const messages: Record<string, string> = {
    P2003: 'La Categoría no es válida',
    P2025: 'El producto ya no existe'
}

export function productWriteError(error: unknown) {
    if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return null
    const message = messages[error.code]
    return message ? { errors: [{ message }] } : null
}
