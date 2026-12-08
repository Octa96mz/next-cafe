import { assertSeparateDatabase, assertTestDatabase } from '../helpers/database-guard'

assertTestDatabase(process.env.TEST_DATABASE_URL)
assertSeparateDatabase(process.env.TEST_DATABASE_URL, process.env.DATABASE_URL)
