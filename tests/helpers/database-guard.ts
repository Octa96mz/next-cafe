export function assertSeparateDatabase(testUrl: string | undefined, appUrl: string | undefined) {
  if (!testUrl) {
    throw new Error('TEST_DATABASE_URL no esta definida')
  }
  if (appUrl !== undefined && testUrl === appUrl) {
    throw new Error('TEST_DATABASE_URL coincide con DATABASE_URL: se aborta antes de conectar')
  }
}
