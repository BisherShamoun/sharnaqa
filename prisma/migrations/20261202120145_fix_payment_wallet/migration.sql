-- AlterEnum
ALTER TYPE "ReferenceType" ADD VALUE 'TOP_UP';

-- AlterTable
ALTER TABLE "Payment" ALTER COLUMN "refId" DROP NOT NULL;
