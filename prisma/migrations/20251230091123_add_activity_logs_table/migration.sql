-- CreateTable
CREATE TABLE `activity_logs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `organization_id` VARCHAR(191) NULL,
    `user_id` VARCHAR(191) NULL,
    `user_name` VARCHAR(255) NOT NULL,
    `user_role` VARCHAR(100) NOT NULL,
    `module` VARCHAR(100) NOT NULL,
    `action` VARCHAR(100) NOT NULL,
    `entity_type` VARCHAR(100) NULL,
    `entity_id` VARCHAR(191) NULL,
    `description` TEXT NULL,
    `metadata` JSON NULL,
    `ip_address` VARCHAR(100) NULL,
    `user_agent` TEXT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    INDEX `idx_activity_logs_organization_id`(`organization_id`),
    INDEX `idx_activity_logs_user_id`(`user_id`),
    INDEX `idx_activity_logs_module`(`module`),
    INDEX `idx_activity_logs_action`(`action`),
    INDEX `idx_activity_logs_created_at`(`created_at`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
