-- DropIndex
DROP INDEX "BeadTexture_material_key";

-- AlterTable
ALTER TABLE "BeadTexture" DROP COLUMN "thumb",
DROP COLUMN "thumbMime";

-- CreateIndex
CREATE INDEX "BeadTexture_material_createdAt_idx" ON "BeadTexture"("material", "createdAt");

