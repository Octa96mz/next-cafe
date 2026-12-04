const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]']

export function assertTestDatabase(testUrl: string | undefined) {
  if (!testUrl) {
    throw new Error('TEST_DATABASE_URL no esta definida')
  }

  let url: URL
  try {
    url = new URL(testUrl)
  } catch {
    // El error original incluye la URL completa, con la clave.
    throw new Error('TEST_DATABASE_URL no es una URL valida')
  }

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

  if (!LOCAL_HOSTS.includes(url.hostname.toLowerCase()) && !database.endsWith('_test')) {
    throw new Error('TEST_DATABASE_URL no apunta a un host local ni a una base terminada en _test')
  }
}

export function assertSeparateDatabase(testUrl: string | undefined, appUrl: string | undefined) {
  if (!testUrl) {
    throw new Error('TEST_DATABASE_URL no esta definida')
  }
  if (appUrl !== undefined && testUrl === appUrl) {
    throw new Error('TEST_DATABASE_URL coincide con DATABASE_URL: se aborta antes de conectar')
  }
}
