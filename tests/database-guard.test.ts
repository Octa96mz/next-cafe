import { describe, expect, it } from 'vitest'
import { assertSeparateDatabase } from './helpers/database-guard'

describe('assertSeparateDatabase', () => {
  it('aborta si la base de pruebas es la misma que la de la aplicacion', () => {
    expect(() => assertSeparateDatabase('postgres://a/db', 'postgres://a/db')).toThrow(/coincide/)
  })

  it('aborta si no hay base de pruebas', () => {
    expect(() => assertSeparateDatabase(undefined, 'postgres://a/db')).toThrow()
  })

  it('permite bases distintas', () => {
    expect(() => assertSeparateDatabase('postgres://a/test', 'postgres://a/db')).not.toThrow()
  })

  it('permite base de pruebas sin DATABASE_URL', () => {
    expect(() => assertSeparateDatabase('postgres://a/test', undefined)).not.toThrow()
  })
})
