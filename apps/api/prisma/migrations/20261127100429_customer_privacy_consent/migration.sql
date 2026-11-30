-- AlterTable
ALTER TABLE "Customer" ADD COLUMN     "privacyConsentAt" TIMESTAMP(3),
ADD COLUMN     "privacyConsentSource" TEXT,
ADD COLUMN     "privacyVersion" TEXT;

