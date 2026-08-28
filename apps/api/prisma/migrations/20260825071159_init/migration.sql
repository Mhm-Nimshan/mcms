-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'MOSQUE_ADMIN', 'REGISTRATION_OFFICER', 'FINANCE_OFFICER', 'VIEWER');

-- CreateEnum
CREATE TYPE "Gender" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "MaritalStatus" AS ENUM ('SINGLE', 'MARRIED', 'WIDOWED', 'DIVORCED');

-- CreateEnum
CREATE TYPE "RelationshipType" AS ENUM ('HEAD', 'WIFE', 'HUSBAND', 'SON', 'DAUGHTER', 'PARENT', 'SIBLING', 'OTHER');

-- CreateEnum
CREATE TYPE "SeparationReason" AS ENUM ('MARRIAGE', 'SEPARATE_HOUSEHOLD', 'DECEASED', 'RELOCATED', 'OTHER');

-- CreateEnum
CREATE TYPE "HomeOwnershipType" AS ENUM ('OWN', 'RENTED', 'LIVING_WITH_FAMILY', 'OTHER');

-- CreateEnum
CREATE TYPE "UtilityType" AS ENUM ('ELECTRICITY', 'WATER', 'TOILET', 'GAS', 'INTERNET');

-- CreateEnum
CREATE TYPE "EducationCategory" AS ENUM ('MADRASAH', 'VOCATIONAL_TRAINING', 'HIGHER_STUDIES', 'SELF_EMPLOYMENT_GRANT');

-- CreateEnum
CREATE TYPE "WelfareCategory" AS ENUM ('WIDOW', 'DISABILITY', 'CHRONIC_ILLNESS', 'ORPHAN', 'ELDERLY', 'OTHER');

-- CreateEnum
CREATE TYPE "WelfareSeverity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "DocumentCategory" AS ENUM ('NIC_COPY', 'INCOME_PROOF', 'MEDICAL_REPORT', 'PHOTO', 'OTHER');

-- CreateEnum
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'BANK', 'CHEQUE', 'ONLINE');

-- CreateEnum
CREATE TYPE "PaymentStatus" AS ENUM ('COMPLETED', 'CANCELLED', 'REVERSED');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE');

