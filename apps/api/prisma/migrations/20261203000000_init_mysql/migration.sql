-- CreateTable
CREATE TABLE `mosques` (
    `id` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `registrationNo` VARCHAR(191) NULL,
    `address` TEXT NULL,
    `phone` VARCHAR(191) NULL,
    `email` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `users` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NULL,
    `email` VARCHAR(191) NOT NULL,
    `passwordHash` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `role` ENUM('SUPER_ADMIN', 'MOSQUE_ADMIN', 'REGISTRATION_OFFICER', 'FINANCE_OFFICER', 'VIEWER') NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `refreshTokenHash` VARCHAR(191) NULL,
    `lastLoginAt` DATETIME(3) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `users_email_key`(`email`),
    INDEX `users_mosqueId_idx`(`mosqueId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `gn_divisions` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NULL,
    `dsDivision` VARCHAR(191) NOT NULL,
    `district` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `gn_divisions_mosqueId_idx`(`mosqueId`),
    UNIQUE INDEX `gn_divisions_mosqueId_name_key`(`mosqueId`, `name`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `persons` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NOT NULL,
    `fullName` VARCHAR(191) NOT NULL,
    `normalizedName` VARCHAR(191) NOT NULL,
    `gender` ENUM('MALE', 'FEMALE') NOT NULL,
    `dob` DATE NOT NULL,
    `maritalStatus` ENUM('SINGLE', 'MARRIED', 'WIDOWED', 'DIVORCED') NULL,
    `areaName` VARCHAR(191) NULL,
    `nicEncrypted` VARCHAR(255) NOT NULL,
    `contactNumberEncrypted` VARCHAR(255) NOT NULL,
    `whatsappNumberEncrypted` VARCHAR(255) NULL,
    `monthlyIncomeEncrypted` VARCHAR(255) NULL,
    `medicalNotesEncrypted` TEXT NULL,
    `nicHash` VARCHAR(191) NOT NULL,
    `phoneHash` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `persons_nicHash_key`(`nicHash`),
    INDEX `persons_mosqueId_idx`(`mosqueId`),
    INDEX `persons_phoneHash_idx`(`phoneHash`),
    INDEX `persons_normalizedName_dob_idx`(`normalizedName`, `dob`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `families` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NOT NULL,
    `registrationCode` VARCHAR(191) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `notes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `families_registrationCode_key`(`registrationCode`),
    INDEX `families_mosqueId_idx`(`mosqueId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `family_members` (
    `id` VARCHAR(191) NOT NULL,
    `familyId` VARCHAR(191) NOT NULL,
    `personId` VARCHAR(191) NOT NULL,
    `relationship` ENUM('HEAD', 'WIFE', 'HUSBAND', 'SON', 'DAUGHTER', 'PARENT', 'SIBLING', 'OTHER') NOT NULL,
    `isHead` BOOLEAN NOT NULL DEFAULT false,
    `isCurrent` BOOLEAN NOT NULL DEFAULT true,
    `dateJoined` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `dateLeft` DATETIME(3) NULL,
    `separationReason` ENUM('MARRIAGE', 'SEPARATE_HOUSEHOLD', 'DECEASED', 'RELOCATED', 'OTHER') NULL,
    `separationNotes` TEXT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `family_members_personId_isCurrent_idx`(`personId`, `isCurrent`),
    INDEX `family_members_familyId_isCurrent_idx`(`familyId`, `isCurrent`),
    UNIQUE INDEX `family_members_familyId_personId_dateJoined_key`(`familyId`, `personId`, `dateJoined`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `family_histories` (
    `id` VARCHAR(191) NOT NULL,
    `personId` VARCHAR(191) NOT NULL,
    `previousFamilyId` VARCHAR(191) NULL,
    `newFamilyId` VARCHAR(191) NOT NULL,
    `reason` ENUM('MARRIAGE', 'SEPARATE_HOUSEHOLD', 'DECEASED', 'RELOCATED', 'OTHER') NOT NULL,
    `notes` TEXT NULL,
    `approvedById` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `family_histories_personId_idx`(`personId`),
    INDEX `family_histories_newFamilyId_idx`(`newFamilyId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `family_addresses` (
    `id` VARCHAR(191) NOT NULL,
    `familyId` VARCHAR(191) NOT NULL,
    `gnDivisionId` VARCHAR(191) NOT NULL,
    `dsDivision` VARCHAR(191) NOT NULL,
    `district` VARCHAR(191) NOT NULL,
    `houseAddress` TEXT NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `family_addresses_familyId_key`(`familyId`),
    INDEX `family_addresses_gnDivisionId_idx`(`gnDivisionId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `family_financial_profiles` (
    `id` VARCHAR(191) NOT NULL,
    `familyId` VARCHAR(191) NOT NULL,
    `monthlyIncome` DECIMAL(12, 2) NOT NULL,
    `monthlyExpenditure` DECIMAL(12, 2) NOT NULL,
    `homeOwnership` ENUM('OWN', 'RENTED', 'LIVING_WITH_FAMILY', 'OTHER') NOT NULL,
    `utilities` JSON NOT NULL,
    `appliances` JSON NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `family_financial_profiles_familyId_key`(`familyId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `education_requirements` (
    `id` VARCHAR(191) NOT NULL,
    `familyId` VARCHAR(191) NOT NULL,
    `personId` VARCHAR(191) NOT NULL,
    `category` ENUM('MADRASAH', 'VOCATIONAL_TRAINING', 'HIGHER_STUDIES', 'SELF_EMPLOYMENT_GRANT') NOT NULL,
    `details` TEXT NULL,
    `requestedAmount` DECIMAL(12, 2) NULL,
    `isFulfilled` BOOLEAN NOT NULL DEFAULT false,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `education_requirements_familyId_idx`(`familyId`),
    INDEX `education_requirements_personId_idx`(`personId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `welfare_records` (
    `id` VARCHAR(191) NOT NULL,
    `familyId` VARCHAR(191) NOT NULL,
    `personId` VARCHAR(191) NOT NULL,
    `category` ENUM('WIDOW', 'DISABILITY', 'CHRONIC_ILLNESS', 'ORPHAN', 'ELDERLY', 'OTHER') NOT NULL,
    `severity` ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NULL,
    `notesEncrypted` TEXT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `welfare_records_familyId_idx`(`familyId`),
    INDEX `welfare_records_personId_idx`(`personId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `documents` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NOT NULL,
    `familyId` VARCHAR(191) NULL,
    `personId` VARCHAR(191) NULL,
    `category` ENUM('NIC_COPY', 'INCOME_PROOF', 'MEDICAL_REPORT', 'PHOTO', 'OTHER') NOT NULL,
    `originalFilename` VARCHAR(255) NOT NULL,
    `storedFilename` VARCHAR(191) NOT NULL,
    `mimeType` VARCHAR(191) NOT NULL,
    `sizeBytes` INTEGER NOT NULL,
    `description` TEXT NULL,
    `uploadedById` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `documents_mosqueId_idx`(`mosqueId`),
    INDEX `documents_familyId_idx`(`familyId`),
    INDEX `documents_personId_idx`(`personId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `collection_types` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `description` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,
    `defaultIncomeAccountId` VARCHAR(191) NULL,

    UNIQUE INDEX `collection_types_mosqueId_code_key`(`mosqueId`, `code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `collection_payments` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NOT NULL,
    `collectionTypeId` VARCHAR(191) NOT NULL,
    `familyId` VARCHAR(191) NULL,
    `personId` VARCHAR(191) NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `paymentMethod` ENUM('CASH', 'BANK', 'CHEQUE', 'ONLINE') NOT NULL,
    `status` ENUM('COMPLETED', 'CANCELLED', 'REVERSED') NOT NULL DEFAULT 'COMPLETED',
    `paidAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `notes` TEXT NULL,
    `collectedById` VARCHAR(191) NOT NULL,
    `cancelledReason` TEXT NULL,
    `cancelledAt` DATETIME(3) NULL,
    `reversalOfId` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `collection_payments_reversalOfId_key`(`reversalOfId`),
    INDEX `collection_payments_mosqueId_status_idx`(`mosqueId`, `status`),
    INDEX `collection_payments_familyId_idx`(`familyId`),
    INDEX `collection_payments_personId_idx`(`personId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `receipts` (
    `id` VARCHAR(191) NOT NULL,
    `receiptNumber` VARCHAR(191) NOT NULL,
    `collectionPaymentId` VARCHAR(191) NOT NULL,
    `issuedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `receipts_receiptNumber_key`(`receiptNumber`),
    UNIQUE INDEX `receipts_collectionPaymentId_key`(`collectionPaymentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `family_dues_pledges` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NOT NULL,
    `familyId` VARCHAR(191) NOT NULL,
    `collectionTypeId` VARCHAR(191) NOT NULL,
    `monthlyAmount` DECIMAL(12, 2) NOT NULL,
    `effectiveFrom` DATETIME(3) NOT NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `family_dues_pledges_mosqueId_collectionTypeId_idx`(`mosqueId`, `collectionTypeId`),
    UNIQUE INDEX `family_dues_pledges_familyId_collectionTypeId_key`(`familyId`, `collectionTypeId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `accounts` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NOT NULL,
    `name` VARCHAR(191) NOT NULL,
    `code` VARCHAR(191) NOT NULL,
    `type` ENUM('ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE') NOT NULL,
    `isInternal` BOOLEAN NOT NULL DEFAULT false,
    `parentAccountId` VARCHAR(191) NULL,
    `isActive` BOOLEAN NOT NULL DEFAULT true,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    UNIQUE INDEX `accounts_mosqueId_code_key`(`mosqueId`, `code`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `cash_transactions` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NOT NULL,
    `debitAccountId` VARCHAR(191) NOT NULL,
    `creditAccountId` VARCHAR(191) NOT NULL,
    `amount` DECIMAL(12, 2) NOT NULL,
    `date` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `description` TEXT NOT NULL,
    `isInternalTransfer` BOOLEAN NOT NULL DEFAULT false,
    `collectionPaymentId` VARCHAR(191) NULL,
    `status` ENUM('COMPLETED', 'CANCELLED', 'REVERSED') NOT NULL DEFAULT 'COMPLETED',
    `reversalOfId` VARCHAR(191) NULL,
    `createdById` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `cash_transactions_reversalOfId_key`(`reversalOfId`),
    INDEX `cash_transactions_mosqueId_date_idx`(`mosqueId`, `date`),
    INDEX `cash_transactions_collectionPaymentId_idx`(`collectionPaymentId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `daily_cash_closings` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NOT NULL,
    `date` DATE NOT NULL,
    `openingBalance` DECIMAL(12, 2) NOT NULL,
    `totalReceipts` DECIMAL(12, 2) NOT NULL,
    `totalPayments` DECIMAL(12, 2) NOT NULL,
    `closingBalance` DECIMAL(12, 2) NOT NULL,
    `isLocked` BOOLEAN NOT NULL DEFAULT true,
    `notes` TEXT NULL,
    `closedById` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    UNIQUE INDEX `daily_cash_closings_mosqueId_date_key`(`mosqueId`, `date`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `sequence_counters` (
    `id` VARCHAR(191) NOT NULL,
    `value` INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `audit_logs` (
    `id` VARCHAR(191) NOT NULL,
    `mosqueId` VARCHAR(191) NULL,
    `actorId` VARCHAR(191) NULL,
    `action` VARCHAR(191) NOT NULL,
    `entityType` VARCHAR(191) NOT NULL,
    `entityId` VARCHAR(191) NULL,
    `beforeState` JSON NULL,
    `afterState` JSON NULL,
    `ipAddress` VARCHAR(191) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `audit_logs_mosqueId_createdAt_idx`(`mosqueId`, `createdAt`),
    INDEX `audit_logs_entityType_entityId_idx`(`entityType`, `entityId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `users` ADD CONSTRAINT `users_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `gn_divisions` ADD CONSTRAINT `gn_divisions_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `persons` ADD CONSTRAINT `persons_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `families` ADD CONSTRAINT `families_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_members` ADD CONSTRAINT `family_members_familyId_fkey` FOREIGN KEY (`familyId`) REFERENCES `families`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_members` ADD CONSTRAINT `family_members_personId_fkey` FOREIGN KEY (`personId`) REFERENCES `persons`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_histories` ADD CONSTRAINT `family_histories_personId_fkey` FOREIGN KEY (`personId`) REFERENCES `persons`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_histories` ADD CONSTRAINT `family_histories_previousFamilyId_fkey` FOREIGN KEY (`previousFamilyId`) REFERENCES `families`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_histories` ADD CONSTRAINT `family_histories_newFamilyId_fkey` FOREIGN KEY (`newFamilyId`) REFERENCES `families`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_histories` ADD CONSTRAINT `family_histories_approvedById_fkey` FOREIGN KEY (`approvedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_addresses` ADD CONSTRAINT `family_addresses_familyId_fkey` FOREIGN KEY (`familyId`) REFERENCES `families`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_addresses` ADD CONSTRAINT `family_addresses_gnDivisionId_fkey` FOREIGN KEY (`gnDivisionId`) REFERENCES `gn_divisions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_financial_profiles` ADD CONSTRAINT `family_financial_profiles_familyId_fkey` FOREIGN KEY (`familyId`) REFERENCES `families`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `education_requirements` ADD CONSTRAINT `education_requirements_familyId_fkey` FOREIGN KEY (`familyId`) REFERENCES `families`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `education_requirements` ADD CONSTRAINT `education_requirements_personId_fkey` FOREIGN KEY (`personId`) REFERENCES `persons`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `welfare_records` ADD CONSTRAINT `welfare_records_familyId_fkey` FOREIGN KEY (`familyId`) REFERENCES `families`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `welfare_records` ADD CONSTRAINT `welfare_records_personId_fkey` FOREIGN KEY (`personId`) REFERENCES `persons`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_familyId_fkey` FOREIGN KEY (`familyId`) REFERENCES `families`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_personId_fkey` FOREIGN KEY (`personId`) REFERENCES `persons`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `documents` ADD CONSTRAINT `documents_uploadedById_fkey` FOREIGN KEY (`uploadedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collection_types` ADD CONSTRAINT `collection_types_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collection_types` ADD CONSTRAINT `collection_types_defaultIncomeAccountId_fkey` FOREIGN KEY (`defaultIncomeAccountId`) REFERENCES `accounts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collection_payments` ADD CONSTRAINT `collection_payments_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collection_payments` ADD CONSTRAINT `collection_payments_collectionTypeId_fkey` FOREIGN KEY (`collectionTypeId`) REFERENCES `collection_types`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collection_payments` ADD CONSTRAINT `collection_payments_familyId_fkey` FOREIGN KEY (`familyId`) REFERENCES `families`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collection_payments` ADD CONSTRAINT `collection_payments_personId_fkey` FOREIGN KEY (`personId`) REFERENCES `persons`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collection_payments` ADD CONSTRAINT `collection_payments_collectedById_fkey` FOREIGN KEY (`collectedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `collection_payments` ADD CONSTRAINT `collection_payments_reversalOfId_fkey` FOREIGN KEY (`reversalOfId`) REFERENCES `collection_payments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `receipts` ADD CONSTRAINT `receipts_collectionPaymentId_fkey` FOREIGN KEY (`collectionPaymentId`) REFERENCES `collection_payments`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_dues_pledges` ADD CONSTRAINT `family_dues_pledges_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_dues_pledges` ADD CONSTRAINT `family_dues_pledges_familyId_fkey` FOREIGN KEY (`familyId`) REFERENCES `families`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `family_dues_pledges` ADD CONSTRAINT `family_dues_pledges_collectionTypeId_fkey` FOREIGN KEY (`collectionTypeId`) REFERENCES `collection_types`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `accounts` ADD CONSTRAINT `accounts_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `accounts` ADD CONSTRAINT `accounts_parentAccountId_fkey` FOREIGN KEY (`parentAccountId`) REFERENCES `accounts`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cash_transactions` ADD CONSTRAINT `cash_transactions_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cash_transactions` ADD CONSTRAINT `cash_transactions_debitAccountId_fkey` FOREIGN KEY (`debitAccountId`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cash_transactions` ADD CONSTRAINT `cash_transactions_creditAccountId_fkey` FOREIGN KEY (`creditAccountId`) REFERENCES `accounts`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cash_transactions` ADD CONSTRAINT `cash_transactions_collectionPaymentId_fkey` FOREIGN KEY (`collectionPaymentId`) REFERENCES `collection_payments`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cash_transactions` ADD CONSTRAINT `cash_transactions_reversalOfId_fkey` FOREIGN KEY (`reversalOfId`) REFERENCES `cash_transactions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `cash_transactions` ADD CONSTRAINT `cash_transactions_createdById_fkey` FOREIGN KEY (`createdById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `daily_cash_closings` ADD CONSTRAINT `daily_cash_closings_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `daily_cash_closings` ADD CONSTRAINT `daily_cash_closings_closedById_fkey` FOREIGN KEY (`closedById`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_mosqueId_fkey` FOREIGN KEY (`mosqueId`) REFERENCES `mosques`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_actorId_fkey` FOREIGN KEY (`actorId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

