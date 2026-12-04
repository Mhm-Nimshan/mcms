-- AlterTable: NIC and contact number are optional for non-head family members.
-- The unique index on nicHash is kept; MySQL permits multiple NULLs in a unique index.
ALTER TABLE `persons`
    MODIFY `nicEncrypted` VARCHAR(255) NULL,
    MODIFY `contactNumberEncrypted` VARCHAR(255) NULL,
    MODIFY `nicHash` VARCHAR(191) NULL,
    MODIFY `phoneHash` VARCHAR(191) NULL;
