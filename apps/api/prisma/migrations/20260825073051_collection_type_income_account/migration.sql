-- AlterTable
ALTER TABLE "collection_types" ADD COLUMN     "defaultIncomeAccountId" TEXT;

-- AddForeignKey
ALTER TABLE "collection_types" ADD CONSTRAINT "collection_types_defaultIncomeAccountId_fkey" FOREIGN KEY ("defaultIncomeAccountId") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
