import { afterEach, describe, expect, it, vi } from 'vitest'
import { assertSeparateDatabase, assertTestDatabase } from './helpers/database-guard'
import integrationConfig from './integration/vitest.config'

const production = 'postgresql://usuario:falsa@db.example.com:5432/next_cafe'

describe('assertSeparateDatabase', () => {
  it('aborta si la base de pruebas es la misma que la de la aplicacion', () => {
    expect(() => assertSeparateDatabase('postgres://a/db', 'postgres://a/db')).toThrow(/coincide/)
  })

  it('aborta si no hay base de pruebas', () => {
    expect(() => assertSeparateDatabase(undefined, 'postgres://a/db')).toThrow()
  })

  it.each([
    ['puerto por defecto omitido', 'postgresql://a@localhost/x_test', 'postgresql://b@localhost:5432/x_test'],
    ['host en mayusculas y parametros', 'postgresql://a@localhost/x_test', 'postgres://a@LOCALHOST/x_test?schema=public'],
  ])('aborta si es la misma base escrita de otra forma: %s', (_caso, testUrl, appUrl) => {
    expect(() => assertSeparateDatabase(testUrl, appUrl)).toThrow(/coincide/)
  })

  it('aborta si DATABASE_URL no se puede analizar, sin repetir la clave', () => {
    expect(() => assertSeparateDatabase('postgres://a/test', 'postgresql://u:secreta@[mal/db')).toThrow(
      /^(?!.*secreta).*DATABASE_URL no es una URL valida/,
    )
  })

  it.each([
    ['otra base', 'postgres://a/db'],
    ['otro puerto', 'postgres://a:5433/test'],
    ['otro host', 'postgres://b/test'],
  ])('permite bases distintas: %s', (_caso, appUrl) => {
    expect(() => assertSeparateDatabase('postgres://a/test', appUrl)).not.toThrow()
  })

  it('permite base de pruebas sin DATABASE_URL', () => {
    expect(() => assertSeparateDatabase('postgres://a/test', undefined)).not.toThrow()
  })
})

describe('assertTestDatabase', () => {
  it.each([
    ['sin variable', undefined],
    ['variable vacia', ''],
    ['URL invalida', 'no es una url'],
    ['URL de produccion', production],
    ['_test en el host y no en la base', 'postgresql://u@db_test.example.com/next_cafe'],
    ['_test en los parametros', 'postgresql://u@db.example.com/next_cafe?schema=x_test'],
    ['host sustituido por parametro', 'postgresql://u@localhost/next_cafe?host=db.example.com'],
    ['host que empieza como uno local', 'postgresql://u@localhost.example.com/next_cafe'],
    ['sin nombre de base', 'postgresql://u@localhost'],
    ['otro protocolo', 'https://localhost/next_cafe_test'],
    ['base local sin _test', 'postgresql://u@localhost/next_cafe'],
    ['base local sin _test con puerto', 'postgresql://u@127.0.0.1:5432/next_cafe'],
    ['base local sin _test sin puerto', 'postgresql://u@127.0.0.1/next_cafe'],
    ['base local sin _test en IPv6', 'postgresql://u@[::1]/next_cafe'],
  ])('rechaza: %s', (_caso, url) => {
    expect(() => assertTestDatabase(url)).toThrow()
  })

  it.each([
    'postgresql://u@localhost:5432/next_cafe_test',
    'postgresql://u@127.0.0.1/next_cafe_test',
    'postgresql://u@[::1]/next_cafe_test',
    'postgres://u@db.example.com/next_cafe_test',
  ])('acepta %s', (url) => {
    expect(() => assertTestDatabase(url)).not.toThrow()
  })

  it('no repite la clave en el mensaje de error', () => {
    expect(() => assertTestDatabase('postgresql://u:secreta@[mal/next_cafe')).toThrow(
      /^(?!.*secreta)/,
    )
  })
})

describe('preparacion de los tests de integracion', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
  })

  it('la configuracion de integracion carga el guard antes de los tests', () => {
    expect(integrationConfig.test?.setupFiles).toContain('tests/integration/setup.ts')
  })

  it('aborta con una URL de produccion', async () => {
    vi.stubEnv('TEST_DATABASE_URL', production)
    vi.stubEnv('DATABASE_URL', undefined)

    await expect(import('./integration/setup')).rejects.toThrow(/_test/)
  })

  it('aborta sin TEST_DATABASE_URL', async () => {
    vi.stubEnv('TEST_DATABASE_URL', undefined)

    await expect(import('./integration/setup')).rejects.toThrow(/no esta definida/)
  })
})
