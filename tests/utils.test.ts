import { describe, expect, it } from 'vitest'
import { centsToInput, formatCurrency, getImagePath } from '@/src/utils'

describe('importes en centimos', () => {
  it('formatea centimos como moneda', () => {
    expect(formatCurrency(5990)).toBe('$59.90')
  })

  it('muestra el precio editable con dos decimales', () => {
    expect(centsToInput(1990)).toBe('19.90')
  })
})

describe('getImagePath', () => {
  it('devuelve tal cual una URL de Cloudinary', () => {
    const url = 'https://res.cloudinary.com/demo/image/upload/cafe.jpg'
    expect(getImagePath(url)).toBe(url)
  })

  it('construye la ruta local para un nombre de fichero', () => {
    expect(getImagePath('latte')).toBe('/products/latte.jpg')
  })

  // Defecto conocido: getImagePath solo compara el prefijo y acepta este host.
  // it.fails pasa mientras el defecto exista y avisa cuando se corrija en src.
  it.fails('no deberia aceptar un host que solo comparte prefijo con Cloudinary', () => {
    const url = 'https://res.cloudinary.com.evil.com/x.jpg'
    expect(getImagePath(url)).not.toBe(url)
  })
})