-- CreateTable
CREATE TABLE "mosques" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "registrationNo" TEXT,
    "address" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mosques_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "role" "Role" NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "refreshTokenHash" TEXT,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gn_divisions" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "dsDivision" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "gn_divisions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "persons" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT NOT NULL,
    "fullName" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "gender" "Gender" NOT NULL,
    "dob" DATE NOT NULL,
    "maritalStatus" "MaritalStatus",
    "nicEncrypted" TEXT NOT NULL,
    "contactNumberEncrypted" TEXT NOT NULL,
    "whatsappNumberEncrypted" TEXT,
    "monthlyIncomeEncrypted" TEXT,
    "medicalNotesEncrypted" TEXT,
    "nicHash" TEXT NOT NULL,
    "phoneHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "persons_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "families" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT NOT NULL,
    "registrationCode" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "families_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "family_members" (
    "id" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "relationship" "RelationshipType" NOT NULL,
    "isHead" BOOLEAN NOT NULL DEFAULT false,
    "isCurrent" BOOLEAN NOT NULL DEFAULT true,
    "dateJoined" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dateLeft" TIMESTAMP(3),
    "separationReason" "SeparationReason",
    "separationNotes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "family_members_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "family_histories" (
    "id" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "previousFamilyId" TEXT,
    "newFamilyId" TEXT NOT NULL,
    "reason" "SeparationReason" NOT NULL,
    "notes" TEXT,
    "approvedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "family_histories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "family_addresses" (
    "id" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "gnDivisionId" TEXT NOT NULL,
    "dsDivision" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "houseAddress" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "family_addresses_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "family_financial_profiles" (
    "id" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "monthlyIncome" DECIMAL(12,2) NOT NULL,
    "monthlyExpenditure" DECIMAL(12,2) NOT NULL,
    "homeOwnership" "HomeOwnershipType" NOT NULL,
    "utilities" "UtilityType"[],
    "appliances" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "family_financial_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "education_requirements" (
    "id" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "category" "EducationCategory" NOT NULL,
    "details" TEXT,
    "requestedAmount" DECIMAL(12,2),
    "isFulfilled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "education_requirements_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "welfare_records" (
    "id" TEXT NOT NULL,
    "familyId" TEXT NOT NULL,
    "personId" TEXT NOT NULL,
    "category" "WelfareCategory" NOT NULL,
    "severity" "WelfareSeverity",
    "notesEncrypted" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "welfare_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "documents" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT NOT NULL,
    "familyId" TEXT,
    "personId" TEXT,
    "category" "DocumentCategory" NOT NULL,
    "originalFilename" TEXT NOT NULL,
    "storedFilename" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "description" TEXT,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_types" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "collection_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_payments" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT NOT NULL,
    "collectionTypeId" TEXT NOT NULL,
    "familyId" TEXT,
    "personId" TEXT,
    "amount" DECIMAL(12,2) NOT NULL,
    "paymentMethod" "PaymentMethod" NOT NULL,
    "status" "PaymentStatus" NOT NULL DEFAULT 'COMPLETED',
    "paidAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "notes" TEXT,
    "collectedById" TEXT NOT NULL,
    "cancelledReason" TEXT,
    "cancelledAt" TIMESTAMP(3),
    "reversalOfId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "collection_payments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "receipts" (
    "id" TEXT NOT NULL,
    "receiptNumber" TEXT NOT NULL,
    "collectionPaymentId" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "receipts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "type" "AccountType" NOT NULL,
    "isInternal" BOOLEAN NOT NULL DEFAULT false,
    "parentAccountId" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_transactions" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT NOT NULL,
    "debitAccountId" TEXT NOT NULL,
    "creditAccountId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "date" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "description" TEXT NOT NULL,
    "isInternalTransfer" BOOLEAN NOT NULL DEFAULT false,
    "collectionPaymentId" TEXT,
    "status" "PaymentStatus" NOT NULL DEFAULT 'COMPLETED',
    "reversalOfId" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "cash_transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_cash_closings" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "openingBalance" DECIMAL(12,2) NOT NULL,
    "totalReceipts" DECIMAL(12,2) NOT NULL,
    "totalPayments" DECIMAL(12,2) NOT NULL,
    "closingBalance" DECIMAL(12,2) NOT NULL,
    "isLocked" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "closedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_cash_closings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sequence_counters" (
    "id" TEXT NOT NULL,
    "value" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "sequence_counters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "mosqueId" TEXT,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "beforeState" JSONB,
    "afterState" JSONB,
    "ipAddress" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE INDEX "users_mosqueId_idx" ON "users"("mosqueId");

-- CreateIndex
CREATE INDEX "gn_divisions_mosqueId_idx" ON "gn_divisions"("mosqueId");

-- CreateIndex
CREATE UNIQUE INDEX "gn_divisions_mosqueId_name_key" ON "gn_divisions"("mosqueId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "persons_nicHash_key" ON "persons"("nicHash");

-- CreateIndex
CREATE INDEX "persons_mosqueId_idx" ON "persons"("mosqueId");

-- CreateIndex
CREATE INDEX "persons_phoneHash_idx" ON "persons"("phoneHash");

-- CreateIndex
CREATE INDEX "persons_normalizedName_dob_idx" ON "persons"("normalizedName", "dob");

-- CreateIndex
CREATE UNIQUE INDEX "families_registrationCode_key" ON "families"("registrationCode");

-- CreateIndex
CREATE INDEX "families_mosqueId_idx" ON "families"("mosqueId");

-- CreateIndex
CREATE INDEX "family_members_personId_isCurrent_idx" ON "family_members"("personId", "isCurrent");

-- CreateIndex
CREATE INDEX "family_members_familyId_isCurrent_idx" ON "family_members"("familyId", "isCurrent");

-- CreateIndex
CREATE UNIQUE INDEX "family_members_familyId_personId_dateJoined_key" ON "family_members"("familyId", "personId", "dateJoined");

-- CreateIndex
CREATE INDEX "family_histories_personId_idx" ON "family_histories"("personId");

-- CreateIndex
CREATE INDEX "family_histories_newFamilyId_idx" ON "family_histories"("newFamilyId");

-- CreateIndex
CREATE UNIQUE INDEX "family_addresses_familyId_key" ON "family_addresses"("familyId");

-- CreateIndex
CREATE INDEX "family_addresses_gnDivisionId_idx" ON "family_addresses"("gnDivisionId");

-- CreateIndex
CREATE UNIQUE INDEX "family_financial_profiles_familyId_key" ON "family_financial_profiles"("familyId");

-- CreateIndex
CREATE INDEX "education_requirements_familyId_idx" ON "education_requirements"("familyId");

-- CreateIndex
CREATE INDEX "education_requirements_personId_idx" ON "education_requirements"("personId");

-- CreateIndex
CREATE INDEX "welfare_records_familyId_idx" ON "welfare_records"("familyId");

-- CreateIndex
CREATE INDEX "welfare_records_personId_idx" ON "welfare_records"("personId");

-- CreateIndex
CREATE INDEX "documents_mosqueId_idx" ON "documents"("mosqueId");

-- CreateIndex
CREATE INDEX "documents_familyId_idx" ON "documents"("familyId");

-- CreateIndex
CREATE INDEX "documents_personId_idx" ON "documents"("personId");

-- CreateIndex
CREATE UNIQUE INDEX "collection_types_mosqueId_code_key" ON "collection_types"("mosqueId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "collection_payments_reversalOfId_key" ON "collection_payments"("reversalOfId");

-- CreateIndex
CREATE INDEX "collection_payments_mosqueId_status_idx" ON "collection_payments"("mosqueId", "status");

-- CreateIndex
CREATE INDEX "collection_payments_familyId_idx" ON "collection_payments"("familyId");

-- CreateIndex
CREATE INDEX "collection_payments_personId_idx" ON "collection_payments"("personId");

-- CreateIndex
CREATE UNIQUE INDEX "receipts_receiptNumber_key" ON "receipts"("receiptNumber");

-- CreateIndex
CREATE UNIQUE INDEX "receipts_collectionPaymentId_key" ON "receipts"("collectionPaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "accounts_mosqueId_code_key" ON "accounts"("mosqueId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "cash_transactions_reversalOfId_key" ON "cash_transactions"("reversalOfId");

-- CreateIndex
CREATE INDEX "cash_transactions_mosqueId_date_idx" ON "cash_transactions"("mosqueId", "date");

-- CreateIndex
CREATE INDEX "cash_transactions_collectionPaymentId_idx" ON "cash_transactions"("collectionPaymentId");

-- CreateIndex
CREATE UNIQUE INDEX "daily_cash_closings_mosqueId_date_key" ON "daily_cash_closings"("mosqueId", "date");

-- CreateIndex
CREATE INDEX "audit_logs_mosqueId_createdAt_idx" ON "audit_logs"("mosqueId", "createdAt");

-- CreateIndex
CREATE INDEX "audit_logs_entityType_entityId_idx" ON "audit_logs"("entityType", "entityId");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gn_divisions" ADD CONSTRAINT "gn_divisions_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "persons" ADD CONSTRAINT "persons_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "families" ADD CONSTRAINT "families_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_members" ADD CONSTRAINT "family_members_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "families"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_members" ADD CONSTRAINT "family_members_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_histories" ADD CONSTRAINT "family_histories_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_histories" ADD CONSTRAINT "family_histories_previousFamilyId_fkey" FOREIGN KEY ("previousFamilyId") REFERENCES "families"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_histories" ADD CONSTRAINT "family_histories_newFamilyId_fkey" FOREIGN KEY ("newFamilyId") REFERENCES "families"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_histories" ADD CONSTRAINT "family_histories_approvedById_fkey" FOREIGN KEY ("approvedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_addresses" ADD CONSTRAINT "family_addresses_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "families"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_addresses" ADD CONSTRAINT "family_addresses_gnDivisionId_fkey" FOREIGN KEY ("gnDivisionId") REFERENCES "gn_divisions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "family_financial_profiles" ADD CONSTRAINT "family_financial_profiles_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "families"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "education_requirements" ADD CONSTRAINT "education_requirements_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "families"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "education_requirements" ADD CONSTRAINT "education_requirements_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "welfare_records" ADD CONSTRAINT "welfare_records_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "families"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "welfare_records" ADD CONSTRAINT "welfare_records_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "families"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "documents" ADD CONSTRAINT "documents_uploadedById_fkey" FOREIGN KEY ("uploadedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_types" ADD CONSTRAINT "collection_types_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_payments" ADD CONSTRAINT "collection_payments_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_payments" ADD CONSTRAINT "collection_payments_collectionTypeId_fkey" FOREIGN KEY ("collectionTypeId") REFERENCES "collection_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_payments" ADD CONSTRAINT "collection_payments_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "families"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_payments" ADD CONSTRAINT "collection_payments_personId_fkey" FOREIGN KEY ("personId") REFERENCES "persons"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_payments" ADD CONSTRAINT "collection_payments_collectedById_fkey" FOREIGN KEY ("collectedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_payments" ADD CONSTRAINT "collection_payments_reversalOfId_fkey" FOREIGN KEY ("reversalOfId") REFERENCES "collection_payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "receipts" ADD CONSTRAINT "receipts_collectionPaymentId_fkey" FOREIGN KEY ("collectionPaymentId") REFERENCES "collection_payments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_parentAccountId_fkey" FOREIGN KEY ("parentAccountId") REFERENCES "accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_debitAccountId_fkey" FOREIGN KEY ("debitAccountId") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_creditAccountId_fkey" FOREIGN KEY ("creditAccountId") REFERENCES "accounts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_collectionPaymentId_fkey" FOREIGN KEY ("collectionPaymentId") REFERENCES "collection_payments"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_reversalOfId_fkey" FOREIGN KEY ("reversalOfId") REFERENCES "cash_transactions"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_transactions" ADD CONSTRAINT "cash_transactions_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_cash_closings" ADD CONSTRAINT "daily_cash_closings_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "daily_cash_closings" ADD CONSTRAINT "daily_cash_closings_closedById_fkey" FOREIGN KEY ("closedById") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_mosqueId_fkey" FOREIGN KEY ("mosqueId") REFERENCES "mosques"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
