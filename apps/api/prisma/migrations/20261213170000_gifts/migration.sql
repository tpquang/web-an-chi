-- AlterEnum
ALTER TYPE "MovementType" ADD VALUE 'GIFT';

-- AlterTable
ALTER TABLE "StockMovement" ADD COLUMN     "giftId" TEXT;

-- CreateTable
CREATE TABLE "Gift" (
    "id" TEXT NOT NULL,
    "recipient" TEXT NOT NULL,
    "note" TEXT,
    "givenAt" TIMESTAMP(3) NOT NULL,
    "costVnd" INTEGER NOT NULL,
    "staffId" TEXT,
    "staffName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Gift_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Gift_givenAt_idx" ON "Gift"("givenAt");

-- AddForeignKey
ALTER TABLE "StockMovement" ADD CONSTRAINT "StockMovement_giftId_fkey" FOREIGN KEY ("giftId") REFERENCES "Gift"("id") ON DELETE SET NULL ON UPDATE CASCADE;

