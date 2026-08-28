-- CreateTable
CREATE TABLE "family_dues_pledges" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "collectionTypeId" TEXT NOT NULL,
    "monthlyAmount" DECIMAL(12,2) NOT NULL,
    "effectiveFrom" TIMESTAMP(3) NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "family_dues_pledges_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "family_dues_pledges_mosqueId_collectionTypeId_idx" ON "family_dues_pledges"("mosqueId", "collectionTypeId");

-- CreateIndex
CREATE UNIQUE INDEX "family_dues_pledges_familyId_collectionTypeId_key" ON "family_dues_pledges"("familyId", "collectionTypeId");

-- AddForeignKey
ALTER TABLE "family_dues_pledges" ADD CONSTRAINT "family_dues_pledges_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_dues_pledges" ADD CONSTRAINT "family_dues_pledges_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "families"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_dues_pledges" ADD CONSTRAINT "family_dues_pledges_collectionTypeId_fkey" FOREIGN KEY ("collectionTypeId") REFERENCES "collection_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
