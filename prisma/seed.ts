import { PrismaClient } from "@prisma/client";
import { seedDatabase } from "./data/seed-database";
import { assertSeedAllowed } from "./data/seed-guard";

async function main() {
  const target = assertSeedAllowed(process.env);
  console.log(`Se van a borrar los datos de la base ${target.database} en ${target.host}`);

  const prisma = new PrismaClient();
  try {
    await seedDatabase(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Error en el seed");
  process.exitCode = 1;
});
