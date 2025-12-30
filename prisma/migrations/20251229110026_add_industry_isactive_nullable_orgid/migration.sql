-- AlterTable
ALTER TABLE `organization` ADD COLUMN `industry` VARCHAR(191) NOT NULL DEFAULT 'jewelry',
    ADD COLUMN `isActive` BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE `user` MODIFY `orgId` VARCHAR(191) NULL;
