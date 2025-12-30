/*
  Warnings:

  - You are about to alter the column `organization_id` on the `activity_logs` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `BigInt`.
  - You are about to alter the column `user_id` on the `activity_logs` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `BigInt`.
  - You are about to alter the column `entity_id` on the `activity_logs` table. The data in that column could be lost. The data in that column will be cast from `VarChar(191)` to `BigInt`.

*/
-- AlterTable
ALTER TABLE `activity_logs` MODIFY `organization_id` BIGINT NULL,
    MODIFY `user_id` BIGINT NULL,
    MODIFY `entity_id` BIGINT NULL;
