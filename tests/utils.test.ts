import { describe, expect, it } from 'vitest'
import { getImagePath } from '@/src/utils'

describe('getImagePath', () => {
  it('devuelve tal cual una URL de Cloudinary', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/cafe.jpg'
    expect(getImagePath(url)).toBe(url)
  })

  it('construye la ruta local para un nombre de fichero', () => {
    expect(getImagePath('latte')).toBe('/products/latte.jpg')
  })

  // Comportamiento actual: solo comprueba el prefijo, así que un dominio
  // que empieza igual que el de Cloudinary también se acepta.
  it('acepta hoy un host que solo comparte prefijo con Cloudinary', () => {
    const url = 'https://res.cloudinary.com.evil.com/x.jpg'
    expect(getImagePath(url)).toBe(url)
  })
})
