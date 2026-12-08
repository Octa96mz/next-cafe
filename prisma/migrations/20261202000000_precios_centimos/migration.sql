BEGIN;

-- AlterTable
ALTER TABLE "Product" RENAME COLUMN "price" TO "priceCents";
ALTER TABLE "Product" ALTER COLUMN "priceCents" TYPE INTEGER USING ROUND("priceCents" * 100)::INTEGER;

-- AlterTable
ALTER TABLE "Order" RENAME COLUMN "total" TO "totalCents";
ALTER TABLE "Order" ALTER COLUMN "totalCents" TYPE INTEGER USING ROUND("totalCents" * 100)::INTEGER;

-- AlterTable
ALTER TABLE "OrderProducts" ADD COLUMN "unitPriceCents" INTEGER;

UPDATE "OrderProducts"
SET "unitPriceCents" = "Product"."priceCents"
FROM "Product"
WHERE "Product"."id" = "OrderProducts"."productId";

ALTER TABLE "OrderProducts" ALTER COLUMN "unitPriceCents" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Category_slug_key" ON "Category"("slug");

COMMIT;
