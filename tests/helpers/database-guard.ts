function parseDatabaseUrl(variable: string, value: string) {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    // El error original incluye la URL completa, con la clave.
    throw new Error(`${variable} no es una URL valida`)
  }
  return url
}

function databaseTarget(url: URL) {
  return [url.hostname.toLowerCase(), url.port || '5432', url.pathname.slice(1)].join(' ')
}

export function assertTestDatabase(testUrl: string | undefined) {
  if (!testUrl) {
    throw new Error('TEST_DATABASE_URL no esta definida')
  }

  const url = parseDatabaseUrl('TEST_DATABASE_URL', testUrl)

  if (url.protocol !== 'postgresql:' && url.protocol !== 'postgres:') {
    throw new Error('TEST_DATABASE_URL no es una URL de PostgreSQL')
  }
  // El parametro host sustituye al host de la URL al conectar.
  if (url.searchParams.has('host')) {
    throw new Error('TEST_DATABASE_URL no admite el parametro host')
  }

  const database = url.pathname.slice(1)
  if (!url.hostname || !/^[\w-]+$/.test(database)) {
    throw new Error('TEST_DATABASE_URL no indica host y base de datos')
  }

  // Un host local no basta: puede ser la base de desarrollo o un tunel a la desplegada.
  if (!database.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL no apunta a una base terminada en _test')
  }
}

export function assertSeparateDatabase(testUrl: string | undefined, appUrl: string | undefined) {
  if (!testUrl) {
    throw new Error('TEST_DATABASE_URL no esta definida')
  }
  if (!appUrl) {
    return
  }

  const test = databaseTarget(parseDatabaseUrl('TEST_DATABASE_URL', testUrl))
  const app = databaseTarget(parseDatabaseUrl('DATABASE_URL', appUrl))
  if (test === app) {
    throw new Error('TEST_DATABASE_URL coincide con DATABASE_URL: se aborta antes de conectar')
  }
}
