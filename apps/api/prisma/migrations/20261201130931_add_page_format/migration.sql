-- CreateEnum
CREATE TYPE "PageFormat" AS ENUM ('TEXT', 'HTML');

-- AlterTable
ALTER TABLE "Page" ADD COLUMN     "format" "PageFormat" NOT NULL DEFAULT 'TEXT';
