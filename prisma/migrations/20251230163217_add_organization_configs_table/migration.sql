-- CreateTable
CREATE TABLE `organization_configs` (
    `id` BIGINT NOT NULL AUTO_INCREMENT,
    `organization_id` BIGINT NOT NULL,
    `business_type` ENUM('RETAILER', 'WHOLESALER', 'MANUFACTURER') NOT NULL,
    `config` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    UNIQUE INDEX `organization_configs_organization_id_key`(`organization_id`),
    INDEX `idx_organization_configs_business_type`(`business_type`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
