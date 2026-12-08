type SeedEnv = Record<string, string | undefined>

export function assertSeedAllowed(env: SeedEnv) {
  if (env.ALLOW_SEED !== '1') {
    throw new Error('El seed borra todas las tablas. Para ejecutarlo define ALLOW_SEED=1')
  }
  if (!env.DATABASE_URL) {
    throw new Error('DATABASE_URL no esta definida')
  }

  let url: URL
  try {
    url = new URL(env.DATABASE_URL)
  } catch {
    // El error original incluye la URL completa, con la clave.
    throw new Error('DATABASE_URL no es una URL valida')
  }

  const host = url.searchParams.get('host') ?? url.host
  const database = url.pathname.slice(1)
  // Una clave sin codificar puede acabar en la ruta: no se muestra nada que no parezca un nombre.
  if (!host || !/^[\w-]+$/.test(database)) {
    throw new Error('DATABASE_URL no indica host y base de datos')
  }

  return { host, database }
}
